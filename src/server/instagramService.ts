import crypto from 'node:crypto';
import type {
  InstagramAccount,
  InstagramAccountKey,
  InstagramBootstrapPayload,
  InstagramCategoryTag,
  InstagramMediaItem,
  InstagramMediaType,
  InstagramSyncState,
} from '../shared/types.ts';
import {
  getDb,
  logNotification,
  makeId,
  persistDb,
  sanitizeUrl,
  type StoredInstagramAccount,
} from './store.ts';

const INSTAGRAM_AUTHORIZE_URL = 'https://www.instagram.com/oauth/authorize';
const INSTAGRAM_SHORT_TOKEN_URL = 'https://api.instagram.com/oauth/access_token';
const INSTAGRAM_GRAPH_BASE = 'https://graph.instagram.com';
const REQUIRED_SCOPE = 'instagram_business_basic';
const CALLBACK_PATH = '/auth/instagram/callback';
const STATE_TTL_MS = 10 * 60 * 1000;
const MAX_PENDING_STATES = 200;
const TOKEN_REFRESH_THRESHOLD_MS = 7 * 24 * 60 * 60 * 1000; // Refresh if < 7 days left
const AUTO_SYNC_INTERVAL_HOURS = 6;
const AUTO_SYNC_INTERVAL_MS = AUTO_SYNC_INTERVAL_HOURS * 60 * 60 * 1000;
const CACHE_TTL_MINUTES = 60;

export const INSTAGRAM_STATE_COOKIE_NAME = 'ig_oauth_state_nonce';
export const VALID_ACCOUNT_KEYS: readonly InstagramAccountKey[] = [
  'halime_keskin_fashion',
  'halimekeskinofficial',
];

interface PendingInstagramState {
  nonceHash: string;
  accountKey: InstagramAccountKey;
  expiresAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __hkInstagramPendingStates?: Map<string, PendingInstagramState>;
  __hkInstagramSyncTimer?: ReturnType<typeof setInterval>;
  __hkInstagramSyncInProgress?: boolean;
  __hkInstagramEphemeralKey?: Buffer;
};

const pendingStates = (globalStore.__hkInstagramPendingStates ??= new Map());

export function isValidInstagramAccountKey(value: string | undefined): value is InstagramAccountKey {
  return Boolean(value && (VALID_ACCOUNT_KEYS as readonly string[]).includes(value));
}

export function getAppUrl(): string {
  const raw = process.env['APP_URL'] || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export function getInstagramRedirectUri(): string {
  return `${getAppUrl()}${CALLBACK_PATH}`;
}

export function getInstagramConfigStatus(): {
  configured: boolean;
  missingEnvVars: string[];
  encryptionKeyPersistent: boolean;
} {
  const missingEnvVars: string[] = [];
  if (!process.env['META_INSTAGRAM_APP_ID']?.trim()) missingEnvVars.push('META_INSTAGRAM_APP_ID');
  if (!process.env['META_INSTAGRAM_APP_SECRET']?.trim()) {
    missingEnvVars.push('META_INSTAGRAM_APP_SECRET');
  }
  const encryptionKeyPersistent = Boolean(
    process.env['INSTAGRAM_TOKEN_ENCRYPTION_KEY']?.trim() ||
      process.env['SESSION_SECRET']?.trim()
  );
  return {
    configured: missingEnvVars.length === 0,
    missingEnvVars,
    encryptionKeyPersistent,
  };
}

function getEncryptionKey(): Buffer {
  const raw =
    process.env['INSTAGRAM_TOKEN_ENCRYPTION_KEY']?.trim() ||
    process.env['SESSION_SECRET']?.trim();
  if (raw) {
    return crypto.createHash('sha256').update(raw, 'utf8').digest();
  }
  if (!globalStore.__hkInstagramEphemeralKey) {
    globalStore.__hkInstagramEphemeralKey = crypto.randomBytes(32);
  }
  return globalStore.__hkInstagramEphemeralKey;
}

function encryptToken(plainToken: string): {
  encryptedToken: string;
  tokenIv: string;
  tokenTag: string;
} {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainToken, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    encryptedToken: encrypted.toString('base64'),
    tokenIv: iv.toString('base64'),
    tokenTag: tag.toString('base64'),
  };
}

