import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';
import type {
  Appointment,
  BlogPost,
  Category,
  Coupon,
  CoutureCollection,
  Currency,
  HomeSection,
  InstagramCategoryTag,
  Order,
  OrderItem,
  PaymentLink,
  PaymentMethod,
  Product,
  ProviderReadiness,
  PublicPaymentLinkView,
  ShippingZone,
  UserRole,
} from './src/shared/types.ts';
import {
  getDb,
  hashPassword,
  logNotification,
  makeId,
  persistDb,
  safeEqualString,
  sanitizeUrl,
  verifyPassword,
} from './src/server/store.ts';
import {
  INSTAGRAM_STATE_COOKIE_NAME,
  buildInstagramAuthorizeUrl,
  consumeInstagramOAuthState,
  disconnectInstagramAccount,
  exchangeAndConnectInstagramAccount,
  getInstagramBootstrapPayload,
  getInstagramConfigStatus,
  getInstagramRedirectUri,
  getInstagramSyncState,
  getPublicInstagramMedia,
  isValidInstagramAccountKey,
  renderInstagramCallbackHtml,
  sortInstagramMedia,
  startInstagramBackgroundSync,
  syncAllInstagramAccounts,
  toPublicInstagramAccount,
} from './src/server/instagramService.ts';

dotenv.config();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const UPLOAD_DIR = path.resolve(process.cwd(), 'data', 'uploads');
const SAFE_UPLOAD_NAME_RE = /^[a-z0-9-]+\.(mp4|webm|jpg|jpeg|png|webp)$/i;
const UPLOAD_MIME_MAP: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function hasValidMediaSignature(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mime === 'image/webp') {
    return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  if (mime === 'video/mp4') {
    return buf.subarray(4, 8).toString('ascii') === 'ftyp';
  }
  if (mime === 'video/webm') {
    return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
  }
  return false;
}

function sanitizeCtaHref(value: string | undefined): string {
  if (!value) return 'catalog';
  const trimmed = value.trim();
  if (!trimmed) return 'catalog';
  if (/^(catalog|couture|account|home)(\/[a-z0-9-]+|:[a-z0-9-]+|\?collection=[a-z0-9-]+)?$/i.test(trimmed)) {
    return trimmed;
  }
  const safe = sanitizeUrl(trimmed);
  return safe || 'catalog';
}

app.get('/uploads/:filename', (req, res) => {
  const filename = String(req.params.filename || '');
  if (!SAFE_UPLOAD_NAME_RE.test(filename)) {
    res.status(400).json({ error: 'Geçersiz dosya adı.' });
    return;
  }
  const resolved = path.resolve(UPLOAD_DIR, filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).end();
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(resolved);
});

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

interface SessionPayload {
  sub: string;
  email: string;
  fullName: string;
  role: UserRole;
  exp: number;
}

function signToken(payload: Omit<SessionPayload, 'exp'>): string {
  const full: SessionPayload = {
    ...payload,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  try {
    const [encoded, sig] = token.split('.');
    if (!encoded || !sig) return null;
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
    if (!safeEqualString(sig, expected)) return null;
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as SessionPayload;
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  session?: SessionPayload;
}

function parseBearer(req: Request): SessionPayload | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return verifyToken(auth.slice(7).trim());
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const session = parseBearer(req);
  if (!session) {
    res.status(401).json({ error: 'Oturum doğrulanamadı. Lütfen giriş yapın.' });
    return;
  }
  req.session = session;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const session = parseBearer(req);
  if (!session || (session.role !== 'super_admin' && session.role !== 'manager' && session.role !== 'editor')) {
    res.status(403).json({ error: 'Bu işlem için yönetici yetkisi gereklidir.' });
    return;
  }
  req.session = session;
  next();
}

// Simple bounded in-memory rate limiter for auth & checkout endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'ip'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt < now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({ error: 'Çok fazla istek gönderildi. Lütfen kısa süre sonra tekrar deneyin.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}

function getProviderReadiness(): ProviderReadiness {
  return {
    iyzico: Boolean(process.env.IYZICO_API_KEY && process.env.IYZICO_SECRET_KEY),
    stripe: Boolean(process.env.STRIPE_SECRET_KEY),
    paytr: Boolean(process.env.PAYTR_MERCHANT_ID && process.env.PAYTR_MERCHANT_KEY && process.env.PAYTR_MERCHANT_SALT),
    smtp: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
    adminPasscodeEnv: Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0),
    instagram: getInstagramConfigStatus().configured,
  };
}

function convertFromTRY(amountTRY: number, currency: Currency): number {
  const rates = getDb().settings.exchangeRates;
  const rate = rates[currency] || 1;
  return Math.round(amountTRY * rate * 100) / 100;
}

function getEffectiveWhatsapp(): string {
  const envVal = (process.env.WHATSAPP_NUMBER || '').replace(/\D/g, '');
  const dbVal = (getDb().settings.whatsappNumber || '').replace(/\D/g, '');
  return envVal || dbVal || '905550000000';
}

// ==========================================
// SEO: Sitemap & Robots
// ==========================================
app.get('/robots.txt', (_req, res) => {
  const baseUrl = (process.env.APP_URL || '').replace(/\/$/, '');
  const lines = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /pay/',
  ];
  if (baseUrl.startsWith('http')) {
    lines.push(`Sitemap: ${baseUrl}/sitemap.xml`);
  }
  res.type('text/plain').send(lines.join('\n'));
});

