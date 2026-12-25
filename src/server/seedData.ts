import type {
  BlogPost,
  Category,
  Coupon,
  CoutureCollection,
  HeroSlide,
  HomeSection,
  LegalDocument,
  Order,
  PaymentLink,
  Product,
  ShippingZone,
  SiteSettings,
} from '../shared/types.ts';
import { loadShopierProducts } from './shopierCatalog.ts';

// Verified local editorial image assets generated for HALİME KESKİN
export const IMG_HERO = '/src/assets/images/hero_couture_campaign_1798200889932.jpg';
export const IMG_BRIDAL = '/src/assets/images/bridal_atelier_portrait_1798200892193.jpg';
export const IMG_EVENING = '/src/assets/images/evening_afterparty_gown_1798200890437.jpg';
export const IMG_MODEST = '/src/assets/images/modest_ready_to_wear_1798200893515.jpg';
export const IMG_OUTERWEAR = '/src/assets/images/luxury_outerwear_coat_1798200892152.jpg';
export const IMG_ACCESSORIES = '/src/assets/images/luxury_handbag_accessories_1798200892141.jpg';

// Unique haute couture campaign images (distinct models & dresses, zero collage)
export const IMG_CINEMATIC_BRIDAL_HERO = '/src/assets/images/cinematic_bridal_hero_1798210168429.jpg';
export const IMG_ENGAGEMENT_BLUSH = '/src/assets/images/engagement_blush_gown_1798210168296.jpg';
export const IMG_COUTURE_LACE_BRIDAL = '/src/assets/images/couture_lace_bridal_1798210169433.jpg';
export const IMG_ATELIER_CRAFT = '/src/assets/images/atelier_handcraft_embroidery_1798210170200.jpg';
export const IMG_EVENING_EMERALD = '/src/assets/images/evening_emerald_gown_1798210171988.jpg';
export const IMG_BESPOKE_BURGUNDY = '/src/assets/images/bespoke_burgundy_couture_1798210170390.jpg';

// Modern general women's fashion e-commerce campaign banners (non-bridal)
export const IMG_RTW_BANNER = '/src/assets/images/rtw_sets_banner_1798214356183.jpg';
export const IMG_OUTERWEAR_BANNER = '/src/assets/images/outerwear_trench_banner_1798214355390.jpg';
export const IMG_BAGS_BANNER = '/src/assets/images/bags_style_banner_1798214357660.jpg';
export const IMG_EVENING_BANNER = '/src/assets/images/evening_chic_banner_1798214357070.jpg';

const now = new Date().toISOString();