function decryptToken(account: StoredInstagramAccount): string | null {
  if (!account.encryptedToken || !account.tokenIv || !account.tokenTag) {
    return null;
  }
  try {
    const key = getEncryptionKey();
    const iv = Buffer.from(account.tokenIv, 'base64');
    const tag = Buffer.from(account.tokenTag, 'base64');
    const ciphertext = Buffer.from(account.encryptedToken, 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function createInstagramOAuthState(accountKey: InstagramAccountKey): {
  state: string;
  nonce: string;
} {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    accountKey,
    expiresAt: now + STATE_TTL_MS,
  });
  return { state, nonce };
}

export function consumeInstagramOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined
): InstagramAccountKey | null {
  if (!incomingState || !cookieNonce) return null;
  const entry = pendingStates.get(incomingState);
  if (!entry) return null;
  pendingStates.delete(incomingState); // single-use
  if (entry.expiresAt <= Date.now()) return null;

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  if (expectedBuf.length !== actualBuf.length) return null;
  if (!crypto.timingSafeEqual(expectedBuf, actualBuf)) return null;
  return entry.accountKey;
}

export function buildInstagramAuthorizeUrl(accountKey: InstagramAccountKey): {
  url: string;
  nonce: string;
} {
  const appId = process.env['META_INSTAGRAM_APP_ID']?.trim();
  if (!appId) {
    throw new Error('META_INSTAGRAM_APP_ID ortam değişkeni henüz yapılandırılmadı.');
  }
  const { state, nonce } = createInstagramOAuthState(accountKey);
  const params = new URLSearchParams({
    enable_fb_login: '0',
    force_authentication: '1',
    client_id: appId,
    redirect_uri: getInstagramRedirectUri(),
    response_type: 'code',
    scope: REQUIRED_SCOPE,
    state,
  });
  return {
    url: `${INSTAGRAM_AUTHORIZE_URL}?${params.toString()}`,
    nonce,
  };
}

export function renderInstagramCallbackHtml(
  success: boolean,
  accountKey?: InstagramAccountKey,
  errorMessage?: string
): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS', provider: 'instagram', accountKey }
    : {
        type: 'OAUTH_AUTH_ERROR',
        provider: 'instagram',
        error: errorMessage || 'Instagram bağlantısı tamamlanamadı.',
      };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const heading = success ? 'Instagram Hesabı Bağlandı' : 'Bağlantı Tamamlanamadı';
  const body = success
    ? 'Bu pencere birkaç saniye içinde otomatik olarak kapanacaktır.'
    : errorMessage || 'Lütfen bu pencereyi kapatıp tekrar deneyiniz.';

  return `<!doctype html>
<html lang="tr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>HALİME KESKİN · Instagram Bağlantısı</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #FAF8F5; color: #1C1917; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; padding:24px; text-align:center; }
      .card { max-width: 420px; background:#fff; border:1px solid #E6DFD5; padding:32px; }
      h1 { font-size: 20px; margin: 0 0 10px; font-weight: 600; }
      p { font-size: 14px; color: #574335; line-height: 1.5; margin: 0; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>${heading}</h1>
      <p>${body.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>
    </div>
    <script>
      (function () {
        var msg = ${safeJson};
        try {
          if (window.opener && window.opener !== window) {
            window.opener.postMessage(msg, window.location.origin);
            setTimeout(function () { window.close(); }, 600);
          } else {
            window.location.href = '/#admin';
          }
        } catch (e) {
          // Allow manual close
        }
      })();
    </script>
  </body>
</html>`;
}

