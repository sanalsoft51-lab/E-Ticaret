export type Language = 'tr' | 'en';
export type Currency = 'TRY' | 'USD' | 'EUR';
export type UserRole = 'super_admin' | 'manager' | 'editor' | 'customer';

export interface LocalizedText {
  tr: string;
  en: string;
}

export interface Category {
  id: string;
  parentId: string | null;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  image: string;
  order: number;
  active: boolean;
  isCoutureGroup?: boolean;
}

export interface ProductColor {
  name: LocalizedText;
  hex: string;
}

export interface ProductVariant {
  id: string;
  size: string;
  colorHex: string;
  stock: number;
  sku: string;
}

export interface Product {
  id: string;
  sku: string;
  slug: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  fabricInfo: LocalizedText;
  careInfo: LocalizedText;
  categoryId: string;
  subcategoryId?: string;
  priceTRY: number;
  compareAtPriceTRY?: number;
  wholesalePriceTRY?: number;
  wholesaleMinQty?: number;
  colors: ProductColor[];
  sizes: string[];
  variants: ProductVariant[];
  images: string[];
  videoUrl?: string;
  isCouture: boolean;
  isFeatured: boolean;
  isNew: boolean;
  isOnSale: boolean;
  tags: string[];
  deliveryDays: LocalizedText;
  relatedIds: string[];
  crossSellIds: string[];
  active: boolean;
  createdAt: string;
}

export interface CoutureCollection {
  id: string;
  slug: string;
  season: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  story: LocalizedText;
  craftNotes: LocalizedText;
  heroImage: string;
  gallery: string[];
  videoUrl?: string;
  featuredProductIds: string[];
  order: number;
  active: boolean;
}

export interface HeroSlide {
  id: string;
  eyebrow: LocalizedText;
  title: LocalizedText;
  subtitle: LocalizedText;
  ctaLabel: LocalizedText;
  ctaHref: string;
  secondaryCtaLabel?: LocalizedText;
  secondaryCtaHref?: string;
  desktopImage: string;
  mobileImage: string;
  desktopVideoUrl?: string;
  mobileVideoUrl?: string;
  focalPoint?: string;
  order: number;
  active: boolean;
}

export interface HomeSection {
  id: string;
  type:
    | 'hero'
    | 'couture_showcase'
    | 'engagement_feature'
    | 'bridal_feature'
    | 'evening_feature'
    | 'appointment_feature'
    | 'featured_products'
    | 'new_arrivals'
    | 'categories_grid'
    | 'campaign_banner'
    | 'brand_story'
    | 'journal_preview'
    | 'social_gallery';
  title: LocalizedText;
  subtitle: LocalizedText;
  ctaLabel: LocalizedText;
  ctaHref: string;
  desktopImage: string;
  mobileImage: string;
  videoUrl?: string;
  heroSlides?: HeroSlide[];
  autoplayIntervalMs?: number;
  order: number;
  active: boolean;
}

export interface ShippingZone {
  id: string;
  code: string;
  name: LocalizedText;
  countries: string[];
  rateTRY: number;
  freeThresholdTRY: number;
  estimatedDays: LocalizedText;
  taxNote: LocalizedText;
  customsNote: LocalizedText;
  active: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed_try';
  value: number;
  minSpendTRY: number;
  usageLimit: number;
  usedCount: number;
  expiresAt: string;
  active: boolean;
  description: LocalizedText;
}

export type OrderStatus =
  | 'pending_payment'
  | 'awaiting_transfer'
  | 'confirmed'
  | 'preparing'
  | 'shipped'
  | 'delivered'
  | 'return_requested'
  | 'refunded'
  | 'cancelled';

export type PaymentMethod =
  | 'bank_transfer'
  | 'cash_on_delivery'
  | 'card_on_delivery'
  | 'card_virtual_pos';

export interface OrderItem {
  productId: string;
  sku: string;
  title: string;
  image: string;
  colorName: string;
  colorHex: string;
  size: string;
  qty: number;
  unitPrice: number;
  isWholesale?: boolean;
}

export interface OrderAddress {
  fullName: string;
  email: string;
  phone: string;
  countryCode: string;
  city: string;
  district: string;
  addressLine: string;
  postalCode: string;
  invoiceType: 'individual' | 'corporate';
  companyName?: string;
  taxOffice?: string;
  taxNumber?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId?: string;
  isGuest: boolean;
  items: OrderItem[];
  currency: Currency;
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  shippingFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'pending' | 'awaiting_transfer' | 'paid' | 'test_paid' | 'refunded';
  orderStatus: OrderStatus;
  shippingZoneCode: string;
  trackingNumber?: string;
  carrierName?: string;
  address: OrderAddress;
  notes?: string;
  returnReason?: string;
  legalAcceptedAt: string;
  invoiceIssuer: string;
  createdAt: string;
  updatedAt: string;
}

export type PaymentLinkType = 'deposit' | 'installment' | 'balance' | 'bespoke_full';
export type PaymentLinkStatus = 'pending' | 'awaiting_transfer' | 'paid' | 'expired' | 'cancelled';

export interface PaymentTransaction {
  id: string;
  at: string;
  method: string;
  status: string;
  note: string;
  reference: string;
  amount: number;
  currency: Currency;
}

export interface PaymentLink {
  id: string;
  token: string;
  referenceCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  country: string;
  amount: number;
  currency: Currency;
  type: PaymentLinkType;
  description: string;
  dueDate: string;
  status: PaymentLinkStatus;
  paidAt?: string;
  paidMethod?: string;
  paidReference?: string;
  createdBy: string;
  createdAt: string;
  transactions: PaymentTransaction[];
}