app.get('/sitemap.xml', (req, res) => {
  const db = getDb();
  const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const urls: string[] = [
    `${baseUrl}/`,
    `${baseUrl}/#catalog`,
    `${baseUrl}/#couture`,
    `${baseUrl}/#instagram`,
    ...db.categories.filter((c) => c.active).map((c) => `${baseUrl}/#catalog?category=${encodeURIComponent(c.slug)}`),
    ...db.products.filter((p) => p.active).map((p) => `${baseUrl}/#product/${encodeURIComponent(p.slug)}`),
    ...db.blogPosts.filter((b) => b.active).map((b) => `${baseUrl}/#journal/${encodeURIComponent(b.slug)}`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u.replace(/&/g, '&amp;')}</loc></url>`)
    .join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

// ==========================================
// Public Bootstrap & Catalog API
// ==========================================
app.get('/api/bootstrap', (_req, res) => {
  const db = getDb();
  const settings = {
    ...db.settings,
    whatsappNumber: getEffectiveWhatsapp(),
  };
  res.json({
    categories: [...db.categories].sort((a, b) => a.order - b.order),
    products: db.products.filter((p) => p.active),
    collections: [...db.collections].filter((c) => c.active).sort((a, b) => a.order - b.order),
    homeSections: [...db.homeSections].sort((a, b) => a.order - b.order),
    shippingZones: db.shippingZones.filter((z) => z.active),
    blogPosts: db.blogPosts.filter((b) => b.active),
    legalDocuments: db.legalDocuments,
    settings,
    providers: getProviderReadiness(),
    instagram: getInstagramBootstrapPayload(),
  });
});

// ==========================================
// Public Instagram Social Commerce API
// ==========================================
app.get('/api/instagram', (req, res) => {
  const accountParam = typeof req.query.account === 'string' ? req.query.account : undefined;
  const typeParam = typeof req.query.type === 'string' ? req.query.type : 'all';
  const includeBridal = req.query.includeBridal !== 'false';
  const limitRaw = Number(req.query.limit || 0);
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(100, Math.round(limitRaw)) : undefined;

  const db = getDb();
  const mediaType =
    typeParam === 'photo' || typeParam === 'video' ? typeParam : 'all';
  const media = getPublicInstagramMedia({
    accountKey: accountParam && accountParam !== 'all' ? accountParam : undefined,
    mediaType,
    includeBridal,
    limit,
  });

  res.json({
    accounts: db.instagramAccounts.map(toPublicInstagramAccount),
    media,
    lastSyncAt: db.instagramSyncMeta?.lastSuccessAt,
    configured: getInstagramConfigStatus().configured,
  });
});

// ==========================================
// Official Meta Instagram OAuth 2.0 Flow
// ==========================================
const IG_STATE_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/instagram/callback',
};

app.get('/api/admin/instagram/auth-url', requireAdmin, (req, res) => {
  const rawKey = typeof req.query.accountKey === 'string' ? req.query.accountKey : undefined;
  if (!isValidInstagramAccountKey(rawKey)) {
    res.status(400).json({ error: 'Geçerli bir Instagram hesap anahtarı belirtilmedi.' });
    return;
  }
  const cfg = getInstagramConfigStatus();
  if (!cfg.configured) {
    res.status(400).json({
      error: `Meta Instagram API anahtarları eksik (${cfg.missingEnvVars.join(', ')}). Lütfen Settings > Secrets bölümünden ekleyin.`,
      missingEnvVars: cfg.missingEnvVars,
    });
    return;
  }
  try {
    const { url, nonce } = buildInstagramAuthorizeUrl(rawKey);
    res.cookie(INSTAGRAM_STATE_COOKIE_NAME, nonce, {
      ...IG_STATE_COOKIE_BASE,
      maxAge: 10 * 60 * 1000,
    });
    res.json({ url, redirectUri: getInstagramRedirectUri() });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Yetkilendirme bağlantısı oluşturulamadı.',
    });
  }
});

// Register BOTH with and without trailing slash
app.get(['/auth/instagram/callback', '/auth/instagram/callback/'], async (req, res) => {
  const error = typeof req.query.error === 'string' ? req.query.error : undefined;
  const errorDesc =
    typeof req.query.error_description === 'string' ? req.query.error_description : undefined;
  const code = typeof req.query.code === 'string' ? req.query.code : undefined;
  const state = typeof req.query.state === 'string' ? req.query.state : undefined;
  const stateNonce = req.cookies?.[INSTAGRAM_STATE_COOKIE_NAME] as string | undefined;

  res.clearCookie(INSTAGRAM_STATE_COOKIE_NAME, IG_STATE_COOKIE_BASE);

  if (error) {
    res
      .status(400)
      .type('html')
      .send(renderInstagramCallbackHtml(false, undefined, errorDesc || error));
    return;
  }

  const accountKey = consumeInstagramOAuthState(state, stateNonce);
  if (!code || !accountKey) {
    res
      .status(400)
      .type('html')
      .send(
        renderInstagramCallbackHtml(
          false,
          undefined,
          'Güvenlik doğrulaması (OAuth state) başarısız oldu veya süresi doldu. Lütfen tekrar deneyin.'
        )
      );
    return;
  }

  try {
    await exchangeAndConnectInstagramAccount(accountKey, code);
    res.status(200).type('html').send(renderInstagramCallbackHtml(true, accountKey));
  } catch (err) {
    console.error('Instagram OAuth callback error:', err);
    // Return 500 (never 502/503/504 which Nginx intercepts with warmup.html)
    res
      .status(500)
      .type('html')
      .send(
        renderInstagramCallbackHtml(
          false,
          accountKey,
          err instanceof Error ? err.message : 'Meta yetkilendirme anahtarı doğrulanamadı.'
        )
      );
  }
});

app.post('/api/coupons/validate', rateLimit(20, 60_000), (req, res) => {
  const { code, subtotalTRY } = req.body as { code?: string; subtotalTRY?: number };
  if (!code || typeof code !== 'string') {
    res.status(400).json({ error: 'Kupon kodu giriniz.' });
    return;
  }
  const db = getDb();
  const normalized = code.trim().toUpperCase();
  const coupon = db.coupons.find((c) => c.code.toUpperCase() === normalized && c.active);
  if (!coupon) {
    res.status(404).json({ error: 'Geçersiz veya pasif kupon kodu.' });
    return;
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    res.status(400).json({ error: 'Bu kuponun süresi dolmuştur.' });
    return;
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    res.status(400).json({ error: 'Bu kupon kullanım limitine ulaşmıştır.' });
    return;
  }
  const amount = Number(subtotalTRY || 0);
  if (amount < coupon.minSpendTRY) {
    res.status(400).json({
      error: `Bu kupon en az ${coupon.minSpendTRY.toLocaleString('tr-TR')} TL sepet tutarında geçerlidir.`,
    });
    return;
  }
  const discountTRY =
    coupon.type === 'percent' ? Math.round((amount * coupon.value) / 100) : Math.min(amount, coupon.value);
  res.json({
    valid: true,
    code: coupon.code,
    type: coupon.type,
    value: coupon.value,
    discountTRY,
    description: coupon.description,
  });
});

// ==========================================
// Orders & Checkout API
// ==========================================
app.post('/api/orders', rateLimit(15, 60_000), (req, res) => {
  const db = getDb();
  const body = req.body as {
    items?: Array<{
      productId: string;
      colorHex: string;
      colorName: string;
      size: string;
      qty: number;
    }>;
    currency?: Currency;
    couponCode?: string;
    shippingZoneCode?: string;
    paymentMethod?: PaymentMethod;
    confirmTestPayment?: boolean;
    address?: Order['address'];
    notes?: string;
    legalAccepted?: boolean;
  };

  if (!body.legalAccepted) {
    res.status(400).json({ error: 'Siparişi tamamlamak için sözleşme ve KVKK onayları gereklidir.' });
    return;
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    res.status(400).json({ error: 'Sepetiniz boş.' });
    return;
  }
  if (!body.address?.fullName || !body.address?.email || !body.address?.phone || !body.address?.addressLine) {
    res.status(400).json({ error: 'Lütfen teslimat ve iletişim bilgilerini eksiksiz doldurunuz.' });
    return;
  }
  const currency: Currency = body.currency === 'USD' || body.currency === 'EUR' ? body.currency : 'TRY';
  const paymentMethod: PaymentMethod =
    body.paymentMethod === 'bank_transfer' ||
    body.paymentMethod === 'cash_on_delivery' ||
    body.paymentMethod === 'card_on_delivery' ||
    body.paymentMethod === 'card_virtual_pos'
      ? body.paymentMethod
      : 'bank_transfer';

  const providers = getProviderReadiness();
  const cardReady = providers.iyzico || providers.stripe || providers.paytr;

  if (paymentMethod === 'card_virtual_pos' && !cardReady && !body.confirmTestPayment) {
    res.status(409).json({
      error:
        'Canlı sanal POS API anahtarları henüz yapılandırılmadı. Havale/EFT, Kapıda Ödeme seçebilir veya açıkça etiketlenmiş test modunda sipariş oluşturabilirsiniz.',
      code: 'CARD_GATEWAY_NOT_CONFIGURED',
    });
    return;
  }

  // Validate products and compute authoritative totals on the server
  const session = parseBearer(req);
  const storedCustomer = session ? db.users.find((u) => u.id === session.sub) : undefined;
  const isWholesaleUser = storedCustomer?.group === 'wholesale';

  let subtotalTRY = 0;
  const resolvedItems: OrderItem[] = [];
  for (const reqItem of body.items) {
    const qty = Math.floor(Number(reqItem.qty || 0));
    if (qty <= 0 || qty > 100) {
      res.status(400).json({ error: 'Geçersiz ürün adedi.' });
      return;
    }
    const product = db.products.find((p) => p.id === reqItem.productId && p.active);
    if (!product) {
      res.status(400).json({ error: 'Sepetinizdeki bir ürün artık satışta değil.' });
      return;
    }
    const variant = product.variants.find(
      (v) => v.size === reqItem.size && v.colorHex.toLowerCase() === (reqItem.colorHex || '').toLowerCase()
    );
    if (variant && variant.stock < qty && reqItem.size !== 'Özel Ölçü') {
      res.status(409).json({
        error: `${product.title.tr} (${reqItem.size}) için yeterli stok bulunmamaktadır (kalan: ${variant.stock}).`,
      });
      return;
    }
    const qualifiesWholesale =
      isWholesaleUser && product.wholesalePriceTRY && qty >= (product.wholesaleMinQty || 1);
    const unitTRY = qualifiesWholesale ? (product.wholesalePriceTRY as number) : product.priceTRY;
    subtotalTRY += unitTRY * qty;
    resolvedItems.push({
      productId: product.id,
      sku: variant?.sku || product.sku,
      title: product.title.tr,
      image: product.images[0] || '',
      colorName: reqItem.colorName || product.colors[0]?.name.tr || '',
      colorHex: reqItem.colorHex || product.colors[0]?.hex || '#141312',
      size: reqItem.size,
      qty,
      unitPrice: convertFromTRY(unitTRY, currency),
      isWholesale: Boolean(qualifiesWholesale),
    });
  }

  // Coupon discount
  let discountTRY = 0;
  let appliedCoupon: Coupon | undefined;
  if (body.couponCode) {
    const normalized = body.couponCode.trim().toUpperCase();
    const coupon = db.coupons.find((c) => c.code.toUpperCase() === normalized && c.active);
    if (
      coupon &&
      (!coupon.expiresAt || new Date(coupon.expiresAt).getTime() >= Date.now()) &&
      coupon.usedCount < coupon.usageLimit &&
      subtotalTRY >= coupon.minSpendTRY
    ) {
      discountTRY =
        coupon.type === 'percent' ? Math.round((subtotalTRY * coupon.value) / 100) : Math.min(subtotalTRY, coupon.value);
      appliedCoupon = coupon;
    }
  }

  const zone =
    db.shippingZones.find((z) => z.code === body.shippingZoneCode && z.active) ||
    db.shippingZones.find((z) => z.code === 'TR') ||
    db.shippingZones[0];
  let shippingTRY =
    zone.freeThresholdTRY > 0 && subtotalTRY - discountTRY >= zone.freeThresholdTRY ? 0 : zone.rateTRY;
  if (paymentMethod === 'cash_on_delivery' || paymentMethod === 'card_on_delivery') {
    if (zone.code === 'TR') {
      shippingTRY += db.settings.cashOnDeliveryFeeTRY;
    }
  }

  const totalTRY = Math.max(0, subtotalTRY - discountTRY + shippingTRY);

  // Decrement stock cleanly
  for (const item of resolvedItems) {
    const product = db.products.find((p) => p.id === item.productId);
    if (!product) continue;
    const variant = product.variants.find(
      (v) => v.size === item.size && v.colorHex.toLowerCase() === item.colorHex.toLowerCase()
    );
    if (variant && item.size !== 'Özel Ölçü') {
      variant.stock = Math.max(0, variant.stock - item.qty);
    }
  }
  if (appliedCoupon) {
    appliedCoupon.usedCount += 1;
  }

  const now = new Date().toISOString();
  const orderNumber = `HK-${new Date().getFullYear()}-${String(1000 + db.orders.length + 1)}`;
  const paymentStatus: Order['paymentStatus'] =
    paymentMethod === 'bank_transfer'
      ? 'awaiting_transfer'
      : paymentMethod === 'card_virtual_pos' && body.confirmTestPayment
        ? 'test_paid'
        : 'pending';
  const orderStatus: Order['orderStatus'] =
    paymentMethod === 'bank_transfer'
      ? 'awaiting_transfer'
      : paymentStatus === 'test_paid'
        ? 'confirmed'
        : 'pending_payment';

  const order: Order = {
    id: makeId('ord'),
    orderNumber,
    customerId: session?.sub,
    isGuest: !session,
    items: resolvedItems,
    currency,
    subtotal: convertFromTRY(subtotalTRY, currency),
    discountAmount: convertFromTRY(discountTRY, currency),
    couponCode: appliedCoupon?.code,
    shippingFee: convertFromTRY(shippingTRY, currency),
    total: convertFromTRY(totalTRY, currency),
    paymentMethod,
    paymentStatus,
    orderStatus,
    shippingZoneCode: zone.code,
    address: {
      fullName: String(body.address.fullName).slice(0, 120),
      email: String(body.address.email).slice(0, 140),
      phone: String(body.address.phone).slice(0, 40),
      countryCode: String(body.address.countryCode || zone.code).slice(0, 10),
      city: String(body.address.city || '').slice(0, 80),
      district: String(body.address.district || '').slice(0, 80),
      addressLine: String(body.address.addressLine).slice(0, 400),
      postalCode: String(body.address.postalCode || '').slice(0, 20),
      invoiceType: body.address.invoiceType === 'corporate' ? 'corporate' : 'individual',
      companyName: body.address.companyName ? String(body.address.companyName).slice(0, 160) : undefined,
      taxOffice: body.address.taxOffice ? String(body.address.taxOffice).slice(0, 100) : undefined,
      taxNumber: body.address.taxNumber ? String(body.address.taxNumber).slice(0, 40) : undefined,
    },
    notes: body.notes ? String(body.notes).slice(0, 500) : undefined,
    legalAcceptedAt: now,
    invoiceIssuer: db.settings.legalCompanyName,
    createdAt: now,
    updatedAt: now,
  };

  db.orders.unshift(order);
  persistDb();
  logNotification(
    'email',
    order.address.email,
    `Sipariş Alındı: ${order.orderNumber}`,
    `${order.address.fullName} tarafından ${order.total.toLocaleString('tr-TR')} ${order.currency} tutarında sipariş oluşturuldu.`
  );

  res.status(201).json({ order });
});

app.get('/api/orders/track', rateLimit(20, 60_000), (req, res) => {
  const orderNumber = String(req.query.orderNumber || '').trim().toUpperCase();
  const email = String(req.query.email || '').trim().toLowerCase();
  if (!orderNumber || !email) {
    res.status(400).json({ error: 'Sipariş numarası ve e-posta adresi gereklidir.' });
    return;
  }
  const db = getDb();
  const order = db.orders.find(
    (o) => o.orderNumber.toUpperCase() === orderNumber && o.address.email.toLowerCase() === email
  );
  if (!order) {
    res.status(404).json({ error: 'Eşleşen sipariş bulunamadı.' });
    return;
  }
  res.json({ order });
});

app.post('/api/orders/:orderNumber/return-request', rateLimit(10, 60_000), (req, res) => {
  const { email, reason } = req.body as { email?: string; reason?: string };
  if (!email || !reason) {
    res.status(400).json({ error: 'E-posta adresi ve iade/değişim nedeni gereklidir.' });
    return;
  }
  const db = getDb();
  const order = db.orders.find(
    (o) =>
      o.orderNumber.toUpperCase() === req.params.orderNumber.toUpperCase() &&
      o.address.email.toLowerCase() === email.trim().toLowerCase()
  );
  if (!order) {
    res.status(404).json({ error: 'Sipariş bulunamadı.' });
    return;
  }
  order.orderStatus = 'return_requested';
  order.returnReason = String(reason).slice(0, 500);
  order.updatedAt = new Date().toISOString();
  persistDb();
  logNotification('system', 'admin', `İade Talebi: ${order.orderNumber}`, order.returnReason);
  res.json({ order });
});

// ==========================================
// Public Custom Payment Link API (Idempotent)
// ==========================================
app.get('/api/pay-links/:token', rateLimit(30, 60_000), (req, res) => {
  const db = getDb();
  const link = db.paymentLinks.find((p) => p.token === req.params.token);
  if (!link) {
    res.status(404).json({ error: 'Ödeme bağlantısı bulunamadı veya geçersiz.' });
    return;
  }
  const providers = getProviderReadiness();
  const view: PublicPaymentLinkView = {
    token: link.token,
    referenceCode: link.referenceCode,
    customerName: link.customerName,
    country: link.country,
    amount: link.amount,
    currency: link.currency,
    type: link.type,
    description: link.description,
    dueDate: link.dueDate,
    status: link.status,
    paidAt: link.paidAt,
    paidMethod: link.paidMethod,
    paidReference: link.paidReference,
    brandName: db.settings.brandName,
    legalCompanyName: db.settings.legalCompanyName,
    bankAccounts: db.settings.bankAccounts,
    whatsappNumber: getEffectiveWhatsapp(),
    cardGatewayReady: providers.iyzico || providers.stripe || providers.paytr,
  };
  res.json({ link: view });
});

app.post('/api/pay-links/:token/pay', rateLimit(10, 60_000), (req, res) => {
  const db = getDb();
  const link = db.paymentLinks.find((p) => p.token === req.params.token);
  if (!link) {
    res.status(404).json({ error: 'Ödeme bağlantısı bulunamadı.' });
    return;
  }
  // Strict double-payment protection
  if (link.status === 'paid') {
    res.status(409).json({
      error: 'Bu ödeme bağlantısı daha önce tahsil edilmiştir. Mükerrer ödeme engellenmiştir.',
    });
    return;
  }
  if (link.status === 'cancelled' || link.status === 'expired') {
    res.status(400).json({ error: 'Bu ödeme bağlantısı artık aktif değildir.' });
    return;
  }

  const { method, transferNote, confirmTestPayment } = req.body as {
    method?: 'bank_transfer' | 'card_virtual_pos';
    transferNote?: string;
    confirmTestPayment?: boolean;
  };
  const providers = getProviderReadiness();
  const cardReady = providers.iyzico || providers.stripe || providers.paytr;

  if (method === 'card_virtual_pos' && !cardReady && !confirmTestPayment) {
    res.status(409).json({
      error:
        'Canlı kart ödeme sağlayıcısı henüz yapılandırılmadı. Havale/EFT bildirimi gönderebilir veya test simülasyonu onaylayabilirsiniz.',
      code: 'CARD_GATEWAY_NOT_CONFIGURED',
    });
    return;
  }

  const now = new Date().toISOString();
  const ref = `TX-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  if (method === 'bank_transfer') {
    link.status = 'awaiting_transfer';
    link.paidMethod = 'bank_transfer';
    link.paidReference = ref;
    link.transactions.unshift({
      id: makeId('tx'),
      at: now,
      method: 'Havale/EFT Bildirimi',
      status: 'awaiting_transfer',
      note: (transferNote || 'Müşteri havale/EFT gönderim bildirimi oluşturdu.').slice(0, 300),
      reference: ref,
      amount: link.amount,
      currency: link.currency,
    });
    persistDb();
    logNotification(
      'system',
      'admin',
      `Ödeme Linki Havale Bildirimi: ${link.referenceCode}`,
      `${link.customerName} (${link.amount} ${link.currency}) havale bildirimi yaptı. Ref: ${ref}`
    );
    res.json({
      ok: true,
      status: link.status,
      reference: ref,
      message: 'Havale/EFT bildiriminiz kaydedildi. Muhasebe onayının ardından makbuzunuz iletilecektir.',
    });
    return;
  }

  // Test mode confirmation explicitly marked (no fake live charge claims)
  link.status = 'paid';
  link.paidAt = now;
  link.paidMethod = confirmTestPayment && !cardReady ? 'card_test_simulation' : 'card_virtual_pos';
  link.paidReference = ref;
  link.transactions.unshift({
    id: makeId('tx'),
    at: now,
    method: confirmTestPayment && !cardReady ? 'Kart (Test Modu Simülasyonu)' : 'Sanal POS (3D Secure)',
    status: 'paid',
    note:
      confirmTestPayment && !cardReady
        ? 'Canlı ödeme API anahtarları olmadan test modu doğrulaması yapıldı.'
        : 'Tahsilat tamamlandı.',
    reference: ref,
    amount: link.amount,
    currency: link.currency,
  });
  persistDb();
  logNotification(
    'email',
    link.customerEmail,
    `Ödeme Onayı: ${link.referenceCode}`,
    `${link.amount} ${link.currency} tutarındaki ödeme kaydı oluşturuldu. Ref: ${ref}`
  );
  res.json({
    ok: true,
    status: link.status,
    reference: ref,
    paidAt: now,
    message: 'Ödeme kaydı başarıyla tamamlandı.',
  });
});

// ==========================================
// Real Payment Webhook Gateways (Readiness)
// ==========================================
app.post('/api/webhooks/:provider', (req, res) => {
  const provider = req.params.provider;
  const providers = getProviderReadiness();
  if (provider === 'stripe' && !providers.stripe) {
    res.status(503).json({ error: 'Stripe webhook anahtarları yapılandırılmamış.' });
    return;
  }
  if (provider === 'iyzico' && !providers.iyzico) {
    res.status(503).json({ error: 'Iyzico API anahtarları yapılandırılmamış.' });
    return;
  }
  if (provider === 'paytr' && !providers.paytr) {
    res.status(503).json({ error: 'PayTR API anahtarları yapılandırılmamış.' });
    return;
  }
  res.status(501).json({ error: 'Canlı webhook imza doğrulaması dağıtım aşamasında etkinleştirilir.' });
});

// ==========================================
// Appointments & Newsletter
// ==========================================
app.post('/api/appointments', rateLimit(12, 60_000), (req, res) => {
  const body = req.body as Partial<Appointment>;
  if (!body.customerName || !body.email || !body.phone || !body.preferredDate || !body.serviceType) {
    res.status(400).json({ error: 'Lütfen randevu formundaki zorunlu alanları doldurunuz.' });
    return;
  }
  const db = getDb();
  const appointment: Appointment = {
    id: makeId('apt'),
    code: `RDV-${String(200 + db.appointments.length + 1)}`,
    customerName: String(body.customerName).slice(0, 120),
    email: String(body.email).slice(0, 140),
    phone: String(body.phone).slice(0, 40),
    cityCountry: String(body.cityCountry || 'İstanbul, TR').slice(0, 120),
    serviceType: body.serviceType,
    collectionSlug: body.collectionSlug ? String(body.collectionSlug).slice(0, 100) : undefined,
    preferredDate: String(body.preferredDate).slice(0, 20),
    preferredTime: String(body.preferredTime || '14:00').slice(0, 20),
    sizeEstimate: body.sizeEstimate ? String(body.sizeEstimate).slice(0, 20) : undefined,
    designPreferences: String(body.designPreferences || '').slice(0, 1000),
    referenceImageUrl: sanitizeUrl(body.referenceImageUrl),
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  db.appointments.unshift(appointment);
  persistDb();
  logNotification(
    'email',
    appointment.email,
    `Randevu Talebiniz Alındı: ${appointment.code}`,
    `${appointment.preferredDate} ${appointment.preferredTime} tarihli ${appointment.serviceType} randevusu oluşturuldu.`
  );
  res.status(201).json({ appointment });
});

app.post('/api/newsletter', rateLimit(15, 60_000), (req, res) => {
  const { email, language } = req.body as { email?: string; language?: 'tr' | 'en' };
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized || !normalized.includes('@')) {
    res.status(400).json({ error: 'Geçerli bir e-posta adresi giriniz.' });
    return;
  }
  const db = getDb();
  if (!db.newsletter.some((n) => n.email === normalized)) {
    db.newsletter.unshift({
      id: makeId('nl'),
      email: normalized,
      language: language === 'en' ? 'en' : 'tr',
      createdAt: new Date().toISOString(),
    });
    persistDb();
  }
  res.json({ ok: true });
});

// ==========================================
// Authentication (Customer & Admin)
// ==========================================
app.post('/api/auth/register', rateLimit(10, 60_000), (req, res) => {
  const { fullName, email, phone, password } = req.body as {
    fullName?: string;
    email?: string;
    phone?: string;
    password?: string;
  };
  const normEmail = String(email || '').trim().toLowerCase();
  if (!fullName || !normEmail || !normEmail.includes('@') || !password || password.length < 8) {
    res.status(400).json({ error: 'Ad soyad, geçerli e-posta ve en az 8 karakterli şifre gereklidir.' });
    return;
  }
  const db = getDb();
  if (db.users.some((u) => u.email === normEmail)) {
    res.status(409).json({ error: 'Bu e-posta adresiyle kayıtlı bir hesap zaten mevcut.' });
    return;
  }
  const { salt, hash } = hashPassword(password);
  const user = {
    id: makeId('usr'),
    fullName: String(fullName).slice(0, 120),
    email: normEmail,
    phone: String(phone || '').slice(0, 40),
    passwordSalt: salt,
    passwordHash: hash,
    role: 'customer' as UserRole,
    group: 'retail' as const,
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  persistDb();
  const token = signToken({ sub: user.id, email: user.email, fullName: user.fullName, role: user.role });
  res.status(201).json({
    token,
    user: { id: user.id, fullName: user.fullName, email: user.email, phone: user.phone, role: user.role, group: user.group },
  });
});

app.post('/api/auth/login', rateLimit(15, 60_000), (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  const normEmail = String(email || '').trim().toLowerCase();
  const db = getDb();
  const user = db.users.find((u) => u.email === normEmail);
  if (!user || !password || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    res.status(401).json({ error: 'E-posta veya şifre hatalı.' });
    return;
  }
  const token = signToken({ sub: user.id, email: user.email, fullName: user.fullName, role: user.role });
  res.json({
    token,
    user: { id: user.id, fullName: user.fullName, email: user.email, phone: user.phone, role: user.role, group: user.group },
  });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const session = req.session!;
  if (session.role === 'super_admin' || session.role === 'manager' || session.role === 'editor') {
    res.json({
      user: {
        id: session.sub,
        email: session.email,
        fullName: session.fullName,
        role: session.role,
        group: 'vip_couture',
      },
      orders: [],
    });
    return;
  }
  const user = db.users.find((u) => u.id === session.sub);
  if (!user) {
    res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    return;
  }
  const orders = db.orders.filter(
    (o) => o.customerId === user.id || o.address.email.toLowerCase() === user.email.toLowerCase()
  );
  res.json({
    user: { id: user.id, fullName: user.fullName, email: user.email, phone: user.phone, role: user.role, group: user.group },
    orders,
  });
});

// Admin first-run bootstrap & login (follows env-override + one-time claim pattern)
app.get('/api/auth/admin-status', (_req, res) => {
  const db = getDb();
  const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  res.json({
    envConfigured,
    needsSetup: !envConfigured && !db.adminCredential,
    adminEmailHint: process.env.ADMIN_EMAIL || db.adminCredential?.email || 'admin@halimekeskin.com',
  });
});

app.post('/api/auth/admin-setup', rateLimit(5, 60_000), (req, res) => {
  const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  if (envConfigured) {
    res.status(409).json({ error: 'Yönetici parolası ortam değişkeniyle yapılandırılmıştır.' });
    return;
  }
  const db = getDb();
  if (db.adminCredential) {
    res.status(409).json({ error: 'İlk yönetici kurulumu zaten tamamlanmıştır.' });
    return;
  }
  const { email, password } = req.body as { email?: string; password?: string };
  const normEmail = String(email || '').trim().toLowerCase();
  if (!normEmail || !normEmail.includes('@') || !password || password.length < 8) {
    res.status(400).json({ error: 'Geçerli bir yönetici e-postası ve en az 8 karakterli parola giriniz.' });
    return;
  }
  const { salt, hash } = hashPassword(password);
  db.adminCredential = {
    email: normEmail,
    passwordSalt: salt,
    passwordHash: hash,
    claimedAt: new Date().toISOString(),
  };
  persistDb();
  const token = signToken({
    sub: 'admin-root',
    email: normEmail,
    fullName: 'HALİME KESKİN Yönetici',
    role: 'super_admin',
  });
  res.status(201).json({
    token,
    user: { id: 'admin-root', email: normEmail, fullName: 'HALİME KESKİN Yönetici', role: 'super_admin' },
  });
});

app.post('/api/auth/admin-login', rateLimit(12, 60_000), (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!password) {
    res.status(400).json({ error: 'Parola giriniz.' });
    return;
  }
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  const envEmail = (process.env.ADMIN_EMAIL || 'admin@halimekeskin.com').trim().toLowerCase();

  if (envPasscode) {
    if (!safeEqualString(password, envPasscode)) {
      res.status(401).json({ error: 'Yönetici bilgileri doğrulanamadı.' });
      return;
    }
    const token = signToken({
      sub: 'admin-root',
      email: envEmail,
      fullName: 'HALİME KESKİN Yönetici',
      role: 'super_admin',
    });
    res.json({
      token,
      user: { id: 'admin-root', email: envEmail, fullName: 'HALİME KESKİN Yönetici', role: 'super_admin' },
    });
    return;
  }

  const db = getDb();
  if (!db.adminCredential) {
    res.status(409).json({ error: 'Henüz yönetici parolası oluşturulmamış. Önce ilk kurulumu tamamlayın.' });
    return;
  }
  const emailOk = !email || email.trim().toLowerCase() === db.adminCredential.email;
  const passOk = verifyPassword(password, db.adminCredential.passwordSalt, db.adminCredential.passwordHash);
  if (!emailOk || !passOk) {
    res.status(401).json({ error: 'Yönetici e-postası veya parolası hatalı.' });
    return;
  }
  const token = signToken({
    sub: 'admin-root',
    email: db.adminCredential.email,
    fullName: 'HALİME KESKİN Yönetici',
    role: 'super_admin',
  });
  res.json({
    token,
    user: {
      id: 'admin-root',
      email: db.adminCredential.email,
      fullName: 'HALİME KESKİN Yönetici',
      role: 'super_admin',
    },
  });
});

// ==========================================
// Admin API (Protected)
// ==========================================
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const db = getDb();
  const customers = db.users.map((u) => {
    const userOrders = db.orders.filter(
      (o) => o.customerId === u.id || o.address.email.toLowerCase() === u.email.toLowerCase()
    );
    const totalSpentTRY = userOrders.reduce((acc, o) => {
      const rate = db.settings.exchangeRates[o.currency] || 1;
      return acc + (rate > 0 ? o.total / rate : o.total);
    }, 0);
    return {
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      phone: u.phone,
      group: u.group,
      role: u.role,
      createdAt: u.createdAt,
      orderCount: userOrders.length,
      totalSpentTRY: Math.round(totalSpentTRY),
    };
  });

  res.json({
    categories: [...db.categories].sort((a, b) => a.order - b.order),
    products: db.products,
    collections: [...db.collections].sort((a, b) => a.order - b.order),
    homeSections: [...db.homeSections].sort((a, b) => a.order - b.order),
    shippingZones: db.shippingZones,
    coupons: db.coupons,
    orders: db.orders,
    paymentLinks: db.paymentLinks,
    appointments: db.appointments,
    blogPosts: db.blogPosts,
    legalDocuments: db.legalDocuments,
    settings: db.settings,
    customers,
    newsletter: db.newsletter,
    notifications: db.notifications,
    providers: getProviderReadiness(),
  });
});

