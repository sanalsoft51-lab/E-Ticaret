import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  Appointment,
  BlogPost,
  Category,
  Coupon,
  CoutureCollection,
  HomeSection,
  InstagramAccountKey,
  InstagramMediaItem,
  LegalDocument,
  NotificationLog,
  Order,
  PaymentLink,
  Product,
  ShippingZone,
  SiteSettings,
  UserRole,
} from '../shared/types.ts';
import {
  seedBlogPosts,
  seedCategories,
  seedCollections,
  seedCoupons,
  seedHeroSlides,
  seedHomeSections,
  seedLegalDocuments,
  seedOrders,
  seedPaymentLinks,
  seedProducts,
  seedSettings,
  seedShippingZones,
} from './seedData.ts';

export interface StoredUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  passwordSalt: string;
  passwordHash: string;
  role: UserRole;
  group: 'retail' | 'wholesale' | 'vip_couture';
  createdAt: string;
}

export interface AdminCredential {
  email: string;
  passwordSalt: string;
  passwordHash: string;
  claimedAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  language: 'tr' | 'en';
  createdAt: string;
}

export interface StoredInstagramAccount {
  key: InstagramAccountKey;
  handle: string;
  profileUrl: string;
  displayName: string;
  connected: boolean;
  igUserId?: string;
  username?: string;
  accountType?: string;
  /** Server-only AES-256-GCM ciphertext; never sent to clients. */
  encryptedToken?: string;
  tokenIv?: string;
  tokenTag?: string;
  tokenExpiresAt?: string;
  lastSyncAt?: string;
  lastError?: string;
  autoSyncEnabled: boolean;
}

export interface StoredInstagramSyncMeta {
  lastAttemptAt?: string;
  lastSuccessAt?: string;
  lastError?: string;
  rateLimitUsagePct?: number;
}

export interface DatabaseSchema {
  version: number;
  categories: Category[];
  products: Product[];
  collections: CoutureCollection[];
  homeSections: HomeSection[];
  shippingZones: ShippingZone[];
  coupons: Coupon[];
  orders: Order[];
  paymentLinks: PaymentLink[];
  appointments: Appointment[];
  blogPosts: BlogPost[];
  legalDocuments: LegalDocument[];
  settings: SiteSettings;
  users: StoredUser[];
  adminCredential: AdminCredential | null;
  newsletter: NewsletterSubscriber[];
  notifications: NotificationLog[];
  instagramAccounts: StoredInstagramAccount[];
  instagramMedia: InstagramMediaItem[];
  instagramSyncMeta: StoredInstagramSyncMeta;
}

export function createDefaultInstagramAccounts(): StoredInstagramAccount[] {
  return [
    {
      key: 'halime_keskin_fashion',
      handle: '@halime_keskin_fashion',
      profileUrl: 'https://www.instagram.com/halime_keskin_fashion/',
      displayName: 'HALİME KESKİN Fashion',
      connected: false,
      autoSyncEnabled: true,
    },
    {
      key: 'halimekeskinofficial',
      handle: '@halimekeskinofficial',
      profileUrl: 'https://www.instagram.com/halimekeskinofficial/',
      displayName: 'HALİME KESKİN Official',
      connected: false,
      autoSyncEnabled: true,
    },
  ];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'halime_keskin_db.json');

const LEGACY_PLACEHOLDER_IDS = new Set([
  'prod-4',
  'prod-5',
  'prod-6',
  'prod-7',
  'prod-8',
  'prod-9',
  'prod-10',
]);

function createInitialDb(): DatabaseSchema {
  return {
    version: 6,
    categories: seedCategories,
    products: seedProducts,
    collections: seedCollections,
    homeSections: seedHomeSections,
    shippingZones: seedShippingZones,
    coupons: seedCoupons,
    orders: seedOrders,
    paymentLinks: seedPaymentLinks,
    appointments: [],
    blogPosts: seedBlogPosts,
    legalDocuments: seedLegalDocuments,
    settings: seedSettings,
    users: [],
    adminCredential: null,
    newsletter: [],
    notifications: [],
    instagramAccounts: createDefaultInstagramAccounts(),
    instagramMedia: [],
    instagramSyncMeta: {},
  };
}

let cachedDb: DatabaseSchema | null = null;

