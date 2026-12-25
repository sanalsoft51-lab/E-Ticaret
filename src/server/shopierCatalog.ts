import fs from 'node:fs';
import path from 'node:path';
import type { Product, ProductColor, ProductVariant } from '../shared/types.ts';

interface ShopierImage {
  sira?: number;
  url: string;
  buyuk_boy_url?: string;
  alternatif_metin?: string;
  genislik_px?: number;
  yukseklik_px?: number;
}

interface ShopierVariantOption {
  id: number;
  ad: string;
  stok_adedi: number;
  sira?: number;
}

interface ShopierVariantGroup {
  ad: string;
  secenekler: ShopierVariantOption[];
}

interface ShopierCategoryRef {
  id: string;
  ad: string;
}

interface ShopierRawProduct {
  id: string;
  ad: string;
  aciklama: string | null;
  fiyat_tl: number;
  indirimli_fiyat_tl?: number | null;
  indirim_var?: boolean;
  gorseller: ShopierImage[];
  varyant_gruplari?: ShopierVariantGroup[];
  kategoriler?: ShopierCategoryRef[];
  stok_adedi: number;
  kaynak_etiketler?: {
    new?: { enabled?: boolean };
    last_item?: { enabled?: boolean };
    out_of_stock?: { enabled?: boolean };
    discounted_product?: { enabled?: boolean; rate?: number };
  };
}

interface ShopierExportFile {
  urunler: ShopierRawProduct[];
}

// Curated diverse Shopier items highlighted on the homepage alongside couture pieces
const FEATURED_SHOPIER_IDS = new Set([
  '54565488', // Luxury Sport Etekli Takım (New, 3 imgs)
  '54407731', // Zımba Detaylı Tafta Etekli Takım (New, 4 imgs)
  '54404055', // Asimetrik Kesim Kemerli Krep İkili Takım (New, 3 imgs)
  '53939764', // Camel Kürk Detaylı Premium Kaban (5 imgs)
  '53978394', // Premium Nakış ve Payet İşlemeli Üçlü Takım (5 imgs)
  '53795554', // Çıkarılabilir Kürk Yaka Detaylı Kışlık Kaban (3 imgs)
  '52347566', // Luna Gold Detaylı Siyah Portföy Çanta (4 imgs)
  '52354092', // Gold Zincirli Vizon Süet Görünümlü Çanta (3 imgs)
  '52352532', // İpekyol desenli portföy çanta (3 imgs)
]);

const COLOR_PATTERNS: Array<{ re: RegExp; tr: string; en: string; hex: string }> = [
  { re: /\bacı\s*kahve\b/i, tr: 'Acı Kahve', en: 'Dark Espresso', hex: '#442C22' },
  { re: /\bçikolata\s*kahve/i, tr: 'Çikolata Kahvesi', en: 'Chocolate Brown', hex: '#54392D' },
  { re: /\bgül\s*kurusu\b/i, tr: 'Gül Kurusu', en: 'Dusty Rose', hex: '#B57C7D' },
  { re: /\bsiyah(ın)?\b/i, tr: 'Siyah', en: 'Black', hex: '#141312' },
  { re: /\bvizon\b/i, tr: 'Vizon', en: 'Taupe', hex: '#8E7B6D' },
  { re: /\bcamel\b/i, tr: 'Camel', en: 'Camel', hex: '#A67B51' },
  { re: /\btaba\b/i, tr: 'Taba', en: 'Cognac', hex: '#9E683B' },
  { re: /\blacivert(in)?\b/i, tr: 'Lacivert', en: 'Navy', hex: '#1E2A44' },
  { re: /\bbordo\b/i, tr: 'Bordo', en: 'Burgundy', hex: '#6E1F2A' },
  { re: /\bmürdüm\b/i, tr: 'Mürdüm', en: 'Plum', hex: '#592E42' },
  { re: /\bhaki\b/i, tr: 'Haki', en: 'Khaki', hex: '#5B6148' },
  { re: /\bekru\b/i, tr: 'Ekru', en: 'Ecru', hex: '#ECE6DC' },
  { re: /\bkırmızı\b/i, tr: 'Kırmızı', en: 'Crimson', hex: '#9E1F24' },
  { re: /\bkahve(rengi)?\b/i, tr: 'Kahverengi', en: 'Brown', hex: '#5C4033' },
  { re: /\bkrem\b/i, tr: 'Krem', en: 'Cream', hex: '#F3EDE2' },
];