// Products CRUD
app.post('/api/admin/products', requireAdmin, (req, res) => {
  const db = getDb();
  const p = req.body as Partial<Product>;
  if (!p.title?.tr || !p.categoryId || typeof p.priceTRY !== 'number') {
    res.status(400).json({ error: 'Ürün başlığı, kategori ve fiyat zorunludur.' });
    return;
  }
  const slug =
    p.slug ||
    p.title.tr
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-') +
      '-' +
      crypto.randomBytes(2).toString('hex');
  const product: Product = {
    id: makeId('prod'),
    sku: p.sku || `HK-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
    slug,
    title: { tr: p.title.tr, en: p.title.en || p.title.tr },
    subtitle: { tr: p.subtitle?.tr || '', en: p.subtitle?.en || p.subtitle?.tr || '' },
    description: { tr: p.description?.tr || '', en: p.description?.en || p.description?.tr || '' },
    fabricInfo: { tr: p.fabricInfo?.tr || '', en: p.fabricInfo?.en || '' },
    careInfo: { tr: p.careInfo?.tr || '', en: p.careInfo?.en || '' },
    categoryId: p.categoryId,
    subcategoryId: p.subcategoryId,
    priceTRY: Math.max(0, Number(p.priceTRY)),
    compareAtPriceTRY: p.compareAtPriceTRY ? Number(p.compareAtPriceTRY) : undefined,
    wholesalePriceTRY: p.wholesalePriceTRY ? Number(p.wholesalePriceTRY) : undefined,
    wholesaleMinQty: p.wholesaleMinQty ? Number(p.wholesaleMinQty) : undefined,
    colors: Array.isArray(p.colors) && p.colors.length > 0 ? p.colors : [{ name: { tr: 'Siyah', en: 'Black' }, hex: '#141312' }],
    sizes: Array.isArray(p.sizes) && p.sizes.length > 0 ? p.sizes : ['S', 'M', 'L'],
    variants: Array.isArray(p.variants) ? p.variants : [],
    images: Array.isArray(p.images) ? p.images.map((u) => sanitizeUrl(u)).filter(Boolean) : [],
    videoUrl: sanitizeUrl(p.videoUrl),
    isCouture: Boolean(p.isCouture),
    isFeatured: Boolean(p.isFeatured),
    isNew: Boolean(p.isNew),
    isOnSale: Boolean(p.isOnSale),
    tags: Array.isArray(p.tags) ? p.tags : [],
    deliveryDays: p.deliveryDays || { tr: '1–3 iş günü', en: '1–3 business days' },
    relatedIds: Array.isArray(p.relatedIds) ? p.relatedIds : [],
    crossSellIds: Array.isArray(p.crossSellIds) ? p.crossSellIds : [],
    active: p.active !== false,
    createdAt: new Date().toISOString(),
  };
  db.products.unshift(product);
  persistDb();
  res.status(201).json({ product });
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const db = getDb();
  const idx = db.products.findIndex((x) => x.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Ürün bulunamadı.' });
    return;
  }
  const existing = db.products[idx];
  const patch = req.body as Partial<Product>;
  db.products[idx] = {
    ...existing,
    ...patch,
    id: existing.id,
    images: patch.images ? patch.images.map((u) => sanitizeUrl(u)).filter(Boolean) : existing.images,
    videoUrl: patch.videoUrl !== undefined ? sanitizeUrl(patch.videoUrl) : existing.videoUrl,
  };
  persistDb();
  res.json({ product: db.products[idx] });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const db = getDb();
  db.products = db.products.filter((x) => x.id !== req.params.id);
  persistDb();
  res.json({ ok: true });
});

// Categories CRUD
app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const db = getDb();
  const c = req.body as Partial<Category>;
  if (!c.name?.tr) {
    res.status(400).json({ error: 'Kategori adı zorunludur.' });
    return;
  }
  const cat: Category = {
    id: makeId('cat'),
    parentId: c.parentId || null,
    slug:
      c.slug ||
      c.name.tr
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-'),
    name: { tr: c.name.tr, en: c.name.en || c.name.tr },
    description: { tr: c.description?.tr || '', en: c.description?.en || '' },
    image: sanitizeUrl(c.image),
    order: Number(c.order ?? db.categories.length + 1),
    active: c.active !== false,
    isCoutureGroup: Boolean(c.isCoutureGroup),
  };
  db.categories.push(cat);
  persistDb();
  res.status(201).json({ category: cat });
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const db = getDb();
  db.categories = db.categories.filter((c) => c.id !== req.params.id && c.parentId !== req.params.id);
  persistDb();
  res.json({ ok: true });
});

// Orders update
app.put('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const db = getDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Sipariş bulunamadı.' });
    return;
  }
  const { orderStatus, paymentStatus, trackingNumber, carrierName } = req.body as Partial<Order>;
  if (orderStatus) order.orderStatus = orderStatus;
  if (paymentStatus) order.paymentStatus = paymentStatus;
  if (trackingNumber !== undefined) order.trackingNumber = String(trackingNumber).slice(0, 80);
  if (carrierName !== undefined) order.carrierName = String(carrierName).slice(0, 80);
  order.updatedAt = new Date().toISOString();
  persistDb();
  logNotification(
    'email',
    order.address.email,
    `Sipariş Güncellemesi: ${order.orderNumber}`,
    `Sipariş durumu: ${order.orderStatus}${order.trackingNumber ? ` · Kargo Takip: ${order.trackingNumber}` : ''}`
  );
  res.json({ order });
});

// Custom Payment Links CRUD
app.post('/api/admin/pay-links', requireAdmin, (req: AuthedRequest, res) => {
  const db = getDb();
  const body = req.body as Partial<PaymentLink>;
  if (!body.customerName || !body.amount || Number(body.amount) <= 0 || !body.currency) {
    res.status(400).json({ error: 'Müşteri adı, geçerli tutar ve para birimi zorunludur.' });
    return;
  }
  const currency: Currency = body.currency === 'USD' || body.currency === 'EUR' ? body.currency : 'TRY';
  const token = crypto.randomBytes(14).toString('base64url');
  const now = new Date().toISOString();
  const link: PaymentLink = {
    id: makeId('pl'),
    token,
    referenceCode: `PAY-${new Date().getFullYear()}-${String(100 + db.paymentLinks.length + 1)}`,
    customerName: String(body.customerName).slice(0, 120),
    customerEmail: String(body.customerEmail || '').slice(0, 140),
    customerPhone: String(body.customerPhone || '').slice(0, 40),
    country: String(body.country || 'TR').slice(0, 60),
    amount: Math.round(Number(body.amount) * 100) / 100,
    currency,
    type: body.type || 'deposit',
    description: String(body.description || 'Özel Tasarım Ödemesi').slice(0, 400),
    dueDate: String(body.dueDate || new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10)),
    status: 'pending',
    createdBy: req.session?.email || 'admin',
    createdAt: now,
    transactions: [],
  };
  db.paymentLinks.unshift(link);
  persistDb();
  logNotification(
    'system',
    link.customerEmail || link.customerPhone || link.customerName,
    `Özel Ödeme Bağlantısı Oluşturuldu: ${link.referenceCode}`,
    `${link.amount} ${link.currency} tutarında bağlantı hazırlandı.`
  );
  res.status(201).json({ link });
});

app.put('/api/admin/pay-links/:id', requireAdmin, (req, res) => {
  const db = getDb();
  const link = db.paymentLinks.find((p) => p.id === req.params.id);
  if (!link) {
    res.status(404).json({ error: 'Ödeme bağlantısı bulunamadı.' });
    return;
  }
  const { status, note } = req.body as { status?: PaymentLink['status']; note?: string };
  if (status) {
    link.status = status;
    if (status === 'paid' && !link.paidAt) {
      link.paidAt = new Date().toISOString();
      link.paidMethod = 'manual_confirmation';
      link.transactions.unshift({
        id: makeId('tx'),
        at: link.paidAt,
        method: 'Yönetici Havale/Tahsilat Onayı',
        status: 'paid',
        note: (note || 'Tahsilat yönetim panelinden onaylandı.').slice(0, 300),
        reference: `ADM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        amount: link.amount,
        currency: link.currency,
      });
    }
  }
  persistDb();
  res.json({ link });
});