export const seedCategories: Category[] = [
  // Main 1: Haute Couture & Özel Tasarım
  {
    id: 'cat-couture',
    parentId: null,
    slug: 'haute-couture',
    name: { tr: 'Haute Couture & Özel Tasarım', en: 'Haute Couture & Bespoke' },
    description: {
      tr: 'El işçiliği, ipek kumaşlar ve kişiye özel dikimle hazırlanan zamansız tasarımlar.',
      en: 'Timeless silhouettes crafted by hand with pure silks and bespoke atelier tailoring.',
    },
    image: IMG_BRIDAL,
    order: 1,
    active: true,
    isCoutureGroup: true,
  },
  { id: 'sub-gelinlik', parentId: 'cat-couture', slug: 'gelinlik', name: { tr: 'Gelinlik', en: 'Bridal Gowns' }, description: { tr: 'Atölyede kişiye özel hazırlanan gelinlik koleksiyonu.', en: 'Made-to-measure bridal couture gowns.' }, image: IMG_BRIDAL, order: 1, active: true, isCoutureGroup: true },
  { id: 'sub-abiye', parentId: 'cat-couture', slug: 'abiye', name: { tr: 'Abiye', en: 'Evening Wear' }, description: { tr: 'Görkemli davetler için heykelsi abiye elbiseler.', en: 'Sculpted evening gowns for formal occasions.' }, image: IMG_EVENING, order: 2, active: true, isCoutureGroup: true },
  { id: 'sub-after-party', parentId: 'cat-couture', slug: 'after-party', name: { tr: 'After Party', en: 'After Party' }, description: { tr: 'Kutlamanın devamı için zarif ve dinamik tasarımlar.', en: 'Refined, radiant looks crafted for the celebration after.' }, image: IMG_EVENING, order: 3, active: true, isCoutureGroup: true },
  { id: 'sub-nisanlik', parentId: 'cat-couture', slug: 'nisanlik', name: { tr: 'Nişanlık', en: 'Engagement' }, description: { tr: 'Söz ve nişan törenlerine özel sofistike kesimler.', en: 'Sophisticated dresses for engagement ceremonies.' }, image: IMG_HERO, order: 4, active: true, isCoutureGroup: true },
  { id: 'sub-kinalik', parentId: 'cat-couture', slug: 'kinalik', name: { tr: 'Kınalık', en: 'Henna Gowns' }, description: { tr: 'Modern yorumlu geleneksel zarafet.', en: 'Modern interpretations of ceremonial elegance.' }, image: IMG_EVENING, order: 5, active: true, isCoutureGroup: true },
  { id: 'sub-ozel-davet', parentId: 'cat-couture', slug: 'ozel-davet', name: { tr: 'Özel Davet & Gece', en: 'Gala & Evening' }, description: { tr: 'Kırmızı halı ve gala geceleri için özel parçalar.', en: 'Exclusive pieces for galas and red-carpet nights.' }, image: IMG_HERO, order: 6, active: true, isCoutureGroup: true },
  { id: 'sub-kisiye-ozel', parentId: 'cat-couture', slug: 'kisiye-ozel', name: { tr: 'Kişiye Özel Dikim', en: 'Bespoke Tailoring' }, description: { tr: 'Birebir prova ile hayalinizdeki tasarım.', en: 'One-on-one fittings to craft your vision.' }, image: IMG_BRIDAL, order: 7, active: true, isCoutureGroup: true },

  // Main 2: Hazır Giyim & Tekstil
  {
    id: 'cat-rtw',
    parentId: null,
    slug: 'hazir-giyim',
    name: { tr: 'Hazır Giyim & Tekstil', en: 'Ready-to-Wear' },
    description: {
      tr: 'Modern şehir yaşamı için doğal ipek, pamuk ve yün dokularla tasarlanan koleksiyon.',
      en: 'Everyday elegance tailored in pure silk, cotton, and fine wool.',
    },
    image: IMG_MODEST,
    order: 2,
    active: true,
  },
  { id: 'sub-tesettur', parentId: 'cat-rtw', slug: 'tesettur-giyim', name: { tr: 'Tesettür Giyim', en: 'Modest Wear' }, description: { tr: 'Akışkan formlu, modern ve zarif tesettür seçkisi.', en: 'Fluid, contemporary modest silhouettes.' }, image: IMG_MODEST, order: 1, active: true },
  { id: 'sub-gunluk', parentId: 'cat-rtw', slug: 'gunluk-giyim', name: { tr: 'Günlük Giyim', en: 'Daily Essentials' }, description: { tr: 'Zahmetsiz şıklık sunan temel parçalar.', en: 'Effortless daily luxury essentials.' }, image: IMG_MODEST, order: 2, active: true },
  { id: 'sub-takimlar', parentId: 'cat-rtw', slug: 'takimlar', name: { tr: 'Takımlar', en: 'Tailored Sets' }, description: { tr: 'İki parçalı kusursuz uyum.', en: 'Coordinated two-piece tailored ensembles.' }, image: IMG_MODEST, order: 3, active: true },
  { id: 'sub-uclu-takim', parentId: 'cat-rtw', slug: 'uclu-takimlar', name: { tr: 'Üçlü Takımlar', en: 'Three-Piece Sets' }, description: { tr: 'Özel işleme ve aksesuar detaylı üçlü takımlar.', en: 'Coordinated three-piece ensembles with refined details.' }, image: IMG_MODEST, order: 4, active: true },
  { id: 'sub-etekli-takim', parentId: 'cat-rtw', slug: 'ikili-etekli-takimlar', name: { tr: 'İkili Etekli Takımlar', en: 'Two-Piece Skirt Sets' }, description: { tr: 'Etek ve üstten oluşan zarif ikili takımlar.', en: 'Coordinated skirt and top two-piece sets.' }, image: IMG_MODEST, order: 5, active: true },
  { id: 'sub-elbiseler', parentId: 'cat-rtw', slug: 'elbiseler', name: { tr: 'Elbiseler', en: 'Dresses' }, description: { tr: 'Gündüzden geceye uzanan zarafet.', en: 'Day-to-evening fluid dresses.' }, image: IMG_HERO, order: 6, active: true },
  { id: 'sub-tunikler', parentId: 'cat-rtw', slug: 'tunikler', name: { tr: 'Tunikler', en: 'Tunics' }, description: { tr: 'İpek ve viskon dökümlü tunik modelleri.', en: 'Draped silk and viscose tunics.' }, image: IMG_MODEST, order: 7, active: true },
  { id: 'sub-gomlek-bluz', parentId: 'cat-rtw', slug: 'gomlek-bluz', name: { tr: 'Gömlek & Bluzlar', en: 'Shirts & Blouses' }, description: { tr: 'Minimalist kesimli gömlek ve bluzlar.', en: 'Minimalist tailored shirts and blouses.' }, image: IMG_MODEST, order: 8, active: true },
  { id: 'sub-pantolonlar', parentId: 'cat-rtw', slug: 'pantolonlar', name: { tr: 'Pantolonlar', en: 'Trousers' }, description: { tr: 'Geniş paça ve yüksek bel kumaş pantolonlar.', en: 'Wide-leg and high-waisted tailored trousers.' }, image: IMG_MODEST, order: 9, active: true },
  { id: 'sub-etekler', parentId: 'cat-rtw', slug: 'etekler', name: { tr: 'Etekler', en: 'Skirts' }, description: { tr: 'Pliseli ve saten etekler.', en: 'Pleated and silk satin skirts.' }, image: IMG_OUTERWEAR, order: 10, active: true },
  { id: 'sub-triko', parentId: 'cat-rtw', slug: 'triko', name: { tr: 'Triko', en: 'Knitwear' }, description: { tr: 'Merinos ve kaşmir karışımlı trikolar.', en: 'Merino and cashmere-blend knitwear.' }, image: IMG_OUTERWEAR, order: 11, active: true },
  { id: 'sub-ferace-kimono', parentId: 'cat-rtw', slug: 'ferace-kimono', name: { tr: 'Ferace & Kimono', en: 'Abaya & Kimono' }, description: { tr: 'Dökümlü, sofistike ferace ve kimono tasarımları.', en: 'Flowing tailored abayas and kimonos.' }, image: IMG_MODEST, order: 12, active: true },

  // Main 3: Dış Giyim
  {
    id: 'cat-outerwear',
    parentId: null,
    slug: 'dis-giyim',
    name: { tr: 'Dış Giyim', en: 'Outerwear' },
    description: {
      tr: 'Kaşmir kabanlar, mimari trençkotlar ve kusursuz kalıplı ceketler.',
      en: 'Double-faced cashmere coats, architectural trenches, and tailored blazers.',
    },
    image: IMG_OUTERWEAR,
    order: 3,
    active: true,
  },
  { id: 'sub-kaban', parentId: 'cat-outerwear', slug: 'kaban', name: { tr: 'Kaban', en: 'Coats' }, description: { tr: 'Kaşmir ve saf yün uzun kabanlar.', en: 'Long cashmere and pure wool coats.' }, image: IMG_OUTERWEAR, order: 1, active: true },
  { id: 'sub-trenckot', parentId: 'cat-outerwear', slug: 'trenckot', name: { tr: 'Trençkot', en: 'Trench Coats' }, description: { tr: 'Mevsim geçişlerinin ikonik parçası.', en: 'Iconic transitional trench silhouettes.' }, image: IMG_OUTERWEAR, order: 2, active: true },
  { id: 'sub-ceket', parentId: 'cat-outerwear', slug: 'ceket', name: { tr: 'Ceket', en: 'Blazers' }, description: { tr: 'Kruvaze ve heykelsi blazer ceketler.', en: 'Double-breasted and sculpted blazers.' }, image: IMG_OUTERWEAR, order: 3, active: true },
  { id: 'sub-mont', parentId: 'cat-outerwear', slug: 'mont', name: { tr: 'Mont', en: 'Jackets' }, description: { tr: 'Soğuk günler için sıcak ve zarif kesimler.', en: 'Refined warm winter jackets.' }, image: IMG_OUTERWEAR, order: 4, active: true },
  { id: 'sub-kurk', parentId: 'cat-outerwear', slug: 'kurk', name: { tr: 'Kürk', en: 'Faux Fur & Shearling' }, description: { tr: 'Yüksek doku kaliteli lüks kürk detaylar.', en: 'Luxe textured evening outerwear.' }, image: IMG_OUTERWEAR, order: 5, active: true },
  { id: 'sub-pardosu', parentId: 'cat-outerwear', slug: 'pardosu', name: { tr: 'Pardösü', en: 'Overcoats' }, description: { tr: 'İnce dokulu modern pardösü serisi.', en: 'Lightweight tailored overcoats.' }, image: IMG_OUTERWEAR, order: 6, active: true },
  { id: 'sub-yelek-hirka', parentId: 'cat-outerwear', slug: 'yelek-hirka', name: { tr: 'Yelek & Hırka', en: 'Vests & Cardigans' }, description: { tr: 'Katmanlı stil için zamansız tamamlayıcılar.', en: 'Timeless layering pieces.' }, image: IMG_OUTERWEAR, order: 7, active: true },

  // Main 4: Çanta & Aksesuar
  {
    id: 'cat-accessories',
    parentId: null,
    slug: 'canta-aksesuar',
    name: { tr: 'Çanta & Aksesuar', en: 'Bags & Accessories' },
    description: {
      tr: 'Dana derisi çantalar, ipek eşarplar ve heykelsi pirinç takılar.',
      en: 'Structured calfskin bags, pure silk scarves, and sculptural brass jewelry.',
    },
    image: IMG_ACCESSORIES,
    order: 4,
    active: true,
  },
  { id: 'sub-canta', parentId: 'cat-accessories', slug: 'canta', name: { tr: 'Çanta', en: 'Handbags' }, description: { tr: 'Mimari formlu el ve omuz çantaları.', en: 'Architectural top-handle and shoulder bags.' }, image: IMG_ACCESSORIES, order: 1, active: true },
  { id: 'sub-sal-esarp', parentId: 'cat-accessories', slug: 'sal-esarp', name: { tr: 'Şal & Eşarp', en: 'Scarves & Shawls' }, description: { tr: '%100 ipek twil eşarp ve şal koleksiyonu.', en: '100% silk twill scarves and shawls.' }, image: IMG_ACCESSORIES, order: 2, active: true },
  { id: 'sub-taki', parentId: 'cat-accessories', slug: 'taki-aksesuar', name: { tr: 'Takı & Aksesuar', en: 'Jewelry' }, description: { tr: 'Altın kaplama ve mat pirinç tasarımlar.', en: 'Brushed brass and gold-plated pieces.' }, image: IMG_ACCESSORIES, order: 3, active: true },
  { id: 'sub-gelin-aks', parentId: 'cat-accessories', slug: 'gelin-aksesuarlari', name: { tr: 'Gelin Aksesuarları', en: 'Bridal Accessories' }, description: { tr: 'Duvak, saç aksesuarı ve inci detaylar.', en: 'Veils, headpieces, and pearl accents.' }, image: IMG_BRIDAL, order: 4, active: true },
  { id: 'sub-ayakkabi', parentId: 'cat-accessories', slug: 'ayakkabi', name: { tr: 'Ayakkabı', en: 'Footwear' }, description: { tr: 'Zarif topuklu ve deri babet seçkisi.', en: 'Refined heels and leather flats.' }, image: IMG_OUTERWEAR, order: 5, active: true },
  { id: 'sub-kemer', parentId: 'cat-accessories', slug: 'kemer', name: { tr: 'Kemer', en: 'Belts' }, description: { tr: 'Minimal tokalı hakiki deri kemerler.', en: 'Minimal-buckle full-grain leather belts.' }, image: IMG_ACCESSORIES, order: 6, active: true },
];

