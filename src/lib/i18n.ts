import type { Currency, Language, LocalizedText } from '../shared/types.ts';

export function tLoc(text: LocalizedText | undefined, lang: Language): string {
  if (!text) return '';
  return text[lang] || text.tr || text.en || '';
}

export function formatMoney(
  amountTRY: number,
  currency: Currency,
  rates: Record<Currency, number>,
  lang: Language = 'tr'
): string {
  const converted = amountTRY * (rates[currency] || 1);
  return formatExactMoney(converted, currency, lang);
}

export function formatExactMoney(amount: number, currency: Currency, lang: Language = 'tr'): string {
  const locale = lang === 'tr' ? 'tr-TR' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: currency === 'TRY' ? 0 : 0,
    maximumFractionDigits: currency === 'TRY' ? 0 : 2,
  }).format(amount);
}

export const PAYMENT_LINK_TYPE_LABELS: Record<string, LocalizedText> = {
  deposit: { tr: 'Kapora Ödemesi', en: 'Deposit Payment' },
  installment: { tr: 'Ara Ödeme', en: 'Progress Payment' },
  balance: { tr: 'Kalan Bakiye', en: 'Final Balance' },
  bespoke_full: { tr: 'Özel Tasarım Tam Ödeme', en: 'Bespoke Full Payment' },
};

export const ORDER_STATUS_LABELS: Record<string, LocalizedText> = {
  pending_payment: { tr: 'Ödeme Bekleniyor', en: 'Pending Payment' },
  awaiting_transfer: { tr: 'Havale Onayı Bekliyor', en: 'Awaiting Bank Transfer' },
  confirmed: { tr: 'Onaylandı', en: 'Confirmed' },
  preparing: { tr: 'Hazırlanıyor', en: 'Preparing' },
  shipped: { tr: 'Kargoya Verildi', en: 'Shipped' },
  delivered: { tr: 'Teslim Edildi', en: 'Delivered' },
  return_requested: { tr: 'İade/Değişim Talebi', en: 'Return Requested' },
  refunded: { tr: 'İade Edildi', en: 'Refunded' },
  cancelled: { tr: 'İptal Edildi', en: 'Cancelled' },
};

export const PAYMENT_METHOD_LABELS: Record<string, LocalizedText> = {
  bank_transfer: { tr: 'Havale / EFT', en: 'Bank Transfer / Wire' },
  cash_on_delivery: { tr: 'Kapıda Nakit Ödeme', en: 'Cash on Delivery' },
  card_on_delivery: { tr: 'Kapıda Kredi Kartı', en: 'Card on Delivery' },
  card_virtual_pos: { tr: 'Kredi / Banka Kartı (3D Secure)', en: 'Credit / Debit Card (3D Secure)' },
};

export const APPOINTMENT_SERVICE_LABELS: Record<string, LocalizedText> = {
  bridal: { tr: 'Gelinlik Tasarım & Prova', en: 'Bridal Design & Fitting' },
  evening: { tr: 'Abiye & Özel Davet', en: 'Evening Wear & Gala' },
  after_party: { tr: 'After Party Tasarımı', en: 'After Party Look' },
  engagement: { tr: 'Nişanlık & Kınalık', en: 'Engagement & Henna Gown' },
  bespoke: { tr: 'Kişiye Özel Dikim', en: 'Bespoke Tailoring' },
};