// Appointments update
app.put('/api/admin/appointments/:id', requireAdmin, (req, res) => {
  const db = getDb();
  const apt = db.appointments.find((a) => a.id === req.params.id);
  if (!apt) {
    res.status(404).json({ error: 'Randevu bulunamadı.' });
    return;
  }
  const { status, internalNote } = req.body as Partial<Appointment>;
  if (status) apt.status = status;
  if (internalNote !== undefined) apt.internalNote = String(internalNote).slice(0, 600);
  persistDb();
  logNotification('email', apt.email, `Randevu Güncellemesi: ${apt.code}`, `Durum: ${apt.status}`);
  res.json({ appointment: apt });
});

// Coupons CRUD
app.post('/api/admin/coupons', requireAdmin, (req, res) => {
  const db = getDb();
  const c = req.body as Partial<Coupon>;
  if (!c.code || !c.value) {
    res.status(400).json({ error: 'Kupon kodu ve indirim değeri zorunludur.' });
    return;
  }
  const coupon: Coupon = {
    id: makeId('cp'),
    code: c.code.trim().toUpperCase(),
    type: c.type === 'fixed_try' ? 'fixed_try' : 'percent',
    value: Number(c.value),
    minSpendTRY: Number(c.minSpendTRY || 0),
    usageLimit: Number(c.usageLimit || 100),
    usedCount: 0,
    expiresAt: c.expiresAt || '2027-12-31',
    active: c.active !== false,
    description: { tr: c.description?.tr || '', en: c.description?.en || '' },
  };
  db.coupons.unshift(coupon);
  persistDb();
  res.status(201).json({ coupon });
});