const DEFAULT_COLOR: ProductColor = {
  name: { tr: 'Görseldeki Renk', en: 'As Shown' },
  hex: '#C8BFB2',
};

function slugifyTurkish(input: string): string {
  const map: Record<string, string> = {
    ç: 'c',
    ğ: 'g',
    ı: 'i',
    i: 'i',
    İ: 'i',
    ö: 'o',
    ş: 's',
    ü: 'u',
    Ç: 'c',
    Ğ: 'g',
    Ö: 'o',
    Ş: 's',
    Ü: 'u',
  };
  return input
    .split('')
    .map((ch) => map[ch] ?? ch)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function normalizeSizeLabel(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').replace(/_/g, '-').trim();
  if (/^1\s*\/?\s*beden\s*36\s*[- ]\s*38\s*[- ]\s*40$/i.test(s)) return '1 Beden (36-38-40)';
  if (/^2\s*beden\s*42\s*[- ]\s*44\s*[- ]\s*46$/i.test(s)) return '2 Beden (42-44-46)';
  if (/^1\s*beden\s*36\s*[- ]\s*38$/i.test(s)) return '1 Beden (36-38)';
  if (/^2\s*beden\s*40\s*[- ]\s*42$/i.test(s)) return '2 Beden (40-42)';
  if (/^2\s*42\s*\/\s*44$/i.test(s)) return '2 Beden (42-44)';
  return s;
}

function extractColorFromTitle(title: string): ProductColor {
  for (const item of COLOR_PATTERNS) {
    if (item.re.test(title)) {
      return { name: { tr: item.tr, en: item.en }, hex: item.hex };
    }
  }
  return DEFAULT_COLOR;
}

function mapCategory(raw: ShopierRawProduct): {
  categoryId: string;
  subcategoryId: string;
  subtitleTr: string;
  subtitleEn: string;
  isBag: boolean;
} {
  const titleLower = raw.ad.toLocaleLowerCase('tr-TR');
  const firstCatId = raw.kategoriler?.[0]?.id || '';

  if (firstCatId === '2935544' || titleLower.includes('çanta') || raw.id === '52351630') {
    return {
      categoryId: 'cat-accessories',
      subcategoryId: 'sub-canta',
      subtitleTr: 'Çanta & Aksesuar',
      subtitleEn: 'Bags & Accessories',
      isBag: true,
    };
  }

  if (firstCatId === '2917358') {
    if (titleLower.includes('ferace')) {
      return {
        categoryId: 'cat-rtw',
        subcategoryId: 'sub-ferace-kimono',
        subtitleTr: 'Ferace & Kimono',
        subtitleEn: 'Abaya & Kimono',
        isBag: false,
      };
    }
    if (titleLower.includes('trençkot')) {
      return {
        categoryId: 'cat-outerwear',
        subcategoryId: 'sub-trenckot',
        subtitleTr: 'Dış Giyim · Trençkot',
        subtitleEn: 'Outerwear · Trench Coat',
        isBag: false,
      };
    }
    if (titleLower.includes('hırka')) {
      return {
        categoryId: 'cat-outerwear',
        subcategoryId: 'sub-yelek-hirka',
        subtitleTr: 'Dış Giyim · Hırka',
        subtitleEn: 'Outerwear · Cardigan',
        isBag: false,
      };
    }
    return {
      categoryId: 'cat-outerwear',
      subcategoryId: 'sub-kaban',
      subtitleTr: 'Dış Giyim · Kaban',
      subtitleEn: 'Outerwear · Coat',
      isBag: false,
    };
  }

  if (firstCatId === '2917356') {
    if (titleLower.includes('trençkot')) {
      return {
        categoryId: 'cat-outerwear',
        subcategoryId: 'sub-trenckot',
        subtitleTr: 'Dış Giyim · Trençkot',
        subtitleEn: 'Outerwear · Trench Coat',
        isBag: false,
      };
    }
    return {
      categoryId: 'cat-rtw',
      subcategoryId: 'sub-takimlar',
      subtitleTr: 'Hazır Giyim · Takım',
      subtitleEn: 'Ready-to-Wear · Set',
      isBag: false,
    };
  }

  if (firstCatId === '2917357') {
    return {
      categoryId: 'cat-rtw',
      subcategoryId: 'sub-pantolonlar',
      subtitleTr: 'Hazır Giyim · Pantolon',
      subtitleEn: 'Ready-to-Wear · Trousers',
      isBag: false,
    };
  }

  if (firstCatId === '2917360' || /3\s*lü|üçlü/.test(titleLower)) {
    return {
      categoryId: 'cat-rtw',
      subcategoryId: 'sub-uclu-takim',
      subtitleTr: 'Üçlü Takımlar',
      subtitleEn: 'Three-Piece Sets',
      isBag: false,
    };
  }

  if (firstCatId === '2937124' || titleLower.includes('etekli')) {
    return {
      categoryId: 'cat-rtw',
      subcategoryId: 'sub-etekli-takim',
      subtitleTr: 'İkili Etekli Takımlar',
      subtitleEn: 'Two-Piece Skirt Sets',
      isBag: false,
    };
  }

  return {
    categoryId: 'cat-rtw',
    subcategoryId: 'sub-takimlar',
    subtitleTr: 'Hazır Giyim · Takım',
    subtitleEn: 'Ready-to-Wear · Set',
    isBag: false,
  };
}

function buildTags(raw: ShopierRawProduct, subtitleTr: string): string[] {
  const tags = new Set<string>();
  tags.add(subtitleTr);
  for (const cat of raw.kategoriler || []) {
    if (cat.ad?.trim()) tags.add(cat.ad.trim());
  }
  if (raw.kaynak_etiketler?.new?.enabled) tags.add('Yeni Sezon');
  if (raw.kaynak_etiketler?.last_item?.enabled) tags.add('Son Ürün');
  return Array.from(tags);
}

let cachedShopierProducts: Product[] | null = null;

export function loadShopierProducts(): Product[] {
  if (cachedShopierProducts) {
    return cachedShopierProducts;
  }

  const filePath = path.resolve(process.cwd(), 'public/assets/aistudio/shopier_products_ce80b1e6.json');
  if (!fs.existsSync(filePath)) {
    console.warn('Shopier export file not found:', filePath);
    return [];
  }

  const rawText = fs.readFileSync(filePath, 'utf-8');
  const parsed = JSON.parse(rawText) as ShopierExportFile;
  const createdAt = '2026-12-20T10:00:00.000Z';

  const mapped: Product[] = (parsed.urunler || []).map((u) => {
    const cleanTitle = (u.ad || '').replace(/\s+/g, ' ').trim();
    const color = extractColorFromTitle(cleanTitle);
    const cat = mapCategory(u);

    const images = [...(u.gorseller || [])]
      .sort((a, b) => (a.sira ?? 0) - (b.sira ?? 0))
      .map((g) => g.url)
      .filter((url) => typeof url === 'string' && url.startsWith('https://'));

    const optionList = u.varyant_gruplari?.[0]?.secenekler || [];
    const sizes: string[] = [];
    const variants: ProductVariant[] = [];

    if (optionList.length > 0) {
      const sortedOpts = [...optionList].sort((a, b) => (a.sira ?? 0) - (b.sira ?? 0));
      sortedOpts.forEach((opt, idx) => {
        const label = normalizeSizeLabel(opt.ad);
        if (!sizes.includes(label)) {
          sizes.push(label);
        }
        variants.push({
          id: `v-sp-${u.id}-${opt.id || idx}`,
          size: label,
          colorHex: color.hex,
          stock: Math.max(0, Number(opt.stok_adedi) || 0),
          sku: `HK-${u.id}-${idx + 1}`,
        });
      });
    } else {
      const oneSize = cat.isBag ? 'Tek Beden' : 'STD';
      sizes.push(oneSize);
      variants.push({
        id: `v-sp-${u.id}-std`,
        size: oneSize,
        colorHex: color.hex,
        stock: Math.max(0, Number(u.stok_adedi) || 0),
        sku: `HK-${u.id}-STD`,
      });
    }

    const descriptionText = (u.aciklama || '').trim() || cleanTitle;
    const isDiscounted = Boolean(u.indirim_var && u.indirimli_fiyat_tl && u.indirimli_fiyat_tl < u.fiyat_tl);
    const slugBase = slugifyTurkish(cleanTitle) || 'tasarim';

    return {
      id: `sp-${u.id}`,
      sku: `HK-${u.id}`,
      slug: `${slugBase}-${u.id}`,
      title: { tr: cleanTitle, en: cleanTitle },
      subtitle: { tr: cat.subtitleTr, en: cat.subtitleEn },
      description: { tr: descriptionText, en: descriptionText },
      fabricInfo: {
        tr: cat.isBag
          ? 'Özel koleksiyon aksesuar. Ölçü ve materyal detayları ürün açıklamasında belirtilmiştir.'
          : 'Ürün detayları ve bakım bilgileri açıklama bölümünde yer almaktadır. Sipariş öncesi WhatsApp hattımızdan ölçü desteği alabilirsiniz.',
        en: cat.isBag
          ? 'Curated collection accessory. Dimensions and material notes are listed in the product description.'
          : 'Garment details are listed in the description. Contact our WhatsApp concierge for sizing assistance prior to ordering.',
      },
      careInfo: {
        tr: cat.isBag
          ? 'Kuru ve yumuşak bezle temizleyiniz. Doğrudan ısı ve nemden koruyarak toz torbasında saklayınız.'
          : 'Ürünün iç etiketindeki bakım talimatına uyunuz. Hassas parçalar için kuru temizleme önerilir.',
        en: cat.isBag
          ? 'Wipe gently with a soft dry cloth. Store in a dust bag away from heat and moisture.'
          : 'Follow the interior care label. Specialist dry cleaning is recommended for delicate trims.',
      },
      categoryId: cat.categoryId,
      subcategoryId: cat.subcategoryId,
      priceTRY: isDiscounted ? Number(u.indirimli_fiyat_tl) : Number(u.fiyat_tl),
      compareAtPriceTRY: isDiscounted ? Number(u.fiyat_tl) : undefined,
      colors: [color],
      sizes,
      variants,
      images,
      isCouture: false,
      isFeatured: FEATURED_SHOPIER_IDS.has(u.id),
      isNew: Boolean(u.kaynak_etiketler?.new?.enabled),
      isOnSale: isDiscounted,
      tags: buildTags(u, cat.subtitleTr),
      deliveryDays: {
        tr: 'Türkiye içi 1–3 iş günü · Yurt dışı express kargo',
        en: 'Türkiye 1–3 business days · Worldwide express delivery',
      },
      relatedIds: [],
      crossSellIds: [],
      active: true,
      createdAt,
    };
  });

  // Wire up genuine related/cross-sell items within same category
  const byCategory = new Map<string, Product[]>();
  for (const prod of mapped) {
    const arr = byCategory.get(prod.categoryId) || [];
    arr.push(prod);
    byCategory.set(prod.categoryId, arr);
  }
  const bagIds = (byCategory.get('cat-accessories') || []).map((p) => p.id);

  for (const prod of mapped) {
    const siblings = (byCategory.get(prod.categoryId) || []).filter((p) => p.id !== prod.id);
    prod.relatedIds = siblings.slice(0, 3).map((p) => p.id);
    if (prod.categoryId !== 'cat-accessories' && bagIds.length > 0) {
      prod.crossSellIds = [bagIds[0]];
    }
  }

  cachedShopierProducts = mapped;
  return mapped;
}