const coutureAtelierProducts: Product[] = [
  {
    id: 'prod-1',
    sku: 'HK-CT-001',
    slug: 'solene-ipek-drape-couture-elbise',
    title: { tr: 'Solene İpek Drape Elbise', en: 'Solene Draped Silk Gown' },
    subtitle: { tr: 'Haute Couture 2026', en: 'Haute Couture 2026' },
    description: {
      tr: 'Tek omuzlu mimari drapeleri ve saf düşes saten dokusuyla İstanbul atölyemizde 38 saatlik el işçiliğiyle hazırlanan imza tasarım. Vücuda oturan korsaj yapısı kusursuz siluet sağlar.',
      en: 'Hand-draped over 38 hours in our Istanbul atelier from pure duchesse silk satin. Architectural one-shoulder pleating meets an internally boned couture bodice.',
    },
    fabricInfo: {
      tr: '%100 Saf İpek Düşes Saten · İpek Habotai Astar · Gizli Fermuar',
      en: '100% Pure Silk Duchesse Satin · Silk Habotai Lining · Concealed Zip',
    },
    careInfo: {
      tr: 'Yalnızca uzman kuru temizleme önerilir. Buharlı dikey ütüleme yapınız.',
      en: 'Specialist dry clean only. Gentle vertical steaming recommended.',
    },
    categoryId: 'cat-couture',
    subcategoryId: 'sub-abiye',
    priceTRY: 68500,
    compareAtPriceTRY: 76000,
    colors: [
      { name: { tr: 'Fildişi', en: 'Ivory' }, hex: '#F3EEE4' },
      { name: { tr: 'Şampanya', en: 'Champagne' }, hex: '#D4BFA0' },
    ],
    sizes: ['34', '36', '38', '40', '42', 'Özel Ölçü'],
    variants: [
      { id: 'v-1-34', size: '34', colorHex: '#F3EEE4', stock: 2, sku: 'HK-CT-001-IV-34' },
      { id: 'v-1-36', size: '36', colorHex: '#F3EEE4', stock: 3, sku: 'HK-CT-001-IV-36' },
      { id: 'v-1-38', size: '38', colorHex: '#F3EEE4', stock: 4, sku: 'HK-CT-001-IV-38' },
      { id: 'v-1-40', size: '40', colorHex: '#D4BFA0', stock: 2, sku: 'HK-CT-001-CH-40' },
      { id: 'v-1-42', size: '42', colorHex: '#D4BFA0', stock: 1, sku: 'HK-CT-001-CH-42' },
      { id: 'v-1-mtm', size: 'Özel Ölçü', colorHex: '#F3EEE4', stock: 10, sku: 'HK-CT-001-MTM' },
    ],
    images: [IMG_HERO, IMG_EVENING],
    isCouture: true,
    isFeatured: true,
    isNew: true,
    isOnSale: true,
    tags: ['Haute Couture', 'İpek', 'Gala', 'Özel Tasarım'],
    deliveryDays: { tr: 'Hazır beden 3–5 iş günü · Özel dikim 3–4 hafta', en: 'Ready sizes 3–5 business days · Bespoke 3–4 weeks' },
    relatedIds: ['prod-2', 'prod-3'],
    crossSellIds: ['sp-52347566', 'sp-52354092'],
    active: true,
    createdAt: now,
  },
  {
    id: 'prod-2',
    sku: 'HK-BR-002',
    slug: 'celeste-fransiz-dantel-gelinlik',
    title: { tr: 'Céleste Fransız Dantel Gelinlik', en: 'Céleste French Lace Bridal Gown' },
    subtitle: { tr: 'Gelinlik Atölyesi', en: 'Bridal Atelier' },
    description: {
      tr: 'İnce Calais dantel işlemeli uzun kollar ve yumuşak ipek krep eteğin zarif buluşması. Tüm duvak detayları el işçiliğiyle tamamlanarak gelinin ölçülerine özel prova edilir.',
      en: 'Delicate Calais lace long sleeves paired with a fluid ivory silk crepe skirt. Completed with optional cathedral veil and personalized atelier fittings.',
    },
    fabricInfo: {
      tr: '%100 İpek Krep · Fransız Calais Dantel · İpek Tül Duvak Opsiyonu',
      en: '100% Silk Crepe · French Calais Lace · Optional Silk Tulle Veil',
    },
    careInfo: {
      tr: 'Koruyucu pamuklu elbise kılıfında saklayınız. Özel kuru temizleme.',
      en: 'Store in breathable cotton garment bag. Specialist dry clean.',
    },
    categoryId: 'cat-couture',
    subcategoryId: 'sub-gelinlik',
    priceTRY: 112000,
    colors: [{ name: { tr: 'Saf Fildişi', en: 'Pure Ivory' }, hex: '#F7F4EC' }],
    sizes: ['34', '36', '38', '40', 'Özel Ölçü'],
    variants: [
      { id: 'v-2-36', size: '36', colorHex: '#F7F4EC', stock: 1, sku: 'HK-BR-002-36' },
      { id: 'v-2-38', size: '38', colorHex: '#F7F4EC', stock: 2, sku: 'HK-BR-002-38' },
      { id: 'v-2-mtm', size: 'Özel Ölçü', colorHex: '#F7F4EC', stock: 12, sku: 'HK-BR-002-MTM' },
    ],
    images: [IMG_BRIDAL, IMG_HERO],
    isCouture: true,
    isFeatured: true,
    isNew: true,
    isOnSale: false,
    tags: ['Gelinlik', 'Fransız Dantel', 'Kişiye Özel'],
    deliveryDays: { tr: 'Kişiye özel dikim ve prova 6–8 hafta', en: 'Made-to-measure with fittings: 6–8 weeks' },
    relatedIds: ['prod-1', 'prod-3'],
    crossSellIds: ['sp-52354092', 'sp-52347566'],
    active: true,
    createdAt: now,
  },
  {
    id: 'prod-3',
    sku: 'HK-EV-003',
    slug: 'aurelia-bronz-saten-abiye',
    title: { tr: 'Aurelia Bronz Şarmöz Abiye', en: 'Aurelia Bronze Charmeuse Gown' },
    subtitle: { tr: 'Abiye & After Party', en: 'Evening & After Party' },
    description: {
      tr: 'Sıcak bronz-şampanya yansımalı ağır gramajlı ipek şarmözden kesilen halter yaka gece elbisesi. Ayrılabilir etek drape paneliyle akşam yemeğinden After Party’e kolayca geçiş sağlar.',
      en: 'Heavyweight champagne-bronze silk charmeuse halter gown featuring a sculpted waist and fluid overskirt panels designed to move gracefully through the night.',
    },
    fabricInfo: {
      tr: '%100 Ağır Gramajlı İpek Şarmöz · Vücut Destekli Korsaj',
      en: '100% Heavyweight Silk Charmeuse · Sculpted Internal Bodice',
    },
    careInfo: {
      tr: 'Hassas kuru temizleme. Askıda doğrudan güneş ışığından uzak saklayınız.',
      en: 'Delicate dry clean. Keep hung away from direct sunlight.',
    },
    categoryId: 'cat-couture',
    subcategoryId: 'sub-after-party',
    priceTRY: 44500,
    compareAtPriceTRY: 52000,
    colors: [
      { name: { tr: 'Şampanya Bronz', en: 'Champagne Bronze' }, hex: '#B48F68' },
      { name: { tr: 'Obsidyen Siyah', en: 'Obsidian Black' }, hex: '#181716' },
    ],
    sizes: ['34', '36', '38', '40', '42'],
    variants: [
      { id: 'v-3-34', size: '34', colorHex: '#B48F68', stock: 3, sku: 'HK-EV-003-BR-34' },
      { id: 'v-3-36', size: '36', colorHex: '#B48F68', stock: 5, sku: 'HK-EV-003-BR-36' },
      { id: 'v-3-38', size: '38', colorHex: '#B48F68', stock: 4, sku: 'HK-EV-003-BR-38' },
      { id: 'v-3-40', size: '40', colorHex: '#181716', stock: 2, sku: 'HK-EV-003-BK-40' },
      { id: 'v-3-42', size: '42', colorHex: '#181716', stock: 1, sku: 'HK-EV-003-BK-42' },
    ],
    images: [IMG_EVENING, IMG_HERO],
    isCouture: true,
    isFeatured: true,
    isNew: true,
    isOnSale: true,
    tags: ['Abiye', 'After Party', 'İpek Şarmöz'],
    deliveryDays: { tr: '1–3 iş günü içinde kargoda', en: 'Dispatches within 1–3 business days' },
    relatedIds: ['prod-1', 'prod-2'],
    crossSellIds: ['sp-52347566', 'sp-52353206'],
    active: true,
    createdAt: now,
  },
];