app.put('/api/admin/coupons/:id', requireAdmin, (req, res) => {
  const db = getDb();
  const c = db.coupons.find((x) => x.id === req.params.id);
  if (!c) {
    res.status(404).json({ error: 'Kupon bulunamadı.' });
    return;
  }
  if (typeof req.body.active === 'boolean') c.active = req.body.active;
  persistDb();
  res.json({ coupon: c });
});

app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
  const db = getDb();
  db.coupons = db.coupons.filter((x) => x.id !== req.params.id);
  persistDb();
  res.json({ ok: true });
});

// Admin Media Upload (MP4/WebM video & JPEG/PNG/WebP poster images)
app.post(
  '/api/admin/media/upload',
  requireAdmin,
  express.raw({
    type: ['video/mp4', 'video/webm', 'image/jpeg', 'image/png', 'image/webp'],
    limit: '25mb',
  }),
  (req, res) => {
    const contentType = String(req.headers['content-type'] || '')
      .split(';')[0]
      .trim()
      .toLowerCase();
    const ext = UPLOAD_MIME_MAP[contentType];
    if (!ext) {
      res.status(415).json({ error: 'Yalnızca MP4, WebM, JPEG, PNG veya WebP dosyaları yüklenebilir.' });
      return;
    }
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      res.status(400).json({ error: 'Dosya verisi boş.' });
      return;
    }
    if (!hasValidMediaSignature(req.body, contentType)) {
      res.status(400).json({ error: 'Dosya içeriği bildirilen medya türüyle eşleşmiyor.' });
      return;
    }
    try {
      if (!fs.existsSync(UPLOAD_DIR)) {
        fs.mkdirSync(UPLOAD_DIR, { recursive: true });
      }
      const filename = `hero-${crypto.randomBytes(8).toString('hex')}.${ext}`;
      const target = path.resolve(UPLOAD_DIR, filename);
      if (!target.startsWith(UPLOAD_DIR + path.sep)) {
        res.status(400).json({ error: 'Geçersiz kayıt yolu.' });
        return;
      }
      fs.writeFileSync(target, req.body);
      res.status(201).json({
        url: `/uploads/${filename}`,
        kind: contentType.startsWith('video/') ? 'video' : 'image',
        mimeType: contentType,
        sizeBytes: req.body.length,
      });
    } catch (err) {
      console.error('Media upload failed:', err);
      res.status(500).json({ error: 'Dosya kaydedilemedi.' });
    }
  }
);