function parseRateLimitUsage(headers: Headers): number | undefined {
  try {
    const appUsage = headers.get('x-app-usage');
    if (appUsage) {
      const parsed = JSON.parse(appUsage) as {
        call_count?: number;
        total_cputime?: number;
        total_time?: number;
      };
      const maxPct = Math.max(
        Number(parsed.call_count || 0),
        Number(parsed.total_cputime || 0),
        Number(parsed.total_time || 0)
      );
      if (Number.isFinite(maxPct)) return Math.min(100, Math.round(maxPct));
    }
    const bizUsage = headers.get('x-business-use-case-usage');
    if (bizUsage) {
      const parsed = JSON.parse(bizUsage) as Record<
        string,
        Array<{ call_count?: number; total_cputime?: number; total_time?: number }>
      >;
      let maxPct = 0;
      for (const entries of Object.values(parsed)) {
        if (!Array.isArray(entries)) continue;
        for (const item of entries) {
          maxPct = Math.max(
            maxPct,
            Number(item.call_count || 0),
            Number(item.total_cputime || 0),
            Number(item.total_time || 0)
          );
        }
      }
      if (Number.isFinite(maxPct) && maxPct > 0) return Math.min(100, Math.round(maxPct));
    }
  } catch {
    // Ignore malformed usage headers
  }
  return undefined;
}

function detectInitialCategoryTag(caption: string): InstagramCategoryTag {
  const lower = caption.toLowerCase();
  if (/(gelinlik|bridal|wedding\s*dress|gelin\s*aday|nikah\s*elbise)/.test(lower)) {
    return 'bridal';
  }
  if (/(nişanlık|nisanlik|kına|kina|engagement|söz\s*elbise|bindallı)/.test(lower)) {
    return 'engagement';
  }
  return 'general';
}

export function toPublicInstagramAccount(acc: StoredInstagramAccount): InstagramAccount {
  const db = getDb();
  const mediaCount = db.instagramMedia.filter((m) => m.accountKey === acc.key).length;
  const expiresMs = acc.tokenExpiresAt ? new Date(acc.tokenExpiresAt).getTime() : 0;
  const tokenExpiringSoon = Boolean(
    acc.connected && expiresMs > 0 && expiresMs - Date.now() < TOKEN_REFRESH_THRESHOLD_MS
  );
  // STRICTLY omit encryptedToken, tokenIv, tokenTag
  return {
    key: acc.key,
    handle: acc.handle,
    profileUrl: acc.profileUrl,
    displayName: acc.displayName,
    connected: acc.connected,
    igUserId: acc.igUserId,
    username: acc.username,
    accountType: acc.accountType,
    tokenExpiresAt: acc.tokenExpiresAt,
    tokenExpiringSoon,
    lastSyncAt: acc.lastSyncAt,
    lastError: acc.lastError,
    mediaCount,
    autoSyncEnabled: acc.autoSyncEnabled,
  };
}

export function getInstagramSyncState(): InstagramSyncState {
  const db = getDb();
  const cfg = getInstagramConfigStatus();
  const meta = db.instagramSyncMeta || {};
  const usagePct = meta.rateLimitUsagePct;
  return {
    lastAttemptAt: meta.lastAttemptAt,
    lastSuccessAt: meta.lastSuccessAt,
    lastError: meta.lastError,
    configured: cfg.configured,
    missingEnvVars: cfg.missingEnvVars,
    rateLimitUsagePct: usagePct,
    rateLimitRemaining: typeof usagePct === 'number' ? Math.max(0, 100 - usagePct) : undefined,
    cacheTtlMinutes: CACHE_TTL_MINUTES,
    syncInProgress: Boolean(globalStore.__hkInstagramSyncInProgress),
    autoSyncIntervalHours: AUTO_SYNC_INTERVAL_HOURS,
    redirectUri: getInstagramRedirectUri(),
    requiredScope: REQUIRED_SCOPE,
    encryptionKeyPersistent: cfg.encryptionKeyPersistent,
  };
}

export function sortInstagramMedia(items: InstagramMediaItem[]): InstagramMediaItem[] {
  return [...items].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    if (a.displayOrder !== b.displayOrder) return a.displayOrder - b.displayOrder;
    return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
  });
}