export const seedProducts: Product[] = [
  ...loadShopierProducts(),
  ...coutureAtelierProducts,
];

export const seedCollections: CoutureCollection[] = [
  {
    id: 'col-nisanlik',
    slug: 'nisanlik-koleksiyonu',
    season: 'Engagement 2026',
    title: { tr: 'Nişanlık Koleksiyonu', en: 'Engagement Collection' },
    subtitle: {
      tr: 'Pudra, lila ve şampanya tül dokularında el işlemesi zarafet',
      en: 'Hand-beaded couture elegance in blush, lilac, and champagne tulle',
    },
    story: {
      tr: 'Söz ve nişan törenlerinin romantik ışığından ilham alan Nişanlık Koleksiyonu; ipek tül katmanları, ince kristal işlemeler ve doğal çiçek aplikeleriyle her gelin adayına özgün bir siluet sunar.',
      en: 'Inspired by the quiet radiance of engagement celebrations, this collection layers silk tulle, delicate crystal beading, and floral embroidery tailored individually to each silhouette.',
    },
    craftNotes: {
      tr: 'Her nişanlık tasarımımızda pudra, lila, şampanya, lacivert ve bordo renk seçenekleriyle kişiye özel ölçü uyarlaması yapılır.',
      en: 'Bespoke sizing and custom color palettes across blush, lilac, champagne, navy, and burgundy are available upon consultation.',
    },
    heroImage: IMG_ENGAGEMENT_BLUSH,
    gallery: [IMG_ENGAGEMENT_BLUSH, IMG_HERO],
    featuredProductIds: ['prod-1', 'prod-3'],
    order: 1,
    active: true,
  },
  {
    id: 'col-gelinlik',
    slug: 'haute-couture-gelinlik',
    season: 'Bridal Couture 2026',
    title: { tr: 'Haute Couture Gelinlik Koleksiyonu', en: 'Haute Couture Bridal Collection' },
    subtitle: {
      tr: 'Fransız danteli, inci düğme detayları ve heykelsi ipek mikado siluetler',
      en: 'Calais French lace, pearl detailing, and architectural silk mikado gowns',
    },
    story: {
      tr: 'Gelinlik bizim için ömür boyu saklanacak bir sanat eseridir. İstanbul atölyemizde birebir eskiz görüşmesinden son teslim provasına kadar tüm dantel ve boncuk işlemeleri elde tamamlanır.',
      en: 'Each bridal gown is conceived as an heirloom piece. From initial sketch consultation to the final hemline fitting, every lace appliqué and pearl stitch is completed by hand in our atelier.',
    },
    craftNotes: {
      tr: 'Ortalama 3 birebir prova ve 60–110 saat el işçiliği ile tamamen vücut ölçülerinize özel hazırlanır.',
      en: 'Completed across three private fittings and 60 to 110 hours of dedicated atelier handcraft.',
    },
    heroImage: IMG_COUTURE_LACE_BRIDAL,
    gallery: [IMG_COUTURE_LACE_BRIDAL, IMG_CINEMATIC_BRIDAL_HERO, IMG_BRIDAL],
    featuredProductIds: ['prod-2'],
    order: 2,
    active: true,
  },
  {
    id: 'col-abiye',
    slug: 'abiye-koleksiyonu',
    season: 'Evening Couture 2026',
    title: { tr: 'Abiye Koleksiyonu', en: 'Evening Wear Collection' },
    subtitle: {
      tr: 'Zümrüt yeşili, lacivert ve bordo ipek satenlerde mimari gece şıklığı',
      en: 'Architectural evening gowns in deep emerald, midnight navy, and burgundy silk',
    },
    story: {
      tr: 'Davet, gala ve özel geceler için tasarlanan Abiye Koleksiyonu; ağır gramajlı ipek saten, kadife drapeler ve incelikli altın tonlu nakış detaylarıyla zamansız bir duruş oluşturur.',
      en: 'Crafted for formal galas and intimate evening celebrations, the collection pairs sculptural silk satin and velvet draping with restrained gold-toned beadwork.',
    },
    craftNotes: {
      tr: 'Yaka formu, kol detayı, etek boyu ve özel renk talepleri atölyemizde kişiselleştirilebilir.',
      en: 'Neckline geometry, sleeve proportions, hemline, and bespoke jewel-tone fabrics can be tailored to request.',
    },
    heroImage: IMG_EVENING_EMERALD,
    gallery: [IMG_EVENING_EMERALD, IMG_EVENING, IMG_BESPOKE_BURGUNDY],
    featuredProductIds: ['prod-1', 'prod-3'],
    order: 3,
    active: true,
  },
  {
    id: 'col-ozel-tasarim',
    slug: 'ozel-tasarim-ve-randevu',
    season: 'Private Atelier 2026',
    title: { tr: 'Özel Tasarım & Gala', en: 'Bespoke & Private Gala' },
    subtitle: {
      tr: 'Birebir tasarım danışmanlığı ve kişiye özel kalıp çalışması',
      en: 'One-on-one creative consultation and custom pattern drafting',
    },
    story: {
      tr: 'Hayalinizdeki tasarımı atölyemizde birlikte şekillendiriyoruz. Kumaş seçiminden ilk drapaj provasına kadar her aşama size özel olarak planlanır.',
      en: 'Bring your vision to life inside our quiet private salon. From silk swatch curation to final fitting, every decision is tailored around you.',
    },
    craftNotes: {
      tr: 'İstanbul atölyemizde yüz yüze veya yurt dışı müşterilerimiz için çevrimiçi ölçü danışmanlığı sunulur.',
      en: 'Available in person at our Istanbul atelier or through private virtual consultations worldwide.',
    },
    heroImage: IMG_BESPOKE_BURGUNDY,
    gallery: [IMG_BESPOKE_BURGUNDY, IMG_ATELIER_CRAFT],
    featuredProductIds: ['prod-1', 'prod-2', 'prod-3'],
    order: 4,
    active: true,
  },
];