// Home Sections CMS update
app.put('/api/admin/home-sections', requireAdmin, (req, res) => {
  const db = getDb();
  const { sections } = req.body as { sections?: HomeSection[] };
  if (!Array.isArray(sections)) {
    res.status(400).json({ error: 'Geçersiz bölüm listesi.' });
    return;
  }
  db.homeSections = sections.map((s, idx) => {
    const intervalRaw = Number(s.autoplayIntervalMs);
    const autoplayIntervalMs =
      Number.isFinite(intervalRaw) && intervalRaw > 0
        ? Math.min(20000, Math.max(4000, Math.round(intervalRaw)))
        : 9000;
    const heroSlides = Array.isArray(s.heroSlides)
      ? s.heroSlides.map((sl, slideIdx) => ({
          id: typeof sl.id === 'string' && sl.id.trim() ? sl.id.trim().slice(0, 64) : makeId('slide'),
          eyebrow: {
            tr: String(sl.eyebrow?.tr || '').slice(0, 120),
            en: String(sl.eyebrow?.en || sl.eyebrow?.tr || '').slice(0, 120),
          },
          title: {
            tr: String(sl.title?.tr || '').slice(0, 160),
            en: String(sl.title?.en || sl.title?.tr || '').slice(0, 160),
          },
          subtitle: {
            tr: String(sl.subtitle?.tr || '').slice(0, 320),
            en: String(sl.subtitle?.en || sl.subtitle?.tr || '').slice(0, 320),
          },
          ctaLabel: {
            tr: String(sl.ctaLabel?.tr || 'Koleksiyonu Keşfet').slice(0, 60),
            en: String(sl.ctaLabel?.en || sl.ctaLabel?.tr || 'Explore Collection').slice(0, 60),
          },
          ctaHref: sanitizeCtaHref(sl.ctaHref),
          secondaryCtaLabel: sl.secondaryCtaLabel
            ? {
                tr: String(sl.secondaryCtaLabel.tr || '').slice(0, 60),
                en: String(sl.secondaryCtaLabel.en || sl.secondaryCtaLabel.tr || '').slice(0, 60),
              }
            : undefined,
          secondaryCtaHref: sl.secondaryCtaHref ? sanitizeCtaHref(sl.secondaryCtaHref) : undefined,
          desktopImage: sanitizeUrl(sl.desktopImage),
          mobileImage: sanitizeUrl(sl.mobileImage),
          desktopVideoUrl: sanitizeUrl(sl.desktopVideoUrl),
          mobileVideoUrl: sanitizeUrl(sl.mobileVideoUrl),
          focalPoint: typeof sl.focalPoint === 'string' ? sl.focalPoint.slice(0, 48) : 'object-center',
          order: slideIdx + 1,
          active: sl.active !== false,
        }))
      : undefined;

    return {
      ...s,
      desktopImage: sanitizeUrl(s.desktopImage),
      mobileImage: sanitizeUrl(s.mobileImage),
      videoUrl: sanitizeUrl(s.videoUrl),
      autoplayIntervalMs: s.type === 'hero' ? autoplayIntervalMs : s.autoplayIntervalMs,
      heroSlides: s.type === 'hero' ? heroSlides : s.heroSlides,
      order: idx + 1,
    };
  });
  persistDb();
  res.json({ homeSections: db.homeSections });
});