export function getPublicInstagramMedia(opts?: {
  accountKey?: string;
  mediaType?: 'photo' | 'video' | 'all';
  includeBridal?: boolean;
  limit?: number;
}): InstagramMediaItem[] {
  const db = getDb();
  let items = db.instagramMedia.filter((m) => m.visible);
  if (opts?.accountKey && isValidInstagramAccountKey(opts.accountKey)) {
    items = items.filter((m) => m.accountKey === opts.accountKey);
  }
  if (opts?.mediaType === 'photo') {
    items = items.filter((m) => m.mediaType === 'IMAGE' || m.mediaType === 'CAROUSEL_ALBUM');
  } else if (opts?.mediaType === 'video') {
    items = items.filter((m) => m.mediaType === 'VIDEO' || m.isReel);
  }
  if (opts?.includeBridal === false) {
    items = items.filter((m) => m.categoryTag === 'general');
  }
  const sorted = sortInstagramMedia(items);
  return typeof opts?.limit === 'number' && opts.limit > 0 ? sorted.slice(0, opts.limit) : sorted;
}

export function getInstagramBootstrapPayload(): InstagramBootstrapPayload {
  const db = getDb();
  const cfg = getInstagramConfigStatus();
  const accounts = db.instagramAccounts.map(toPublicInstagramAccount);
  // Keep general womenswear primary on homepage; bridal/engagement remain viewable on dedicated page or filter
  const generalVisible = getPublicInstagramMedia({ includeBridal: false, limit: 12 });
  const media =
    generalVisible.length > 0
      ? generalVisible
      : getPublicInstagramMedia({ includeBridal: true, limit: 12 });
  return {
    accounts,
    media,
    lastSyncAt: db.instagramSyncMeta?.lastSuccessAt,
    configured: cfg.configured,
  };
}

export async function exchangeAndConnectInstagramAccount(
  accountKey: InstagramAccountKey,
  code: string
): Promise<{ account: InstagramAccount; syncedCount: number }> {
  const appId = process.env['META_INSTAGRAM_APP_ID']?.trim();
  const appSecret = process.env['META_INSTAGRAM_APP_SECRET']?.trim();
  if (!appId || !appSecret) {
    throw new Error('META_INSTAGRAM_APP_ID ve META_INSTAGRAM_APP_SECRET yapılandırılmamış.');
  }

  // 1. Exchange authorization code for short-lived token
  const shortRes = await fetch(INSTAGRAM_SHORT_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      grant_type: 'authorization_code',
      redirect_uri: getInstagramRedirectUri(),
      code,
    }),
  });
  const shortJson = (await shortRes.json()) as {
    access_token?: string;
    user_id?: string | number;
    error_message?: string;
    error?: { message?: string };
  };
  if (!shortRes.ok || !shortJson.access_token) {
    throw new Error(
      shortJson.error_message ||
        shortJson.error?.message ||
        'Kısa ömürlü Instagram erişim belirteci alınamadı.'
    );
  }

  // 2. Exchange for 60-day long-lived token
  const longParams = new URLSearchParams({
    grant_type: 'ig_exchange_token',
    client_secret: appSecret,
    access_token: shortJson.access_token,
  });
  let accessToken = shortJson.access_token;
  let expiresInSec = 60 * 60; // fallback 1h
  try {
    const longRes = await fetch(`${INSTAGRAM_GRAPH_BASE}/access_token?${longParams.toString()}`);
    const longJson = (await longRes.json()) as {
      access_token?: string;
      expires_in?: number;
    };
    if (longRes.ok && longJson.access_token) {
      accessToken = longJson.access_token;
      expiresInSec = Number(longJson.expires_in || 60 * 24 * 60 * 60);
    }
  } catch (err) {
    console.warn('Long-lived Instagram token exchange fallback:', err);
  }

  // 3. Fetch profile details from /me
  const meParams = new URLSearchParams({
    fields: 'user_id,username,account_type',
    access_token: accessToken,
  });
  const meRes = await fetch(`${INSTAGRAM_GRAPH_BASE}/me?${meParams.toString()}`);
  const meJson = (await meRes.json()) as {
    id?: string;
    user_id?: string;
    username?: string;
    account_type?: string;
    error?: { message?: string };
  };
  if (!meRes.ok) {
    throw new Error(meJson.error?.message || 'Instagram hesap profili okunamadı.');
  }

  const db = getDb();
  const target = db.instagramAccounts.find((a) => a.key === accountKey);
  if (!target) {
    throw new Error('Geçersiz Instagram hesap slotu.');
  }

  const sealed = encryptToken(accessToken);
  target.connected = true;
  target.igUserId = String(meJson.user_id || meJson.id || shortJson.user_id || '');
  target.username = meJson.username || accountKey;
  target.accountType = meJson.account_type || 'BUSINESS';
  target.encryptedToken = sealed.encryptedToken;
  target.tokenIv = sealed.tokenIv;
  target.tokenTag = sealed.tokenTag;
  target.tokenExpiresAt = new Date(Date.now() + expiresInSec * 1000).toISOString();
  target.lastError = undefined;
  persistDb();

  logNotification(
    'system',
    'admin',
    `Instagram Hesabı Bağlandı: ${target.handle}`,
    `Meta OAuth ile @${target.username} (${target.accountType}) hesabı bağlandı.`
  );

  let syncedCount = 0;
  try {
    const syncRes = await syncInstagramAccount(accountKey);
    syncedCount = syncRes.addedOrUpdated;
  } catch (err) {
    target.lastError = err instanceof Error ? err.message : 'İlk senkronizasyon başarısız.';
    persistDb();
  }

  return {
    account: toPublicInstagramAccount(target),
    syncedCount,
  };
}