export const seedHeroSlides: HeroSlide[] = [
  {
    id: 'slide-rtw-sets',
    eyebrow: { tr: 'Yeni Sezon · Kadın Giyim', en: 'New Season · Womenswear' },
    title: { tr: 'Günlük Şıklık ve Modern Takımlar', en: 'Everyday Chic & Tailored Sets' },
    subtitle: {
      tr: 'İkili ve üçlü takımlar, akışkan kumaşlar ve zamansız kesimlerle sezonun en sevilen kadın giyim parçaları şimdi satışta.',
      en: 'Discover two- and three-piece sets, fluid fabrics, and timeless silhouettes crafted for effortless daily style.',
    },
    ctaLabel: { tr: 'Alışverişe Başla', en: 'Shop Now' },
    ctaHref: 'catalog/hazir-giyim',
    secondaryCtaLabel: { tr: 'Yeni Gelenler', en: 'New Arrivals' },
    secondaryCtaHref: 'catalog:new',
    desktopImage: IMG_RTW_BANNER,
    mobileImage: IMG_MODEST,
    desktopVideoUrl: '',
    mobileVideoUrl: '',
    focalPoint: 'object-[70%_20%]',
    order: 1,
    active: true,
  },
  {
    id: 'slide-outerwear',
    eyebrow: { tr: 'Dış Giyim Koleksiyonu', en: 'Outerwear Collection' },
    title: { tr: 'Trençkot, Kaban ve Mevsimlik Parçalar', en: 'Trenches, Coats & Layering Essentials' },
    subtitle: {
      tr: 'Mevsim geçişlerinde ve şehir yaşamında zarif duruş sunan kuşaklı trençkotlar, kabanlar ve yelekler.',
      en: 'Belted trench coats, tailored wool coats, and refined layering vests for effortless city style.',
    },
    ctaLabel: { tr: 'Dış Giyimi Keşfet', en: 'Explore Outerwear' },
    ctaHref: 'catalog/dis-giyim',
    secondaryCtaLabel: { tr: 'Trençkotlar', en: 'Trench Coats' },
    secondaryCtaHref: 'catalog/trenckot',
    desktopImage: IMG_OUTERWEAR_BANNER,
    mobileImage: IMG_OUTERWEAR,
    desktopVideoUrl: '',
    mobileVideoUrl: '',
    focalPoint: 'object-[74%_18%]',
    order: 2,
    active: true,
  },
  {
    id: 'slide-bags',
    eyebrow: { tr: 'Çanta & Aksesuar', en: 'Bags & Accessories' },
    title: { tr: 'Kombinleri Tamamlayan İkonik Çantalar', en: 'Signature Bags to Complete Every Look' },
    subtitle: {
      tr: 'Günlük kullanımdan özel davetlere kadar her tarza uyum sağlayan minimalist formlu çanta koleksiyonu.',
      en: 'Minimalist structured handbags designed to transition seamlessly from daytime to evening.',
    },
    ctaLabel: { tr: 'Çantaları İncele', en: 'Shop Bags' },
    ctaHref: 'catalog/canta-aksesuar',
    secondaryCtaLabel: { tr: 'Tüm Ürünler', en: 'Shop All' },
    secondaryCtaHref: 'catalog',
    desktopImage: IMG_BAGS_BANNER,
    mobileImage: IMG_ACCESSORIES,
    desktopVideoUrl: '',
    mobileVideoUrl: '',
    focalPoint: 'object-[72%_20%]',
    order: 3,
    active: true,
  },
  {
    id: 'slide-evening-chic',
    eyebrow: { tr: 'Abiye & Davet Seçkisi', en: 'Evening & Occasion Edit' },
    title: { tr: 'Özel Akşamlar İçin Modern Zarafet', en: 'Modern Elegance for Special Evenings' },
    subtitle: {
      tr: 'Zümrüt, siyah ve şampanya tonlarında davet elbiseleri, ceket kombinleri ve şık gece stilleri.',
      en: 'Sculpted satin evening wear, tailored blazer styling, and elevated dinner-to-party silhouettes.',
    },
    ctaLabel: { tr: 'Davet Seçkisini Gör', en: 'Explore Evening' },
    ctaHref: 'catalog/haute-couture',
    secondaryCtaLabel: { tr: 'Öne Çıkanlar', en: 'Featured' },
    secondaryCtaHref: 'catalog:featured',
    desktopImage: IMG_EVENING_BANNER,
    mobileImage: IMG_EVENING_EMERALD,
    desktopVideoUrl: '',
    mobileVideoUrl: '',
    focalPoint: 'object-[74%_18%]',
    order: 4,
    active: true,
  },
];