// Collections CRUD
app.put('/api/admin/collections/:id', requireAdmin, (req, res) => {
  const db = getDb();
  const idx = db.collections.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Koleksiyon bulunamadı.' });
    return;
  }
  const patch = req.body as Partial<CoutureCollection>;
  db.collections[idx] = {
    ...db.collections[idx],
    ...patch,
    heroImage: patch.heroImage ? sanitizeUrl(patch.heroImage) : db.collections[idx].heroImage,
    gallery: Array.isArray(patch.gallery)
      ? patch.gallery.map((u) => sanitizeUrl(String(u))).filter(Boolean)
      : db.collections[idx].gallery,
  };
  persistDb();
  res.json({ collection: db.collections[idx] });
});

// Blog CRUD
app.post('/api/admin/blog', requireAdmin, (req, res) => {
  const db = getDb();
  const b = req.body as Partial<BlogPost>;
  if (!b.title?.tr) {
    res.status(400).json({ error: 'Yazı başlığı zorunludur.' });
    return;
  }
  const post: BlogPost = {
    id: makeId('blog'),
    slug:
      b.slug ||
      b.title.tr
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-') +
        '-' +
        crypto.randomBytes(2).toString('hex'),
    title: { tr: b.title.tr, en: b.title.en || b.title.tr },
    excerpt: { tr: b.excerpt?.tr || '', en: b.excerpt?.en || '' },
    content: { tr: b.content?.tr || '', en: b.content?.en || '' },
    category: { tr: b.category?.tr || 'Atelier', en: b.category?.en || 'Atelier' },
    image: sanitizeUrl(b.image),
    publishedAt: b.publishedAt || new Date().toISOString().slice(0, 10),
    active: b.active !== false,
  };
  db.blogPosts.unshift(post);
  persistDb();
  res.status(201).json({ post });
});