export async function refreshInstagramTokenIfNeeded(
  account: StoredInstagramAccount
): Promise<string | null> {
  const token = decryptToken(account);
  if (!token) {
    account.lastError = 'Şifreli erişim belirteci çözülemedi. Lütfen hesabı yeniden bağlayın.';
    account.connected = false;
    persistDb();
    return null;
  }
  const expiresMs = account.tokenExpiresAt ? new Date(account.tokenExpiresAt).getTime() : 0;
  if (expiresMs > 0 && expiresMs <= Date.now()) {
    account.lastError = 'Erişim belirtecinin süresi doldu. Lütfen Meta ile yeniden bağlayın.';
    account.connected = false;
    persistDb();
    return null;
  }
  if (expiresMs > 0 && expiresMs - Date.now() < TOKEN_REFRESH_THRESHOLD_MS) {
    try {
      const refreshParams = new URLSearchParams({
        grant_type: 'ig_refresh_token',
        access_token: token,
      });
      const res = await fetch(
        `${INSTAGRAM_GRAPH_BASE}/refresh_access_token?${refreshParams.toString()}`
      );
      const data = (await res.json()) as { access_token?: string; expires_in?: number };
      if (res.ok && data.access_token) {
        const sealed = encryptToken(data.access_token);
        account.encryptedToken = sealed.encryptedToken;
        account.tokenIv = sealed.tokenIv;
        account.tokenTag = sealed.tokenTag;
        account.tokenExpiresAt = new Date(
          Date.now() + Number(data.expires_in || 60 * 24 * 60 * 60) * 1000
        ).toISOString();
        persistDb();
        return data.access_token;
      }
    } catch (err) {
      console.warn(`Token refresh failed for ${account.key}:`, err);
    }
  }
  return token;
}

interface GraphMediaNode {
  id?: string;
  caption?: string;
  media_type?: string;
  media_product_type?: string;
  media_url?: string;
  thumbnail_url?: string;
  permalink?: string;
  timestamp?: string;
}