export const UI_COPY = {
  tr: {
    nav: {
      collections: 'Koleksiyonlar',
      couture: 'Haute Couture',
      rtw: 'Hazır Giyim',
      appointment: 'Randevu',
      story: 'Hikâyemiz',
      home: 'Ana Sayfa',
      shop: 'Mağaza',
      bag: 'Sepet',
      menu: 'Menü',
      search: 'Ara',
      wishlist: 'Favoriler',
      account: 'Hesabım',
      admin: 'Yönetim',
    },
    home: {
      discover: 'Koleksiyonu Keşfet',
      bookAtelier: 'Atölye Randevusu',
      featured: 'Öne Çıkan Tasarımlar',
      newArrivals: 'Yeni Gelenler',
      viewAll: 'Tümünü Gör',
      shopCategory: 'İncele',
      journalTitle: 'Moda Günlüğü',
      newsletterTitle: 'Özel Koleksiyon Bülteni',
      newsletterDesc: 'Yeni Haute Couture serileri, özel davetler ve sezon seçkilerinden ilk siz haberdar olun.',
      newsletterPlaceholder: 'E-posta adresiniz',
      newsletterBtn: 'Abone Ol',
      newsletterSuccess: 'Bülten aboneliğiniz başarıyla alındı.',
      whatsappHelp: 'WhatsApp Destek',
      bridalEyebrow: 'Bridal Atelier · İstanbul',
      bridalBtn: 'Gelinlik Randevusu Al',
    },
    catalog: {
      title: 'Koleksiyon',
      all: 'Tümü',
      filters: 'Filtrele',
      clearFilters: 'Filtreleri Temizle',
      sortBy: 'Sırala',
      sortFeatured: 'Öne Çıkanlar',
      sortNew: 'Yeni Gelenler',
      sortPriceAsc: 'Fiyat: Artan',
      sortPriceDesc: 'Fiyat: Azalan',
      priceRange: 'Fiyat Aralığı (TL)',
      size: 'Beden',
      color: 'Renk',
      onlyNew: 'Yalnızca Yeni Sezon',
      onlySale: 'Kampanyalı Ürünler',
      results: 'ürün listeleniyor',
      empty: 'Seçili filtrelere uygun ürün bulunamadı.',
      quickView: 'Hızlı İncele',
      compare: 'Karşılaştır',
      compareClear: 'Temizle',
    },
    pdp: {
      addToBag: 'Sepete Ekle',
      added: 'Sepete Eklendi',
      outOfStock: 'Tükendi',
      inStock: 'Stokta mevcut',
      leftInStock: 'adet kaldı',
      madeToMeasure: 'Kişiye özel üretim',
      sizeGuide: 'Ölçü & Beden Tablosu',
      askWhatsapp: 'WhatsApp’tan Ürün Bilgisi Al',
      fabric: 'Kumaş & Materyal',
      care: 'Bakım Bilgisi',
      delivery: 'Kargo & Teslimat',
      returns: 'İade & Değişim',
      similar: 'Benzer Tasarımlar',
      completeLook: 'Birlikte Tamamlayın',
      wholesaleNote: 'Toptan alım ve butik iş birlikleri için özel fiyatlandırma mevcuttur.',
    },
    bag: {
      title: 'Alışveriş Sepeti',
      empty: 'Sepetinizde henüz ürün bulunmuyor.',
      continueShopping: 'Alışverişe Başla',
      subtotal: 'Ara Toplam',
      checkout: 'Siparişi Tamamla',
      freeShipTR: 'Türkiye içi sigortalı teslimat ücretsizdir.',
      remove: 'Kaldır',
    },
    footer: {
      collections: 'Koleksiyonlar',
      clientCare: 'Müşteri Hizmetleri',
      legal: 'Yasal & Kurumsal',
      trackOrder: 'Sipariş Takibi',
      contact: 'İletişim & WhatsApp',
      corporateNote: 'Resmî şirket unvanı',
      rights: 'Tüm hakları saklıdır.',
    },
  },
  en: {
    nav: {
      collections: 'Collections',
      couture: 'Haute Couture',
      rtw: 'Ready-to-Wear',
      appointment: 'Appointments',
      story: 'Our Story',
      home: 'Home',
      shop: 'Shop',
      bag: 'Bag',
      menu: 'Menu',
      search: 'Search',
      wishlist: 'Wishlist',
      account: 'Account',
      admin: 'Admin',
    },
    home: {
      discover: 'Explore Collection',
      bookAtelier: 'Book Atelier Visit',
      featured: 'Featured Designs',
      newArrivals: 'New Arrivals',
      viewAll: 'View All',
      shopCategory: 'Discover',
      journalTitle: 'The Journal',
      newsletterTitle: 'Private Salon Dispatch',
      newsletterDesc: 'Be the first to discover upcoming Haute Couture collections, private fittings, and seasonal releases.',
      newsletterPlaceholder: 'Your email address',
      newsletterBtn: 'Subscribe',
      newsletterSuccess: 'Thank you for subscribing.',
      whatsappHelp: 'WhatsApp Concierge',
      bridalEyebrow: 'Bridal Atelier · Istanbul',
      bridalBtn: 'Book Bridal Fitting',
    },
    catalog: {
      title: 'Collection',
      all: 'All',
      filters: 'Filter',
      clearFilters: 'Clear Filters',
      sortBy: 'Sort by',
      sortFeatured: 'Featured',
      sortNew: 'New Arrivals',
      sortPriceAsc: 'Price: Low to High',
      sortPriceDesc: 'Price: High to Low',
      priceRange: 'Price Range (TRY)',
      size: 'Size',
      color: 'Color',
      onlyNew: 'New Season Only',
      onlySale: 'On Sale',
      results: 'pieces',
      empty: 'No designs match your selected filters.',
      quickView: 'Quick View',
      compare: 'Compare',
      compareClear: 'Clear',
    },
    pdp: {
      addToBag: 'Add to Bag',
      added: 'Added to Bag',
      outOfStock: 'Sold Out',
      inStock: 'In stock',
      leftInStock: 'remaining',
      madeToMeasure: 'Made to measure',
      sizeGuide: 'Size & Measurement Guide',
      askWhatsapp: 'Inquire on WhatsApp',
      fabric: 'Fabric & Composition',
      care: 'Garment Care',
      delivery: 'Shipping & Delivery',
      returns: 'Returns & Exchanges',
      similar: 'Similar Designs',
      completeLook: 'Complete the Look',
      wholesaleNote: 'Wholesale pricing is available for approved boutiques and retail partners.',
    },
    bag: {
      title: 'Shopping Bag',
      empty: 'Your shopping bag is currently empty.',
      continueShopping: 'Explore Collection',
      subtotal: 'Subtotal',
      checkout: 'Proceed to Checkout',
      freeShipTR: 'Complimentary insured shipping across Türkiye.',
      remove: 'Remove',
    },
    footer: {
      collections: 'Collections',
      clientCare: 'Client Care',
      legal: 'Legal & Corporate',
      trackOrder: 'Track Order',
      contact: 'Contact & WhatsApp',
      corporateNote: 'Legal entity',
      rights: 'All rights reserved.',
    },
  },
};