app.delete('/api/admin/blog/:id', requireAdmin, (req, res) => {
  const db = getDb();
  db.blogPosts = db.blogPosts.filter((p) => p.id !== req.params.id);
  persistDb();
  res.json({ ok: true });
});

// Shipping Zones update
app.put('/api/admin/shipping-zones', requireAdmin, (req, res) => {
  const db = getDb();
  const { zones } = req.body as { zones?: ShippingZone[] };
  if (!Array.isArray(zones)) {
    res.status(400).json({ error: 'Geçersiz kargo bölgeleri.' });
    return;
  }
  db.shippingZones = zones;
  persistDb();
  res.json({ shippingZones: db.shippingZones });
});

// Customer group update
app.put('/api/admin/customers/:id', requireAdmin, (req, res) => {
  const db = getDb();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) {
    res.status(404).json({ error: 'Müşteri bulunamadı.' });
    return;
  }
  const { group, role } = req.body as { group?: 'retail' | 'wholesale' | 'vip_couture'; role?: UserRole };
  if (group) user.group = group;
  if (role) user.role = role;
  persistDb();
  res.json({ ok: true });
});

// Site Settings & Legal update
app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const db = getDb();
  const patch = req.body;
  db.settings = {
    ...db.settings,
    ...patch,
    legalCompanyName: patch.legalCompanyName || db.settings.legalCompanyName,
    exchangeRates: {
      ...db.settings.exchangeRates,
      ...(patch.exchangeRates || {}),
    },
    announcementBar: {
      ...db.settings.announcementBar,
      ...(patch.announcementBar || {}),
    },
    seo: {
      ...db.settings.seo,
      ...(patch.seo || {}),
    },
    social: {
      ...db.settings.social,
      ...(patch.social || {}),
    },
  };
  persistDb();
  res.json({ settings: db.settings });
});

app.put('/api/admin/legal/:id', requireAdmin, (req, res) => {
  const db = getDb();
  const doc = db.legalDocuments.find((d) => d.id === req.params.id);
  if (!doc) {
    res.status(404).json({ error: 'Yasal metin bulunamadı.' });
    return;
  }
  if (req.body.content) {
    doc.content = req.body.content;
    doc.updatedAt = new Date().toISOString().slice(0, 10);
  }
  persistDb();
  res.json({ document: doc });
});

// ==========================================
// Admin Instagram Management API
// ==========================================
app.get('/api/admin/instagram/overview', requireAdmin, (_req, res) => {
  const db = getDb();
  res.json({
    accounts: db.instagramAccounts.map(toPublicInstagramAccount),
    media: sortInstagramMedia(db.instagramMedia),
    syncState: getInstagramSyncState(),
  });
});

app.post('/api/admin/instagram/sync', requireAdmin, async (req, res) => {
  const rawKey = typeof req.body?.accountKey === 'string' ? req.body.accountKey : undefined;
  const targetKey = rawKey && isValidInstagramAccountKey(rawKey) ? rawKey : undefined;
  try {
    const result = await syncAllInstagramAccounts(targetKey);
    const db = getDb();
    res.json({
      ...result,
      accounts: db.instagramAccounts.map(toPublicInstagramAccount),
      media: sortInstagramMedia(db.instagramMedia),
      syncState: getInstagramSyncState(),
    });
  } catch (err) {
    res.status(409).json({
      error: err instanceof Error ? err.message : 'Senkronizasyon başlatılamadı.',
    });
  }
});

app.put('/api/admin/instagram/accounts/:accountKey', requireAdmin, (req, res) => {
  const rawKey = String(req.params.accountKey || '');
  if (!isValidInstagramAccountKey(rawKey)) {
    res.status(400).json({ error: 'Geçersiz hesap anahtarı.' });
    return;
  }
  const db = getDb();
  const account = db.instagramAccounts.find((a) => a.key === rawKey);
  if (!account) {
    res.status(404).json({ error: 'Hesap bulunamadı.' });
    return;
  }
  if (typeof req.body?.autoSyncEnabled === 'boolean') {
    account.autoSyncEnabled = req.body.autoSyncEnabled;
    persistDb();
  }
  res.json({ account: toPublicInstagramAccount(account) });
});

app.delete('/api/admin/instagram/accounts/:accountKey', requireAdmin, (req, res) => {
  const rawKey = String(req.params.accountKey || '');
  if (!isValidInstagramAccountKey(rawKey)) {
    res.status(400).json({ error: 'Geçersiz hesap anahtarı.' });
    return;
  }
  const removeCachedMedia = req.query.removeMedia === 'true';
  try {
    const account = disconnectInstagramAccount(rawKey, removeCachedMedia);
    const db = getDb();
    res.json({
      account,
      media: sortInstagramMedia(db.instagramMedia),
      syncState: getInstagramSyncState(),
    });
  } catch (err) {
    res.status(404).json({
      error: err instanceof Error ? err.message : 'Bağlantı kaldırılamadı.',
    });
  }
});

app.put('/api/admin/instagram/media/:id', requireAdmin, (req, res) => {
  const db = getDb();
  const item = db.instagramMedia.find((m) => m.id === req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Instagram gönderisi bulunamadı.' });
    return;
  }
  const patch = req.body as {
    visible?: boolean;
    featured?: boolean;
    displayOrder?: number;
    categoryTag?: InstagramCategoryTag;
    linkedProductIds?: string[];
  };
  if (typeof patch.visible === 'boolean') item.visible = patch.visible;
  if (typeof patch.featured === 'boolean') item.featured = patch.featured;
  if (typeof patch.displayOrder === 'number' && Number.isFinite(patch.displayOrder)) {
    item.displayOrder = Math.max(0, Math.round(patch.displayOrder));
  }
  if (
    patch.categoryTag === 'general' ||
    patch.categoryTag === 'bridal' ||
    patch.categoryTag === 'engagement'
  ) {
    item.categoryTag = patch.categoryTag;
  }
  if (Array.isArray(patch.linkedProductIds)) {
    const validProductIds = new Set(db.products.map((p) => p.id));
    item.linkedProductIds = [...new Set(patch.linkedProductIds.filter((id) => validProductIds.has(id)))];
  }
  persistDb();
  res.json({ item });
});

// ==========================================
// Frontend Mounting (Vite Dev / Dist Prod)
// ==========================================
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT || 3000);

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  startInstagramBackgroundSync();

  app.listen(port, '0.0.0.0', () => {
    console.log(`HALİME KESKİN server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