export const seedHomeSections: HomeSection[] = [
  {
    id: 'sec-hero',
    type: 'hero',
    title: { tr: 'Günlük Şıklık ve Modern Takımlar', en: 'Everyday Chic & Tailored Sets' },
    subtitle: {
      tr: 'Yeni sezon kadın giyim, takımlar, dış giyim, çanta ve davet koleksiyonları.',
      en: 'Discover new season womenswear, sets, outerwear, handbags, and eveningwear.',
    },
    ctaLabel: { tr: 'Alışverişe Başla', en: 'Shop Now' },
    ctaHref: 'catalog/hazir-giyim',
    desktopImage: IMG_RTW_BANNER,
    mobileImage: IMG_MODEST,
    heroSlides: seedHeroSlides,
    autoplayIntervalMs: 7000,
    order: 1,
    active: true,
  },
  {
    id: 'sec-categories',
    type: 'categories_grid',
    title: { tr: 'Kategorileri Keşfet', en: 'Shop by Category' },
    subtitle: {
      tr: 'Günlük stilden dış giyime, çantadan özel davetlere tüm koleksiyonlarımız tek çatıda.',
      en: 'Explore every department from daily tailoring and outerwear to signature handbags.',
    },
    ctaLabel: { tr: 'Tümünü Gör', en: 'View All' },
    ctaHref: 'catalog',
    desktopImage: IMG_RTW_BANNER,
    mobileImage: IMG_MODEST,
    order: 2,
    active: true,
  },
  {
    id: 'sec-new-arrivals',
    type: 'new_arrivals',
    title: { tr: 'Yeni Gelenler', en: 'New Arrivals' },
    subtitle: {
      tr: 'Sezona yeni eklenen en güncel kadın giyim ve aksesuar tasarımları.',
      en: 'Fresh arrivals just added to our womenswear and accessories collections.',
    },
    ctaLabel: { tr: 'Tüm Yeni Ürünler', en: 'View All New' },
    ctaHref: 'catalog:new',
    desktopImage: IMG_MODEST,
    mobileImage: IMG_MODEST,
    order: 3,
    active: true,
  },
  {
    id: 'sec-campaigns',
    type: 'campaign_banner',
    title: { tr: 'Sezon Koleksiyonları', en: 'Seasonal Edits' },
    subtitle: {
      tr: 'Dış giyim ve çanta seçkimizle modern şehir kombinlerinizi tamamlayın.',
      en: 'Elevate your daily wardrobe with structured outerwear and signature bags.',
    },
    ctaLabel: { tr: 'Keşfet', en: 'Explore' },
    ctaHref: 'catalog/dis-giyim',
    desktopImage: IMG_OUTERWEAR_BANNER,
    mobileImage: IMG_BAGS_BANNER,
    order: 4,
    active: true,
  },
  {
    id: 'sec-featured',
    type: 'featured_products',
    title: { tr: 'Çok Satanlar & Öne Çıkanlar', en: 'Bestsellers & Featured' },
    subtitle: {
      tr: 'Müşterilerimizin en çok tercih ettiği zamansız takımlar, dış giyim ve çantalar.',
      en: 'Our most-loved tailored sets, outerwear, and everyday signature bags.',
    },
    ctaLabel: { tr: 'Tüm Koleksiyon', en: 'Shop All' },
    ctaHref: 'catalog',
    desktopImage: IMG_RTW_BANNER,
    mobileImage: IMG_MODEST,
    order: 5,
    active: true,
  },
  {
    id: 'sec-social-edit',
    type: 'social_gallery',
    title: { tr: 'İndirimli Ürünler & Sezon Fırsatları', en: 'Sale & Seasonal Picks' },
    subtitle: {
      tr: 'Seçili ürünlerde özel fiyat avantajları ve haftanın öne çıkan kombinleri.',
      en: 'Limited-time pricing across curated seasonal essentials.',
    },
    ctaLabel: { tr: 'İndirimleri Gör', en: 'Shop Sale' },
    ctaHref: 'catalog:sale',
    desktopImage: IMG_EVENING_BANNER,
    mobileImage: IMG_EVENING_EMERALD,
    order: 6,
    active: true,
  },
];

export const seedShippingZones: ShippingZone[] = [
  {
    id: 'zone-tr',
    code: 'TR',
    name: { tr: 'Türkiye', en: 'Türkiye' },
    countries: ['TR'],
    rateTRY: 0,
    freeThresholdTRY: 0,
    estimatedDays: { tr: '1–3 iş günü', en: '1–3 business days' },
    taxNote: { tr: 'KDV fiyata dahildir.', en: 'VAT included.' },
    customsNote: { tr: 'Gümrük işlemi bulunmaz.', en: 'Domestic delivery, no customs.' },
    active: true,
  },
  {
    id: 'zone-eu',
    code: 'EU',
    name: { tr: 'Avrupa Birliği', en: 'European Union' },
    countries: ['DE', 'FR', 'NL', 'IT', 'ES', 'BE', 'AT', 'SE'],
    rateTRY: 1250,
    freeThresholdTRY: 25000,
    estimatedDays: { tr: '3–5 iş günü (DHL Express)', en: '3–5 business days (DHL Express)' },
    taxNote: { tr: 'İhracat faturası ile gönderilir.', en: 'Export invoice included.' },
    customsNote: { tr: 'Yerel gümrük vergileri alıcı ülkeye göre uygulanabilir.', en: 'Local import duties may apply per destination.' },
    active: true,
  },
  {
    id: 'zone-uk',
    code: 'UK',
    name: { tr: 'Birleşik Krallık', en: 'United Kingdom' },
    countries: ['GB'],
    rateTRY: 1350,
    freeThresholdTRY: 28000,
    estimatedDays: { tr: '3–5 iş günü (DHL Express)', en: '3–5 business days (DHL Express)' },
    taxNote: { tr: 'İhracat faturası ile gönderilir.', en: 'Export invoice included.' },
    customsNote: { tr: 'İngiltere gümrük prosedürleri alıcıya aittir.', en: 'UK import duties may apply upon arrival.' },
    active: true,
  },
  {
    id: 'zone-us',
    code: 'US',
    name: { tr: 'Amerika Birleşik Devletleri & Kanada', en: 'United States & Canada' },
    countries: ['US', 'CA'],
    rateTRY: 1650,
    freeThresholdTRY: 35000,
    estimatedDays: { tr: '4–6 iş günü (Express)', en: '4–6 business days (Express)' },
    taxNote: { tr: 'İhracat faturası düzenlenir.', en: 'International export invoice provided.' },
    customsNote: { tr: 'De minimis üstü siparişlerde vergi uygulanabilir.', en: 'Duties may apply above local threshold.' },
    active: true,
  },
  {
    id: 'zone-mena',
    code: 'MENA',
    name: { tr: 'Körfez & Orta Doğu (BAE, Katar, Suudi Arabistan)', en: 'GCC & Middle East (UAE, Qatar, KSA)' },
    countries: ['AE', 'QA', 'SA', 'KW', 'BH'],
    rateTRY: 1450,
    freeThresholdTRY: 30000,
    estimatedDays: { tr: '3–5 iş günü (Express)', en: '3–5 business days (Express)' },
    taxNote: { tr: 'Özel korumalı couture kutusunda teslimat.', en: 'Delivered in protective couture garment box.' },
    customsNote: { tr: 'Yerel gümrük mevzuatı geçerlidir.', en: 'Local customs rules apply.' },
    active: true,
  },
];

export const seedCoupons: Coupon[] = [
  {
    id: 'cp-1',
    code: 'HK10',
    type: 'percent',
    value: 10,
    minSpendTRY: 5000,
    usageLimit: 500,
    usedCount: 24,
    expiresAt: '2027-12-31',
    active: true,
    description: { tr: 'Yeni sezon ürünlerde %10 hoş geldin indirimi', en: '10% welcome privilege on new season pieces' },
  },
  {
    id: 'cp-2',
    code: 'COUTURE2500',
    type: 'fixed_try',
    value: 2500,
    minSpendTRY: 30000,
    usageLimit: 100,
    usedCount: 6,
    expiresAt: '2027-06-30',
    active: true,
    description: { tr: '30.000 TL üzeri siparişlerde 2.500 TL indirim', en: '2,500 TRY off orders above 30,000 TRY' },
  },
];