export async function syncInstagramAccount(
  accountKey: InstagramAccountKey
): Promise<{ addedOrUpdated: number; totalForAccount: number }> {
  const db = getDb();
  const account = db.instagramAccounts.find((a) => a.key === accountKey);
  if (!account || !account.connected) {
    return { addedOrUpdated: 0, totalForAccount: 0 };
  }

  const token = await refreshInstagramTokenIfNeeded(account);
  if (!token) {
    throw new Error(account.lastError || `${account.handle} için geçerli erişim belirteci yok.`);
  }

  const now = new Date().toISOString();
  db.instagramSyncMeta.lastAttemptAt = now;

  // Respect rate limits if usage is near ceiling
  if (
    typeof db.instagramSyncMeta.rateLimitUsagePct === 'number' &&
    db.instagramSyncMeta.rateLimitUsagePct >= 95
  ) {
    const msg = 'Meta API kullanım limiti sınırına yaklaşıldı. Lütfen biraz sonra tekrar deneyin.';
    account.lastError = msg;
    db.instagramSyncMeta.lastError = msg;
    persistDb();
    throw new Error(msg);
  }

  const params = new URLSearchParams({
    fields: 'id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp',
    limit: '50',
    access_token: token,
  });

  const resp = await fetch(`${INSTAGRAM_GRAPH_BASE}/me/media?${params.toString()}`);
  const usagePct = parseRateLimitUsage(resp.headers);
  if (typeof usagePct === 'number') {
    db.instagramSyncMeta.rateLimitUsagePct = usagePct;
  }

  const payload = (await resp.json()) as {
    data?: GraphMediaNode[];
    error?: { message?: string; code?: number };
  };

  if (!resp.ok || !Array.isArray(payload.data)) {
    const errMsg = payload.error?.message || `Meta API hatası (${resp.status})`;
    if (payload.error?.code === 190 || resp.status === 401) {
      account.connected = false;
      account.lastError = 'Erişim belirteci geçersiz veya süresi dolmuş. Yeniden bağlanın.';
    } else {
      account.lastError = errMsg;
    }
    db.instagramSyncMeta.lastError = errMsg;
    persistDb();
    throw new Error(account.lastError);
  }

  // Deduplicate by igMediaId while preserving admin curation settings
  const byIgId = new Map(db.instagramMedia.map((m) => [m.igMediaId, m]));
  let maxOrder = db.instagramMedia.reduce((acc, m) => Math.max(acc, m.displayOrder || 0), 0);
  let count = 0;

  for (const node of payload.data) {
    if (!node.id) continue;
    const mediaUrl = sanitizeUrl(node.media_url);
    const thumbnailUrl = sanitizeUrl(node.thumbnail_url);
    const permalink = sanitizeUrl(node.permalink);
    if (!permalink || (!mediaUrl && !thumbnailUrl)) continue;

    const rawType = String(node.media_type || 'IMAGE').toUpperCase();
    const mediaType: InstagramMediaType =
      rawType === 'VIDEO' || rawType === 'CAROUSEL_ALBUM' ? rawType : 'IMAGE';
    const isReel =
      String(node.media_product_type || '').toUpperCase() === 'REELS' ||
      mediaType === 'VIDEO';
    const caption = String(node.caption || '').slice(0, 2200);
    const timestamp = node.timestamp || now;

    const existing = byIgId.get(node.id);
    if (existing) {
      // Refresh remote CDN URLs & metadata; keep admin curation untouched
      existing.mediaUrl = mediaUrl || thumbnailUrl || existing.mediaUrl;
      existing.thumbnailUrl = thumbnailUrl || existing.thumbnailUrl;
      existing.permalink = permalink;
      existing.caption = caption;
      existing.mediaType = mediaType;
      existing.isReel = isReel;
      existing.timestamp = timestamp;
      existing.accountKey = account.key;
      existing.accountHandle = account.username ? `@${account.username}` : account.handle;
      existing.syncedAt = now;
    } else {
      maxOrder += 1;
      const item: InstagramMediaItem = {
        id: makeId('ig'),
        accountKey: account.key,
        accountHandle: account.username ? `@${account.username}` : account.handle,
        igMediaId: node.id,
        mediaType,
        isReel,
        mediaUrl: mediaUrl || thumbnailUrl,
        thumbnailUrl: thumbnailUrl || undefined,
        permalink,
        caption,
        timestamp,
        visible: true,
        featured: false,
        displayOrder: maxOrder,
        categoryTag: detectInitialCategoryTag(caption),
        linkedProductIds: [],
        syncedAt: now,
      };
      db.instagramMedia.push(item);
      byIgId.set(node.id, item);
    }
    count += 1;
  }

  account.lastSyncAt = now;
  account.lastError = undefined;
  db.instagramSyncMeta.lastSuccessAt = now;
  db.instagramSyncMeta.lastError = undefined;
  persistDb();

  return {
    addedOrUpdated: count,
    totalForAccount: db.instagramMedia.filter((m) => m.accountKey === account.key).length,
  };
}

