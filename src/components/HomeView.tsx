import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Globe,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { tLoc } from '../lib/i18n.ts';
import { HeroSlider } from './HeroSlider.tsx';
import { ProductCard } from './ProductCard.tsx';
import { ScrollReveal } from './ScrollReveal.tsx';
import { InstagramSection } from './InstagramSection.tsx';
import type { Product } from '../shared/types.ts';

type TabKey = 'all' | 'sets' | 'outerwear' | 'bags';

export function HomeView() {
  const { data, lang, navigate } = useStore();
  const [featuredTab, setFeaturedTab] = useState<TabKey>('all');

  const activeProducts = useMemo(
    () => (data?.products || []).filter((p) => p.active),
    [data?.products]
  );

  const heroSection = useMemo(() => {
    const secs = (data?.homeSections || [])
      .filter((s) => s.active && s.type === 'hero')
      .sort((a, b) => a.order - b.order);
    return secs[0] || null;
  }, [data?.homeSections]);

  // Helper to pick a real representative product image for each category tile
  const categoryTiles = useMemo(() => {
    const pickImg = (predicate: (p: Product) => boolean, fallback: string) =>
      activeProducts.find(predicate)?.images[0] || fallback;

    const countOf = (predicate: (p: Product) => boolean) =>
      activeProducts.filter(predicate).length;

    const tiles: Array<{
      key: string;
      label: { tr: string; en: string };
      image: string;
      count: number;
      onClick: () => void;
    }> = [
      {
        key: 'new',
        label: { tr: 'Yeni Gelenler', en: 'New Arrivals' },
        image: pickImg((p) => p.isNew && !p.isCouture, '/src/assets/images/modest_ready_to_wear_1798200893515.jpg'),
        count: countOf((p) => p.isNew),
        onClick: () => navigate({ view: 'catalog', filter: 'new' }),
      },
      {
        key: 'sets',
        label: { tr: 'Takımlar', en: 'Tailored Sets' },
        image: pickImg((p) => p.subcategoryId === 'sub-takimlar', '/src/assets/images/modest_ready_to_wear_1798200893515.jpg'),
        count: countOf((p) => p.subcategoryId === 'sub-takimlar'),
        onClick: () => navigate({ view: 'catalog', categorySlug: 'takimlar' }),
      },
      {
        key: 'three-piece',
        label: { tr: 'Üçlü Takımlar', en: '3-Piece Sets' },
        image: pickImg((p) => p.subcategoryId === 'sub-uclu-takim', '/src/assets/images/modest_ready_to_wear_1798200893515.jpg'),
        count: countOf((p) => p.subcategoryId === 'sub-uclu-takim'),
        onClick: () => navigate({ view: 'catalog', categorySlug: 'uclu-takimlar' }),
      },
      {
        key: 'skirt-sets',
        label: { tr: 'Etekli Takımlar', en: 'Skirt Sets' },
        image: pickImg((p) => p.subcategoryId === 'sub-etekli-takim', '/src/assets/images/modest_ready_to_wear_1798200893515.jpg'),
        count: countOf((p) => p.subcategoryId === 'sub-etekli-takim'),
        onClick: () => navigate({ view: 'catalog', categorySlug: 'ikili-etekli-takimlar' }),
      },
      {
        key: 'trench',
        label: { tr: 'Trençkot', en: 'Trench Coats' },
        image: pickImg((p) => p.subcategoryId === 'sub-trenckot', '/src/assets/images/luxury_outerwear_coat_1798200892152.jpg'),
        count: countOf((p) => p.subcategoryId === 'sub-trenckot'),
        onClick: () => navigate({ view: 'catalog', categorySlug: 'trenckot' }),
      },
      {
        key: 'coats',
        label: { tr: 'Kaban & Dış Giyim', en: 'Coats & Outerwear' },
        image: pickImg((p) => p.subcategoryId === 'sub-kaban', '/src/assets/images/luxury_outerwear_coat_1798200892152.jpg'),
        count: countOf((p) => p.categoryId === 'cat-outerwear'),
        onClick: () => navigate({ view: 'catalog', categorySlug: 'dis-giyim' }),
      },
      {
        key: 'bags',
        label: { tr: 'Çantalar', en: 'Handbags' },
        image: pickImg((p) => p.subcategoryId === 'sub-canta', '/src/assets/images/luxury_handbag_accessories_1798200892141.jpg'),
        count: countOf((p) => p.categoryId === 'cat-accessories'),
        onClick: () => navigate({ view: 'catalog', categorySlug: 'canta-aksesuar' }),
      },
      {
        key: 'vests',
        label: { tr: 'Yelek & Hırka', en: 'Vests & Knit' },
        image: pickImg((p) => p.subcategoryId === 'sub-yelek-hirka', '/src/assets/images/luxury_outerwear_coat_1798200892152.jpg'),
        count: countOf((p) => p.subcategoryId === 'sub-yelek-hirka'),
        onClick: () => navigate({ view: 'catalog', categorySlug: 'yelek-hirka' }),
      },
      {
        key: 'evening',
        label: { tr: 'Abiye & Gelinlik', en: 'Evening & Bridal' },
        image: '/src/assets/images/evening_chic_banner_1798214357070.jpg',
        count: countOf((p) => p.categoryId === 'cat-couture'),
        onClick: () => navigate({ view: 'catalog', categorySlug: 'haute-couture' }),
      },
    ];

    return tiles.filter((t) => t.count > 0);
  }, [activeProducts, navigate]);

  const newArrivals = useMemo(() => {
    const flagged = activeProducts.filter((p) => p.isNew && !p.isCouture);
    const others = activeProducts.filter((p) => !p.isNew && !p.isCouture);
    return [...flagged, ...others].slice(0, 8);
  }, [activeProducts]);

  const featuredByTab = useMemo(() => {
    const nonCouture = activeProducts.filter((p) => !p.isCouture);
    const pool =
      featuredTab === 'sets'
        ? nonCouture.filter((p) => p.categoryId === 'cat-rtw')
        : featuredTab === 'outerwear'
          ? nonCouture.filter((p) => p.categoryId === 'cat-outerwear')
          : featuredTab === 'bags'
            ? nonCouture.filter((p) => p.categoryId === 'cat-accessories')
            : [...nonCouture.filter((p) => p.isFeatured), ...nonCouture.filter((p) => !p.isFeatured)];
    return pool.slice(0, 8);
  }, [activeProducts, featuredTab]);

  const seasonSets = useMemo(
    () =>
      activeProducts
        .filter((p) => p.subcategoryId === 'sub-takimlar' || p.subcategoryId === 'sub-uclu-takim' || p.subcategoryId === 'sub-etekli-takim')
        .slice(0, 4),
    [activeProducts]
  );

  const saleProducts = useMemo(
    () =>
      activeProducts.filter(
        (p) => p.isOnSale || (p.compareAtPriceTRY && p.compareAtPriceTRY > p.priceTRY)
      ),
    [activeProducts]
  );

  const eveningProducts = useMemo(
    () => activeProducts.filter((p) => p.categoryId === 'cat-couture'),
    [activeProducts]
  );

  if (!data) return null;

  return (
    <div className="bg-[#FAF8F5]">
      {/* 1. Dynamic Women's Fashion Campaign Hero Slider (NO bridal gowns) */}
      {heroSection && <HeroSlider section={heroSection} />}

      {/* 2. Quick Visual Category Strip (strictly real populated categories) */}
      <section className="bg-[#FFFFFF] border-b border-[#E6DFD5]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-6 md:py-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[14px] md:text-[15px] font-sans font-semibold text-[#1C1917] tracking-[0.02em]">
              {lang === 'tr' ? 'Kategoriler' : 'Shop by Category'}
            </h2>
            <button
              onClick={() => navigate({ view: 'catalog' })}
              className="text-[12.5px] font-medium text-[#574335] hover:text-[#9C7A3C] flex items-center gap-1"
            >
              <span>{lang === 'tr' ? 'Tümünü Gör' : 'View All'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex md:grid md:grid-cols-5 lg:grid-cols-9 gap-3.5 md:gap-4 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 md:mx-0 md:px-0">
            {categoryTiles.map((tile) => (
              <button
                key={tile.key}
                type="button"
                onClick={tile.onClick}
                className="group flex flex-col items-center text-center shrink-0 w-[88px] sm:w-[96px] md:w-auto"
              >
                <div className="w-[74px] h-[74px] sm:w-[82px] sm:h-[82px] md:w-full md:h-auto md:aspect-square rounded-full overflow-hidden border-2 border-[#EFEAE2] group-hover:border-[#9C7A3C] transition-colors bg-[#F5F1EB] p-0.5">
                  <img
                    src={tile.image}
                    alt={tLoc(tile.label, lang)}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-cover object-top rounded-full group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <span className="mt-2 text-[11.5px] md:text-[12px] font-medium text-[#1C1917] group-hover:text-[#9C7A3C] line-clamp-2 leading-tight">
                  {tLoc(tile.label, lang)}
                </span>
                <span className="text-[10.5px] text-[#8E8276] tabular-nums mt-0.5">
                  {tile.count} {lang === 'tr' ? 'ürün' : 'items'}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Yeni Gelenler Product Showcase */}
      <ScrollReveal>
        <section className="max-w-[1440px] mx-auto px-4 md:px-8 py-12 md:py-16">
          <div className="flex items-end justify-between gap-4 mb-6 md:mb-8">
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#9C7A3C] font-medium">
                {lang === 'tr' ? 'Sezonun Yenileri' : 'Just Dropped'}
              </p>
              <h2 className="font-display text-[28px] md:text-[38px] font-normal text-[#1C1917] leading-tight mt-0.5">
                {lang === 'tr' ? 'Yeni Gelenler' : 'New Arrivals'}
              </h2>
            </div>
            <button
              onClick={() => navigate({ view: 'catalog', filter: 'new' })}
              className="flex items-center gap-1.5 text-[13px] font-medium text-[#1C1917] border-b border-[#1C1917] pb-0.5 hover:text-[#9C7A3C] hover:border-[#9C7A3C] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{lang === 'tr' ? 'Tüm Yeni Ürünler' : 'View All New'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4 md:gap-5">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* 4. Dual Interactive Campaign Banners (Outerwear & Bags) */}
      <ScrollReveal>
        <section className="max-w-[1440px] mx-auto px-4 md:px-8 pb-12 md:pb-16">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <button
              type="button"
              onClick={() => navigate({ view: 'catalog', categorySlug: 'dis-giyim' })}
              className="group relative aspect-[16/10] overflow-hidden bg-[#1C1917] text-left"
            >
              <img
                src="/src/assets/images/outerwear_trench_banner_1798214355390.jpg"
                alt={lang === 'tr' ? 'Dış Giyim Koleksiyonu' : 'Outerwear Collection'}
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full object-cover object-[72%_20%] group-hover:scale-[1.04] transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/80 via-[#1C1917]/25 to-transparent flex flex-col justify-end p-6 md:p-8">
                <span className="text-[11px] uppercase tracking-[0.14em] text-[#E6D6BC]">
                  {lang === 'tr' ? 'Trençkot · Kaban · Yelek' : 'Trenches · Coats · Vests'}
                </span>
                <h3 className="font-display text-[28px] md:text-[36px] text-white leading-tight mt-1">
                  {lang === 'tr' ? 'Dış Giyim Seçkisi' : 'Outerwear Edit'}
                </h3>
                <span className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-white border-b border-white/70 w-fit pb-0.5 group-hover:border-white">
                  {lang === 'tr' ? 'Alışverişe Başla' : 'Shop Now'}
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate({ view: 'catalog', categorySlug: 'canta-aksesuar' })}
              className="group relative aspect-[16/10] overflow-hidden bg-[#1C1917] text-left"
            >
              <img
                src="/src/assets/images/bags_style_banner_1798214357660.jpg"
                alt={lang === 'tr' ? 'Çanta ve Aksesuar' : 'Bags & Accessories'}
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full object-cover object-[70%_20%] group-hover:scale-[1.04] transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/80 via-[#1C1917]/25 to-transparent flex flex-col justify-end p-6 md:p-8">
                <span className="text-[11px] uppercase tracking-[0.14em] text-[#E6D6BC]">
                  {lang === 'tr' ? 'Tamamlayıcı Parçalar' : 'Finishing Touches'}
                </span>
                <h3 className="font-display text-[28px] md:text-[36px] text-white leading-tight mt-1">
                  {lang === 'tr' ? 'Çanta & Aksesuar' : 'Bags & Accessories'}
                </h3>
                <span className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-white border-b border-white/70 w-fit pb-0.5 group-hover:border-white">
                  {lang === 'tr' ? 'Çantaları İncele' : 'Explore Bags'}
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
            </button>
          </div>
        </section>
      </ScrollReveal>

      {/* 5. Çok Satanlar & Öne Çıkanlar with Interactive Category Tabs */}
      <ScrollReveal>
        <section className="bg-[#FFFFFF] border-y border-[#E6DFD5]">
          <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-12 md:py-16">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#9C7A3C] font-medium">
                  {lang === 'tr' ? 'En Çok Tercih Edilenler' : 'Customer Favorites'}
                </p>
                <h2 className="font-display text-[28px] md:text-[38px] font-normal text-[#1C1917] leading-tight mt-0.5">
                  {lang === 'tr' ? 'Çok Satanlar & Öne Çıkanlar' : 'Bestsellers & Featured'}
                </h2>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {(
                  [
                    { id: 'all', label: lang === 'tr' ? 'Tümü' : 'All' },
                    { id: 'sets', label: lang === 'tr' ? 'Takımlar' : 'Sets' },
                    { id: 'outerwear', label: lang === 'tr' ? 'Dış Giyim' : 'Outerwear' },
                    { id: 'bags', label: lang === 'tr' ? 'Çanta' : 'Bags' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFeaturedTab(t.id)}
                    className={`min-h-[38px] px-4 text-[12.5px] font-medium border transition-colors whitespace-nowrap shrink-0 rounded-sm ${
                      featuredTab === t.id
                        ? 'bg-[#1C1917] text-white border-[#1C1917]'
                        : 'bg-[#FAF8F5] text-[#3D332B] border-[#E6DFD5] hover:border-[#1C1917]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4 md:gap-5">
              {featuredByTab.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            <div className="mt-8 text-center">
              <button
                onClick={() => navigate({ view: 'catalog' })}
                className="min-h-[46px] px-8 border border-[#1C1917] text-[13px] font-medium text-[#1C1917] hover:bg-[#1C1917] hover:text-white transition-colors inline-flex items-center gap-2 rounded-sm"
              >
                <span>
                  {lang === 'tr'
                    ? `Tüm Ürünleri Keşfet (${activeProducts.length})`
                    : `Shop All Products (${activeProducts.length})`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* 6. Sezonun Favorileri · Takım & Kombin Seçkisi */}
      {seasonSets.length > 0 && (
        <ScrollReveal>
          <section className="max-w-[1440px] mx-auto px-4 md:px-8 py-12 md:py-16">
            <div className="flex items-end justify-between gap-4 mb-6 md:mb-8">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#9C7A3C] font-medium">
                  {lang === 'tr' ? 'Kombin Kolaylığı' : 'Effortless Styling'}
                </p>
                <h2 className="font-display text-[28px] md:text-[38px] font-normal text-[#1C1917] leading-tight mt-0.5">
                  {lang === 'tr' ? 'Sezonun Favori Takımları' : 'Favorite Sets & Coordinates'}
                </h2>
              </div>
              <button
                onClick={() => navigate({ view: 'catalog', categorySlug: 'hazir-giyim' })}
                className="flex items-center gap-1.5 text-[13px] font-medium text-[#1C1917] border-b border-[#1C1917] pb-0.5 hover:text-[#9C7A3C] hover:border-[#9C7A3C] transition-colors whitespace-nowrap shrink-0"
              >
                <span>{lang === 'tr' ? 'Tüm Takımlar' : 'All Sets'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 md:gap-5">
              {seasonSets.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        </ScrollReveal>
      )}

      {/* 7. İndirimli Ürünler & Özel Davet Seçkisi */}
      <ScrollReveal>
        <section className="bg-[#F3EDE4] border-y border-[#E6DFD5]">
          <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-12 md:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-5 relative overflow-hidden bg-[#1C1917] min-h-[340px] lg:min-h-full">
                <img
                  src="/src/assets/images/evening_chic_banner_1798214357070.jpg"
                  alt={lang === 'tr' ? 'Abiye ve Davet' : 'Evening & Occasion'}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-full h-full object-cover object-[72%_18%]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/88 via-[#1C1917]/38 to-transparent flex flex-col justify-end p-6 md:p-8">
                  <span className="text-[11px] uppercase tracking-[0.14em] text-[#E6D6BC]">
                    {lang === 'tr' ? 'Özel Fırsatlar & Davet' : 'Sale & Occasion'}
                  </span>
                  <h2 className="font-display text-[30px] md:text-[38px] text-white leading-tight mt-1">
                    {lang === 'tr'
                      ? 'Sezon İndirimleri ve Gece Şıklığı'
                      : 'Seasonal Offers & Evening Wear'}
                  </h2>
                  <p className="mt-2 text-[13.5px] text-[#E9E2D8] max-w-sm">
                    {lang === 'tr'
                      ? 'Seçili ürünlerde özel indirim avantajları ve davet geceleri için zamansız tasarımlar.'
                      : 'Explore special seasonal pricing and elevated silhouettes for special nights.'}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      onClick={() => navigate({ view: 'catalog', filter: 'sale' })}
                      className="min-h-[42px] px-5 bg-[#FFFFFF] text-[#1C1917] text-[12.5px] font-medium hover:bg-[#EFEAE2] transition-colors rounded-sm"
                    >
                      {lang === 'tr' ? 'İndirimli Ürünler' : 'Shop Sale'}
                    </button>
                    <button
                      onClick={() => navigate({ view: 'catalog', categorySlug: 'haute-couture' })}
                      className="min-h-[42px] px-5 border border-white/70 text-white text-[12.5px] hover:bg-white/10 transition-colors rounded-sm"
                    >
                      {lang === 'tr' ? 'Abiye & Gelinlik' : 'Evening & Bridal'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3.5 md:gap-4">
                {[...saleProducts, ...eveningProducts.filter((e) => !saleProducts.some((s) => s.id === e.id))]
                  .slice(0, 3)
                  .map((product) => (
                    <ProductCard key={product.id} product={product} compact />
                  ))}
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* 8. HALİME KESKİN INSTAGRAM Social Commerce Showcase */}
      <InstagramSection />

      {/* 9. Service & Trust Strip */}
      <section className="bg-[#FFFFFF] border-b border-[#E6DFD5]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-10 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: Truck,
              title: lang === 'tr' ? 'Ücretsiz & Hızlı Kargo' : 'Free & Fast Shipping',
              desc: lang === 'tr' ? 'Türkiye içi siparişlerde ücretsiz teslimat' : 'Complimentary delivery across Türkiye',
            },
            {
              icon: RefreshCw,
              title: lang === 'tr' ? '14 Gün Kolay İade' : '14-Day Easy Returns',
              desc: lang === 'tr' ? 'Kullanılmamış ürünlerde değişim ve iade' : 'Hassle-free returns on unworn items',
            },
            {
              icon: ShieldCheck,
              title: lang === 'tr' ? 'Güvenli Alışveriş' : 'Secure Checkout',
              desc: lang === 'tr' ? '256-bit SSL korumalı ödeme altyapısı' : 'Encrypted checkout & payment links',
            },
            {
              icon: Globe,
              title: lang === 'tr' ? 'Dünya Çapında Teslimat' : 'Worldwide Delivery',
              desc: lang === 'tr' ? 'Avrupa, İngiltere ve Orta Doğu gönderimi' : 'Insured international shipping',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-3">
              <div className="w-10 h-10 bg-[#F5F1EB] flex items-center justify-center shrink-0 text-[#574335] rounded-sm">
                <Icon className="w-5 h-5" strokeWidth={1.5} />
              </div>
              <div>
                <h3 className="text-[13.5px] font-sans font-semibold text-[#1C1917]">{title}</h3>
                <p className="text-[12px] text-[#6E6257] mt-0.5 leading-snug">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 9. Subtle Independent Bridal & Bespoke Category Bar (NOT dominating homepage) */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-8 py-10">
        <div className="bg-[#FAF8F5] border border-[#E6DFD5] p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <Sparkles className="w-5 h-5 text-[#9C7A3C] shrink-0 mt-1" strokeWidth={1.6} />
            <div>
              <h3 className="font-display text-[24px] md:text-[28px] text-[#1C1917] leading-tight">
                {lang === 'tr'
                  ? 'Gelinlik, Nişanlık & Özel Tasarım Bölümü'
                  : 'Bridal, Engagement & Bespoke Department'}
              </h3>
              <p className="text-[13px] text-[#6E6257] mt-1 max-w-2xl">
                {lang === 'tr'
                  ? 'Özel günleriniz için kişiye özel dikim gelinlik, nişanlık ve abiye seçeneklerimize ayrı kategorimizden ulaşabilir veya prova randevusu oluşturabilirsiniz.'
                  : 'Explore our dedicated bridal, engagement, and custom evening wear category or schedule a private fitting appointment.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              onClick={() => navigate({ view: 'catalog', categorySlug: 'haute-couture' })}
              className="min-h-[42px] px-5 border border-[#1C1917] text-[12.5px] font-medium text-[#1C1917] hover:bg-[#1C1917] hover:text-white transition-colors rounded-sm whitespace-nowrap"
            >
              {lang === 'tr' ? 'Kategoriyi Gör' : 'View Category'}
            </button>
            <button
              onClick={() => navigate({ view: 'couture' })}
              className="min-h-[42px] px-5 bg-[#1C1917] text-white text-[12.5px] font-medium hover:bg-[#574335] transition-colors rounded-sm whitespace-nowrap"
            >
              {lang === 'tr' ? 'Randevu Al' : 'Book Fitting'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