export const seedBlogPosts: BlogPost[] = [
  {
    id: 'blog-1',
    slug: 'kisiye-ozel-gelinlik-provasi-rehberi',
    title: { tr: 'Kişiye Özel Gelinlik Provası Rehberi', en: 'A Guide to Bespoke Bridal Fittings' },
    excerpt: {
      tr: 'İlk eskiz toplantısından kumaş seçimine, üç aşamalı prova sürecinde bilmeniz gereken her şey.',
      en: 'From initial sketch consultation to silk selection, everything to expect across three atelier fittings.',
    },
    content: {
      tr: 'Kişiye özel gelinlik yolculuğu, hayalinizdeki silueti ve düğün mekânının ışığını birlikte değerlendirmemizle başlar. İlk buluşmamızda vücut oranlarınıza en uygun yaka, omuz ve etek formları belirlenir; ardından Fransız Calais dantel, saf ipek krep veya düşes saten alternatifleri incelenir. İkinci provada ana kalıp birebir üzerinize uyarlanır. Son provada ise etek boyu, duvak dengesi ve iç destek detayları tamamlanarak teslimata hazır hale getirilir.',
      en: 'Your bespoke bridal journey begins by exploring silhouette, movement, and venue lighting. During the first consultation we curate the ideal neckline and drape, comparing French Calais lace, pure silk crepe, and duchesse satin. At the second fitting the structured toile is sculpted precisely to your posture. The final fitting perfects hemline length, veil balance, and couture finishing.',
    },
    category: { tr: 'Bridal Atelier', en: 'Bridal Atelier' },
    image: IMG_BRIDAL,
    publishedAt: '2026-11-18',
    active: true,
  },
  {
    id: 'blog-2',
    slug: 'saf-ipek-ve-kasmir-bakimi',
    title: { tr: 'Saf İpek ve Kaşmir Parçaların Bakımı', en: 'Caring for Pure Silk and Cashmere' },
    excerpt: {
      tr: 'Lüks gardırobunuzdaki zamansız parçaların dokusunu ve parlaklığını yıllarca korumanın incelikleri.',
      en: 'Simple atelier rituals to preserve the drape, luster, and longevity of silk and cashmere garments.',
    },
    content: {
      tr: 'Doğal lifler doğru saklandığında yıllar geçtikçe güzelleşir. İpek abiye ve gömleklerinizi doğrudan güneş ışığından uzak, nefes alan pamuklu kılıflarda saklayın. Kaşmir kabanlarınızı kullanım sonrası geniş omuzlu ahşap askıda 24 saat havalandırın ve yüksek ısı yerine nazik dikey buhar tercih edin.',
      en: 'Natural luxury fibers age gracefully with gentle care. Store silk gowns and blouses in breathable cotton garment bags away from direct light. Rest cashmere coats on broad cedar hangers for 24 hours after wear and rely on vertical steaming instead of direct pressing.',
    },
    category: { tr: 'Kumaş Rehberi', en: 'Textile Guide' },
    image: IMG_OUTERWEAR,
    publishedAt: '2026-10-29',
    active: true,
  },
];