export async function syncAllInstagramAccounts(targetKey?: InstagramAccountKey): Promise<{
  results: Array<{
    accountKey: InstagramAccountKey;
    ok: boolean;
    syncedCount: number;
    error?: string;
  }>;
}> {
  if (globalStore.__hkInstagramSyncInProgress) {
    throw new Error('Senkronizasyon işlemi şu anda devam ediyor. Lütfen bekleyiniz.');
  }
  globalStore.__hkInstagramSyncInProgress = true;
  const results: Array<{
    accountKey: InstagramAccountKey;
    ok: boolean;
    syncedCount: number;
    error?: string;
  }> = [];

  try {
    const db = getDb();
    const accounts = db.instagramAccounts.filter((a) =>
      targetKey ? a.key === targetKey : a.connected && a.autoSyncEnabled
    );
    for (const acc of accounts) {
      if (!acc.connected) {
        results.push({
          accountKey: acc.key,
          ok: false,
          syncedCount: 0,
          error: 'Hesap bağlı değil.',
        });
        continue;
      }
      try {
        const res = await syncInstagramAccount(acc.key);
        results.push({
          accountKey: acc.key,
          ok: true,
          syncedCount: res.addedOrUpdated,
        });
      } catch (err) {
        results.push({
          accountKey: acc.key,
          ok: false,
          syncedCount: 0,
          error: err instanceof Error ? err.message : 'Senkronizasyon hatası.',
        });
      }
    }
    return { results };
  } finally {
    globalStore.__hkInstagramSyncInProgress = false;
  }
}

export function disconnectInstagramAccount(
  accountKey: InstagramAccountKey,
  removeCachedMedia = false
): InstagramAccount {
  const db = getDb();
  const account = db.instagramAccounts.find((a) => a.key === accountKey);
  if (!account) {
    throw new Error('Instagram hesabı bulunamadı.');
  }
  account.connected = false;
  account.igUserId = undefined;
  account.username = undefined;
  account.accountType = undefined;
  account.encryptedToken = undefined;
  account.tokenIv = undefined;
  account.tokenTag = undefined;
  account.tokenExpiresAt = undefined;
  account.lastError = undefined;
  if (removeCachedMedia) {
    db.instagramMedia = db.instagramMedia.filter((m) => m.accountKey !== accountKey);
  }
  persistDb();
  logNotification(
    'system',
    'admin',
    `Instagram Bağlantısı Kaldırıldı: ${account.handle}`,
    removeCachedMedia
      ? 'Hesap bağlantısı ve önbellekteki gönderiler kaldırıldı (Instagram hesabından silinmedi).'
      : 'Hesap bağlantısı kaldırıldı; mevcut galeri önbelleği korundu.'
  );
  return toPublicInstagramAccount(account);
}

export function startInstagramBackgroundSync(): void {
  if (globalStore.__hkInstagramSyncTimer) return;
  globalStore.__hkInstagramSyncTimer = setInterval(() => {
    const db = getDb();
    const hasConnected = db.instagramAccounts.some((a) => a.connected && a.autoSyncEnabled);
    if (!hasConnected || !getInstagramConfigStatus().configured) return;
    syncAllInstagramAccounts().catch((err) => {
      console.warn('Background Instagram sync error:', err);
    });
  }, AUTO_SYNC_INTERVAL_MS);
  if (typeof globalStore.__hkInstagramSyncTimer.unref === 'function') {
    globalStore.__hkInstagramSyncTimer.unref();
  }
}