export interface Appointment {
  id: string;
  code: string;
  customerName: string;
  email: string;
  phone: string;
  cityCountry: string;
  serviceType: 'bridal' | 'evening' | 'after_party' | 'engagement' | 'bespoke';
  collectionSlug?: string;
  preferredDate: string;
  preferredTime: string;
  sizeEstimate?: string;
  designPreferences: string;
  referenceImageUrl?: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  internalNote?: string;
  createdAt: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: LocalizedText;
  excerpt: LocalizedText;
  content: LocalizedText;
  category: LocalizedText;
  image: string;
  publishedAt: string;
  seoTitle?: LocalizedText;
  seoDescription?: LocalizedText;
  active: boolean;
}

export interface CustomerSummary {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  group: 'retail' | 'wholesale' | 'vip_couture';
  role: UserRole;
  createdAt: string;
  orderCount: number;
  totalSpentTRY: number;
}

export interface LegalDocument {
  id: string;
  slug: string;
  title: LocalizedText;
  content: LocalizedText;
  requiresApprovalNote: boolean;
  updatedAt: string;
}

export interface NotificationLog {
  id: string;
  channel: 'email' | 'whatsapp' | 'system';
  recipient: string;
  subject: string;
  summary: string;
  createdAt: string;
}

export interface SiteSettings {
  brandName: string;
  legalCompanyName: string;
  companyAddress: string;
  taxOffice: string;
  taxNumber: string;
  mersisNumber: string;
  etbisStatus: string;
  supportEmail: string;
  supportPhone: string;
  whatsappNumber: string;
  atelierCity: LocalizedText;
  announcementBar: {
    active: boolean;
    text: LocalizedText;
    href: string;
  };
  exchangeRates: {
    TRY: number;
    USD: number;
    EUR: number;
  };
  bankAccounts: Array<{
    id: string;
    bankName: string;
    accountHolder: string;
    currency: Currency;
    iban: string;
    swift?: string;
  }>;
  social: {
    instagram: string;
    pinterest: string;
    tiktok: string;
    youtube: string;
  };
  seo: {
    defaultTitle: LocalizedText;
    defaultDescription: LocalizedText;
    ga4MeasurementId: string;
    metaPixelId: string;
    searchConsoleVerification: string;
  };
  activeLanguages: Language[];
  cashOnDeliveryFeeTRY: number;
  enableWholesale: boolean;
}

export type InstagramAccountKey = 'halime_keskin_fashion' | 'halimekeskinofficial';
export type InstagramMediaType = 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
export type InstagramCategoryTag = 'general' | 'bridal' | 'engagement';

export interface InstagramAccount {
  key: InstagramAccountKey;
  handle: string;
  profileUrl: string;
  displayName: string;
  connected: boolean;
  igUserId?: string;
  username?: string;
  accountType?: string;
  tokenExpiresAt?: string;
  tokenExpiringSoon?: boolean;
  lastSyncAt?: string;
  lastError?: string;
  mediaCount: number;
  autoSyncEnabled: boolean;
}

export interface InstagramMediaItem {
  id: string;
  accountKey: InstagramAccountKey;
  accountHandle: string;
  igMediaId: string;
  mediaType: InstagramMediaType;
  isReel: boolean;
  mediaUrl: string;
  thumbnailUrl?: string;
  permalink: string;
  caption: string;
  timestamp: string;
  visible: boolean;
  featured: boolean;
  displayOrder: number;
  categoryTag: InstagramCategoryTag;
  linkedProductIds: string[];
  syncedAt: string;
}

export interface InstagramSyncState {
  lastAttemptAt?: string;
  lastSuccessAt?: string;
  lastError?: string;
  configured: boolean;
  missingEnvVars: string[];
  rateLimitRemaining?: number;
  rateLimitUsagePct?: number;
  cacheTtlMinutes: number;
  syncInProgress: boolean;
  autoSyncIntervalHours: number;
  redirectUri: string;
  requiredScope: string;
  encryptionKeyPersistent: boolean;
}

export interface InstagramBootstrapPayload {
  accounts: InstagramAccount[];
  media: InstagramMediaItem[];
  lastSyncAt?: string;
  configured: boolean;
}

export interface ProviderReadiness {
  iyzico: boolean;
  stripe: boolean;
  paytr: boolean;
  smtp: boolean;
  adminPasscodeEnv: boolean;
  instagram?: boolean;
}

export interface BootstrapPayload {
  categories: Category[];
  products: Product[];
  collections: CoutureCollection[];
  homeSections: HomeSection[];
  shippingZones: ShippingZone[];
  blogPosts: BlogPost[];
  legalDocuments: LegalDocument[];
  settings: SiteSettings;
  providers: ProviderReadiness;
  instagram?: InstagramBootstrapPayload;
}

export interface PublicPaymentLinkView {
  token: string;
  referenceCode: string;
  customerName: string;
  country: string;
  amount: number;
  currency: Currency;
  type: PaymentLinkType;
  description: string;
  dueDate: string;
  status: PaymentLinkStatus;
  paidAt?: string;
  paidMethod?: string;
  paidReference?: string;
  brandName: string;
  legalCompanyName: string;
  bankAccounts: SiteSettings['bankAccounts'];
  whatsappNumber: string;
  cardGatewayReady: boolean;
}