export const seedLegalDocuments: LegalDocument[] = [
  {
    id: 'leg-kvkk',
    slug: 'kvkk',
    title: { tr: 'KVKK Aydınlatma Metni', en: 'KVKK Data Protection Notice' },
    content: {
      tr: '6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında veri sorumlusu HK Grup Tekstil İnşaat Limited Şirketi’dir (Müşteri markası: HALİME KESKİN). Sipariş, özel tasarım randevusu, ödeme bağlantısı ve üyelik süreçlerinde paylaşılan kişisel verileriniz yalnızca hizmetin ifası, yasal yükümlülüklerin yerine getirilmesi ve açık rızanız halinde iletişim amacıyla işlenir. Bu metin taslak şablon niteliğindedir ve canlı satış öncesinde şirket hukuk danışmanı tarafından onaylanmalıdır.',
      en: 'Under Law No. 6698 (KVKK), the data controller is HK Grup Tekstil İnşaat Limited Şirketi (operating under the customer brand HALİME KESKİN). Personal data collected during ordering, bespoke appointments, payment links, and account management is processed strictly for contract fulfillment and legal obligations. This text serves as a template pending final corporate legal sign-off.',
    },
    requiresApprovalNote: true,
    updatedAt: '2026-12-01',
  },
  {
    id: 'leg-privacy',
    slug: 'gizlilik-politikasi',
    title: { tr: 'Gizlilik Politikası', en: 'Privacy Policy' },
    content: {
      tr: 'HALİME KESKİN dijital mağazasında kredi kartı veya banka kartı bilgileriniz hiçbir şekilde sistemlerimizde saklanmaz. Tüm kart tahsilatları yalnızca lisanslı ödeme kuruluşları (Iyzico, Stripe, PayTR vb.) üzerinden 3D Secure ve SSL şifrelemesi ile yürütülür. İletişim ve teslimat bilgileriniz üçüncü taraflarla yalnızca kargo ve yasal faturalama gereklilikleri kapsamında paylaşılır.',
      en: 'Payment card numbers are never stored on our servers. Card transactions are designed to execute exclusively through licensed payment providers (such as Iyzico, Stripe, or PayTR) using SSL encryption and 3D Secure. Delivery data is shared solely with logistics carriers and legal invoicing services.',
    },
    requiresApprovalNote: true,
    updatedAt: '2026-12-01',
  },
  {
    id: 'leg-cookie',
    slug: 'cerez-politikasi',
    title: { tr: 'Çerez Politikası', en: 'Cookie Policy' },
    content: {
      tr: 'Sitemizde temel alışveriş sepeti, dil ve para birimi tercihlerinin çalışması için zorunlu tarayıcı verileri kullanılır. Analitik ve pazarlama etiketleri (GA4, Meta Pixel) yalnızca açık onayınız ve canlı yapılandırma sonrası aktif edilir.',
      en: 'Essential browser storage supports shopping bag, language, and currency preferences. Analytics and advertising tags (GA4, Meta Pixel) activate only after explicit consent and live configuration.',
    },
    requiresApprovalNote: true,
    updatedAt: '2026-12-01',
  },
  {
    id: 'leg-distance',
    slug: 'mesafeli-satis-sozlesmesi',
    title: { tr: 'Mesafeli Satış Sözleşmesi', en: 'Distance Sales Agreement' },
    content: {
      tr: 'Satıcı Unvanı: HK Grup Tekstil İnşaat Limited Şirketi (Marka: HALİME KESKİN). İşbu sözleşme, alıcının elektronik ortamda sipariş verdiği ürünlerin satışı ve teslimine ilişkin 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği hükümlerini düzenler. Kişiye özel ölçüyle üretilen Haute Couture ve gelinlik ürünleri cayma hakkı istisnası kapsamındadır. Yayına almadan önce hukuki onay gerektirir.',
      en: 'Seller Legal Entity: HK Grup Tekstil İnşaat Limited Şirketi (Brand: HALİME KESKİN). This agreement governs electronic sales and delivery under Turkish consumer law. Custom-tailored Haute Couture and bridal garments are exempt from standard withdrawal rights. Legal review required before live publication.',
    },
    requiresApprovalNote: true,
    updatedAt: '2026-12-01',
  },
  {
    id: 'leg-preinfo',
    slug: 'on-bilgilendirme-formu',
    title: { tr: 'Ön Bilgilendirme Formu', en: 'Pre-Information Form' },
    content: {
      tr: 'Sipariş öncesinde ürünün temel nitelikleri, vergiler dahil toplam fiyatı, kargo ücreti, tahmini teslimat süresi, satıcı iletişim bilgileri (HK Grup Tekstil İnşaat Limited Şirketi) ve cayma hakkı şartları alıcıya açıkça sunulur.',
      en: 'Prior to checkout completion, product specifications, tax-inclusive total price, shipping fee, estimated delivery window, seller corporate details (HK Grup Tekstil İnşaat Limited Şirketi), and withdrawal rights are disclosed clearly.',
    },
    requiresApprovalNote: true,
    updatedAt: '2026-12-01',
  },
  {
    id: 'leg-returns',
    slug: 'iade-ve-degisim',
    title: { tr: 'İade ve Değişim Koşulları', en: 'Returns & Exchanges' },
    content: {
      tr: 'Standart hazır giyim ve aksesuar siparişlerinde teslim tarihinden itibaren 14 gün içinde, ürün kullanılmamış, etiketleri sökülmemiş ve orijinal ambalajında olmak koşuluyla iade/değişim talebi oluşturabilirsiniz. Kişiye özel dikim gelinlik, nişanlık ve abiye siparişleri iade kapsamı dışındadır; prova ve tadilat desteği sunulur.',
      en: 'Unworn ready-to-wear and accessory pieces with intact tags may be requested for return or exchange within 14 days of delivery. Bespoke made-to-measure bridal and couture pieces are non-returnable; atelier alteration support is provided.',
    },
    requiresApprovalNote: true,
    updatedAt: '2026-12-01',
  },
  {
    id: 'leg-shipping',
    slug: 'teslimat-ve-kargo',
    title: { tr: 'Teslimat ve Kargo Politikası', en: 'Shipping & Delivery Policy' },
    content: {
      tr: 'Yurt içi siparişler 1–3 iş günü içinde ücretsiz sigortalı kargo ile sevk edilir. Yurt dışı siparişler Avrupa, Birleşik Krallık, ABD, Kanada ve Körfez ülkelerine DHL Express / uluslararası kurye ile özel korumalı kutularımızda gönderilir.',
      en: 'Domestic orders ship within 1–3 business days via complimentary insured courier. International orders dispatch via express courier in protective garment packaging to Europe, UK, North America, and GCC countries.',
    },
    requiresApprovalNote: true,
    updatedAt: '2026-12-01',
  },
  {
    id: 'leg-terms',
    slug: 'kullanim-kosullari',
    title: { tr: 'Kullanım Koşulları', en: 'Terms of Use' },
    content: {
      tr: 'Bu web sitesindeki tüm görseller, tasarımlar, metinler ve HALİME KESKİN markası HK Grup Tekstil İnşaat Limited Şirketi’nin fikri mülkiyetindedir; izinsiz kopyalanamaz veya ticari amaçla kullanılamaz.',
      en: 'All imagery, designs, copy, and the HALİME KESKİN trademark are the intellectual property of HK Grup Tekstil İnşaat Limited Şirketi and may not be reproduced without written authorization.',
    },
    requiresApprovalNote: true,
    updatedAt: '2026-12-01',
  },
  {
    id: 'leg-company',
    slug: 'kurumsal-bilgiler',
    title: { tr: 'Kurumsal & İletişim Bilgileri', en: 'Corporate & Legal Information' },
    content: {
      tr: 'Marka Adı: HALİME KESKİN\nResmî Şirket Unvanı: HK Grup Tekstil İnşaat Limited Şirketi\nE-posta: info@halimekeskin.com\nETBİS / E-Fatura / E-Arşiv: Canlı satış öncesi yönetim paneli ayarlarından resmi vergi numarası, MERSİS ve adres bilgileri girilerek aktif edilir.',
      en: 'Customer Brand: HALİME KESKİN\nLegal Entity: HK Grup Tekstil İnşaat Limited Şirketi\nEmail: info@halimekeskin.com\nE-Invoice / E-Archive / ETBİS: Configure official tax registration, MERSİS, and registered address inside Admin Settings prior to live launch.',
    },
    requiresApprovalNote: true,
    updatedAt: '2026-12-01',
  },
];

export const seedSettings: SiteSettings = {
  brandName: 'HALİME KESKİN',
  legalCompanyName: 'HK Grup Tekstil İnşaat Limited Şirketi',
  companyAddress: 'İstanbul, Türkiye (Canlı adres yönetim panelinden güncellenir)',
  taxOffice: 'Yönetim panelinden tanımlayınız',
  taxNumber: 'Yönetim panelinden tanımlayınız',
  mersisNumber: 'Yönetim panelinden tanımlayınız',
  etbisStatus: 'Kurulum bekleniyor',
  supportEmail: 'info@halimekeskin.com',
  supportPhone: '+90 212 000 00 00',
  whatsappNumber: '905550000000',
  atelierCity: { tr: 'İstanbul Atölye · Uluslararası Gönderim', en: 'Istanbul Atelier · Worldwide Shipping' },
  announcementBar: {
    active: true,
    text: {
      tr: 'Türkiye içi tüm siparişlerde ücretsiz kargo · Yeni sezon kod: HK10',
      en: 'Complimentary insured shipping within Türkiye · New season code: HK10',
    },
    href: 'catalog',
  },
  exchangeRates: {
    TRY: 1,
    USD: 0.029,
    EUR: 0.027,
  },
  bankAccounts: [
    {
      id: 'bank-try',
      bankName: 'Örnek Kurumsal Banka (Yönetim Panelinden Güncelleyiniz)',
      accountHolder: 'HK Grup Tekstil İnşaat Limited Şirketi',
      currency: 'TRY',
      iban: 'TR00 0000 0000 0000 0000 0000 00',
    },
    {
      id: 'bank-eur',
      bankName: 'Örnek Uluslararası Hesap (EUR)',
      accountHolder: 'HK Grup Tekstil İnşaat Limited Şirketi',
      currency: 'EUR',
      iban: 'TR00 0000 0000 0000 0000 0000 01',
      swift: 'BANKTRIS',
    },
  ],
  social: {
    instagram: 'https://instagram.com',
    pinterest: 'https://pinterest.com',
    tiktok: 'https://tiktok.com',
    youtube: 'https://youtube.com',
  },
  seo: {
    defaultTitle: {
      tr: 'HALİME KESKİN — Haute Couture, Gelinlik, Abiye & Lüks Moda',
      en: 'HALİME KESKİN — Haute Couture, Bridal, Evening & Luxury Fashion',
    },
    defaultDescription: {
      tr: 'Uluslararası lüks moda platformu. Haute couture, gelinlik, abiye, After Party, hazır giyim, dış giyim ve aksesuar.',
      en: 'International luxury fashion house spanning haute couture, bridal, evening wear, ready-to-wear, outerwear, and accessories.',
    },
    ga4MeasurementId: '',
    metaPixelId: '',
    searchConsoleVerification: '',
  },
  activeLanguages: ['tr', 'en'],
  cashOnDeliveryFeeTRY: 190,
  enableWholesale: true,
};

export const seedOrders: Order[] = [];
export const seedPaymentLinks: PaymentLink[] = [];