export function getDb(): DatabaseSchema {
  if (cachedDb) {
    return cachedDb;
  }
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
      const initial = createInitialDb();
      const loaded: DatabaseSchema = {
        ...initial,
        ...parsed,
        settings: {
          ...initial.settings,
          ...(parsed.settings || {}),
        },
      };

      // Migrate v1/v2 store to v3: preserve all custom data, attach cinematic hero slides if missing
      let migrated = false;
      if ((parsed.version || 1) < 2) {
        const existingCatIds = new Set(loaded.categories.map((c) => c.id));
        const missingCats = seedCategories.filter((c) => !existingCatIds.has(c.id));
        loaded.categories = [...loaded.categories, ...missingCats];

        const customProducts = loaded.products.filter(
          (p) =>
            !LEGACY_PLACEHOLDER_IDS.has(p.id) &&
            !p.id.startsWith('sp-') &&
            !['prod-1', 'prod-2', 'prod-3'].includes(p.id)
        );
        loaded.products = [...seedProducts, ...customProducts];
        migrated = true;
      }

      if ((parsed.version || 1) < 3) {
        loaded.homeSections = loaded.homeSections.map((sec) => {
          if (sec.type !== 'hero') return sec;
          if (Array.isArray(sec.heroSlides) && sec.heroSlides.length > 0) return sec;
          return {
            ...sec,
            heroSlides: seedHeroSlides.map((sl, idx) =>
              idx === 0
                ? {
                    ...sl,
                    title: sec.title || sl.title,
                    subtitle: sec.subtitle || sl.subtitle,
                    ctaLabel: sec.ctaLabel || sl.ctaLabel,
                    ctaHref: sec.ctaHref || sl.ctaHref,
                    desktopImage: sec.desktopImage || sl.desktopImage,
                    mobileImage: sec.mobileImage || sl.mobileImage,
                    desktopVideoUrl: sec.videoUrl || sl.desktopVideoUrl || '',
                  }
                : sl
            ),
            autoplayIntervalMs: sec.autoplayIntervalMs || 9000,
          };
        });
        migrated = true;
      }

      if ((parsed.version || 1) < 4) {
        loaded.collections = seedCollections;
        loaded.homeSections = seedHomeSections;
        migrated = true;
      }

      if ((parsed.version || 1) < 5) {
        loaded.homeSections = seedHomeSections;
        migrated = true;
      }

      if ((parsed.version || 1) < 6) {
        const defaults = createDefaultInstagramAccounts();
        const existing = Array.isArray(parsed.instagramAccounts) ? parsed.instagramAccounts : [];
        const byKey = new Map(existing.map((a) => [a.key, a]));
        loaded.instagramAccounts = defaults.map((def) => byKey.get(def.key) || def);
        loaded.instagramMedia = Array.isArray(parsed.instagramMedia) ? parsed.instagramMedia : [];
        loaded.instagramSyncMeta = parsed.instagramSyncMeta || {};
        migrated = true;
      }

      // Ensure both official brand accounts always exist in memory
      if (!Array.isArray(loaded.instagramAccounts) || loaded.instagramAccounts.length === 0) {
        loaded.instagramAccounts = createDefaultInstagramAccounts();
        migrated = true;
      } else {
        const defaults = createDefaultInstagramAccounts();
        const existingKeys = new Set(loaded.instagramAccounts.map((a) => a.key));
        for (const def of defaults) {
          if (!existingKeys.has(def.key)) {
            loaded.instagramAccounts.push(def);
            migrated = true;
          }
        }
      }
      if (!Array.isArray(loaded.instagramMedia)) {
        loaded.instagramMedia = [];
        migrated = true;
      }
      if (!loaded.instagramSyncMeta) {
        loaded.instagramSyncMeta = {};
        migrated = true;
      }

      if (migrated) {
        loaded.version = 6;
        cachedDb = loaded;
        persistDb();
        return cachedDb;
      }

      cachedDb = loaded;
      return cachedDb;
    }
  } catch (err) {
    console.error('Failed to read local store, initializing clean state:', err);
  }
  cachedDb = createInitialDb();
  persistDb();
  return cachedDb;
}

export function persistDb(): void {
  if (!cachedDb) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(cachedDb, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
}

export function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(storedHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function safeEqualString(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export function sanitizeUrl(url: string | undefined): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    // invalid URL
  }
  return '';
}

export function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(5).toString('hex')}`;
}

export function logNotification(
  channel: 'email' | 'whatsapp' | 'system',
  recipient: string,
  subject: string,
  summary: string
): void {
  const db = getDb();
  db.notifications.unshift({
    id: makeId('ntf'),
    channel,
    recipient,
    subject,
    summary,
    createdAt: new Date().toISOString(),
  });
  if (db.notifications.length > 200) {
    db.notifications = db.notifications.slice(0, 200);
  }
  persistDb();
}
