import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  RefreshCw,
  Ruler,
  ShieldCheck,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { UI_COPY, formatMoney, tLoc } from '../lib/i18n.ts';
import { buildWhatsappUrl } from '../lib/api.ts';
import { EditorialImage } from './IconsAndMedia.tsx';
import { ProductCard } from './ProductCard.tsx';

export function ProductDetailView() {
  const { data, lang, currency, route, navigate, addToCart, wishlist, toggleWishlist } = useStore();
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [zoomOpen, setZoomOpen] = useState(false);
  const [hoverOrigin, setHoverOrigin] = useState<string>('50% 50%');
  const [isHoverZoom, setIsHoverZoom] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string>('fabric');

  const routeSlug = route.view === 'product' ? route.slug : '';
  useEffect(() => {
    setSelectedImageIdx(0);
    setSelectedColorIdx(0);
    setSelectedSize('');
    setZoomOpen(false);
  }, [routeSlug]);

  if (!data || route.view !== 'product') return null;

  const product = data.products.find((p) => p.slug === route.slug);
  if (!product) {
    return (
      <div className="max-w-xl mx-auto px-5 py-24 text-center">
        <h1 className="font-display text-[32px] text-[#1C1917]">
          {lang === 'tr' ? 'Ürün bulunamadı' : 'Product not found'}
        </h1>
        <button
          onClick={() => navigate({ view: 'catalog' })}
          className="mt-6 min-h-[46px] px-7 bg-[#1C1917] text-white text-[13px] rounded-sm"
        >
          {lang === 'tr' ? 'Alışverişe Dön' : 'Return to Shop'}
        </button>
      </div>
    );
  }

  const copy = UI_COPY[lang];
  const rates = data.settings.exchangeRates;
  const activeColor = product.colors[selectedColorIdx] || product.colors[0];
  const activeSize = selectedSize || product.sizes[0] || 'Standart';
  const activeVariant = product.variants.find(
    (v) => v.size === activeSize && v.colorHex.toLowerCase() === (activeColor?.hex || '').toLowerCase()
  );
  const fallbackVariant = product.variants.find((v) => v.size === activeSize);
  const stockCount =
    activeSize === 'Özel Ölçü' ? 10 : activeVariant?.stock ?? fallbackVariant?.stock ?? 5;
  const isOutOfStock = stockCount <= 0;
  const isWished = wishlist.includes(product.id);

  const hasDiscount = Boolean(
    product.compareAtPriceTRY && product.compareAtPriceTRY > product.priceTRY
  );
  const discountPct =
    hasDiscount && product.compareAtPriceTRY
      ? Math.round(((product.compareAtPriceTRY - product.priceTRY) / product.compareAtPriceTRY) * 100)
      : 0;

  const images = product.images.length > 0 ? product.images : [''];
  const safeImgIdx = selectedImageIdx % images.length;
  const nextImg = () => setSelectedImageIdx((i) => (i + 1) % images.length);
  const prevImg = () => setSelectedImageIdx((i) => (i - 1 + images.length) % images.length);

  // Auto-fill related/cross-sell products from same/complementary categories
  const explicitRelated = data.products.filter((p) => product.relatedIds.includes(p.id) && p.active);
  const fallbackRelated = data.products.filter(
    (p) =>
      p.active &&
      p.id !== product.id &&
      !explicitRelated.some((r) => r.id === p.id) &&
      (p.subcategoryId === product.subcategoryId || p.categoryId === product.categoryId)
  );
  const related = [...explicitRelated, ...fallbackRelated].slice(0, 4);

  const explicitCross = data.products.filter(
    (p) => product.crossSellIds.includes(p.id) && p.active && p.id !== product.id
  );
  const fallbackCross = data.products.filter(
    (p) =>
      p.active &&
      p.id !== product.id &&
      p.categoryId !== product.categoryId &&
      !related.some((r) => r.id === p.id) &&
      !explicitCross.some((c) => c.id === p.id)
  );
  const crossSell = [...explicitCross, ...fallbackCross].slice(0, 4);

  const categoryObj = data.categories.find((c) => c.id === product.categoryId);

  const waUrl = buildWhatsappUrl(
    data.settings.whatsappNumber,
    lang === 'tr'
      ? `Merhaba HALİME KESKİN, "${product.title.tr}" (Kod: ${product.sku}, Beden: ${activeSize}) hakkında bilgi almak istiyorum.`
      : `Hello HALİME KESKİN, I would like information about "${product.title.en}" (SKU: ${product.sku}, Size: ${activeSize}).`
  );

  const handleAdd = () => {
    if (isOutOfStock) return;
    addToCart(product, activeColor?.hex || '#1C1917', tLoc(activeColor?.name, lang), activeSize, 1);
  };

  return (
    <div className="bg-[#FAF8F5]">
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-6 md:py-10 pb-28 md:pb-16">
        {/* Breadcrumb */}
        <nav
          aria-label="Konum"
          className="text-[12px] text-[#6E6257] mb-6 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap"
        >
          <button onClick={() => navigate({ view: 'home' })} className="hover:text-[#1C1917]">
            {copy.nav.home}
          </button>
          <ChevronRight className="w-3 h-3 shrink-0" />
          {categoryObj && (
            <>
              <button
                onClick={() => navigate({ view: 'catalog', categorySlug: categoryObj.slug })}
                className="hover:text-[#1C1917]"
              >
                {tLoc(categoryObj.name, lang)}
              </button>
              <ChevronRight className="w-3 h-3 shrink-0" />
            </>
          )}
          <span className="text-[#1C1917] font-medium">{tLoc(product.title, lang)}</span>
        </nav>

        {/* Main Purchase Module */}
        <div className="bg-[#FFFFFF] border border-[#E6DFD5] p-4 sm:p-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Interactive Gallery with Thumbnails + Arrows + Hover Zoom */}
          <div className="lg:col-span-7 flex flex-col-reverse md:flex-row gap-3 md:gap-4">
            {images.length > 1 && (
              <div className="flex md:flex-col gap-2.5 overflow-x-auto md:overflow-y-auto md:w-[88px] md:max-h-[680px] shrink-0 no-scrollbar">
                {images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`w-[68px] md:w-full shrink-0 border-2 transition-all overflow-hidden ${
                      safeImgIdx === idx
                        ? 'border-[#1C1917] opacity-100'
                        : 'border-transparent opacity-65 hover:opacity-100'
                    }`}
                  >
                    <EditorialImage
                      src={img}
                      alt={`${tLoc(product.title, lang)} ${idx + 1}`}
                      aspectClass="aspect-[3/4]"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="relative flex-1 bg-[#F5F1EB] overflow-hidden">
              <div
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = ((e.clientX - rect.left) / rect.width) * 100;
                  const y = ((e.clientY - rect.top) / rect.height) * 100;
                  setHoverOrigin(`${x}% ${y}%`);
                  setIsHoverZoom(true);
                }}
                onMouseLeave={() => setIsHoverZoom(false)}
                onClick={() => setZoomOpen(true)}
                className="relative aspect-[3/4] w-full cursor-zoom-in overflow-hidden"
              >
                <img
                  src={images[safeImgIdx]}
                  alt={tLoc(product.title, lang)}
                  referrerPolicy="no-referrer"
                  style={{
                    transformOrigin: hoverOrigin,
                    transform: isHoverZoom ? 'scale(1.55)' : 'scale(1)',
                  }}
                  className="w-full h-full object-cover object-top transition-transform duration-150 ease-out"
                />

                {discountPct > 0 && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#A3262A] text-white text-[12px] font-semibold tabular-nums">
                    -%{discountPct}
                  </span>
                )}

                <span className="absolute bottom-3 right-3 h-10 w-10 bg-[#FFFFFF]/90 backdrop-blur-xs rounded-full flex items-center justify-center text-[#1C1917] shadow-sm pointer-events-none">
                  <ZoomIn className="w-4 h-4" />
                </span>
              </div>

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      prevImg();
                    }}
                    aria-label="Önceki görsel"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#FFFFFF]/90 shadow flex items-center justify-center text-[#1C1917] hover:bg-white"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      nextImg();
                    }}
                    aria-label="Sonraki görsel"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#FFFFFF]/90 shadow flex items-center justify-center text-[#1C1917] hover:bg-white"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right: Sticky Purchase Panel */}
          <div className="lg:col-span-5 lg:sticky lg:top-[132px] space-y-5">
            <div>
              <div className="flex items-center justify-between gap-4 text-[12px] text-[#7E7267]">
                <span className="font-medium text-[#9C7A3C]">{tLoc(product.subtitle, lang)}</span>
                <span className="font-mono text-[11px]">{product.sku}</span>
              </div>
              <h1 className="mt-1.5 font-display text-[30px] md:text-[38px] font-normal text-[#1C1917] leading-[1.12]">
                {tLoc(product.title, lang)}
              </h1>

              {/* Price + Discount Box */}
              <div className="mt-4 flex items-center flex-wrap gap-3 tabular-nums">
                <span
                  className={`text-[26px] font-semibold ${
                    discountPct > 0 ? 'text-[#A3262A]' : 'text-[#1C1917]'
                  }`}
                >
                  {formatMoney(product.priceTRY, currency, rates, lang)}
                </span>
                {hasDiscount && product.compareAtPriceTRY && (
                  <>
                    <span className="text-[16px] text-[#8E8276] line-through">
                      {formatMoney(product.compareAtPriceTRY, currency, rates, lang)}
                    </span>
                    <span className="px-2 py-0.5 bg-[#A3262A]/10 text-[#A3262A] text-[12px] font-semibold rounded-sm">
                      %{discountPct} {lang === 'tr' ? 'İndirim' : 'Off'}
                    </span>
                  </>
                )}
              </div>
            </div>

            <p className="text-[13.5px] text-[#574335] leading-relaxed whitespace-pre-line">
              {tLoc(product.description, lang)}
            </p>

            {/* Color Selector */}
            {product.colors.length > 0 && (
              <div className="pt-4 border-t border-[#EFEAE2]">
                <div className="text-[12.5px] text-[#6E6257] mb-2.5">
                  {copy.catalog.color}:{' '}
                  <strong className="font-semibold text-[#1C1917]">{tLoc(activeColor?.name, lang)}</strong>
                </div>
                <div className="flex items-center gap-2.5">
                  {product.colors.map((c, idx) => (
                    <button
                      key={c.hex}
                      onClick={() => setSelectedColorIdx(idx)}
                      aria-label={tLoc(c.name, lang)}
                      className={`w-9 h-9 rounded-full border transition-all ${
                        selectedColorIdx === idx
                          ? 'border-[#1C1917] ring-2 ring-[#9C7A3C] ring-offset-2'
                          : 'border-[#CFC5B8] hover:border-[#1C1917]'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Size Selector */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[12.5px] text-[#6E6257]">
                  {copy.catalog.size}: <strong className="font-semibold text-[#1C1917]">{activeSize}</strong>
                </span>
                <button
                  onClick={() => setSizeGuideOpen(true)}
                  className="flex items-center gap-1.5 text-[12px] text-[#574335] underline underline-offset-4 hover:text-[#1C1917]"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  <span>{copy.pdp.sizeGuide}</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((sz) => (
                  <button
                    key={sz}
                    onClick={() => setSelectedSize(sz)}
                    className={`min-h-[42px] min-w-[50px] px-3.5 text-[13px] border rounded-sm transition-colors ${
                      activeSize === sz
                        ? 'border-[#1C1917] bg-[#1C1917] text-white font-medium'
                        : 'border-[#E6DFD5] bg-[#FFFFFF] text-[#1C1917] hover:border-[#1C1917]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
              <p
                className={`mt-2.5 text-[12px] font-medium tabular-nums ${
                  isOutOfStock
                    ? 'text-[#A3262A]'
                    : stockCount <= 3
                      ? 'text-[#9C7A3C]'
                      : 'text-[#2E6B47]'
                }`}
              >
                {activeSize === 'Özel Ölçü'
                  ? copy.pdp.madeToMeasure
                  : isOutOfStock
                    ? copy.pdp.outOfStock
                    : `${copy.pdp.inStock} · ${stockCount} ${copy.pdp.leftInStock}`}
              </p>
            </div>

            {/* Primary Actions */}
            <div className="space-y-2.5 pt-2">
              <div className="flex gap-2.5">
                <button
                  onClick={handleAdd}
                  disabled={isOutOfStock}
                  className="flex-1 min-h-[50px] bg-[#1C1917] text-white text-[13.5px] font-semibold tracking-[0.03em] hover:bg-[#574335] transition-colors disabled:opacity-40 rounded-sm"
                >
                  {isOutOfStock ? copy.pdp.outOfStock : copy.pdp.addToBag}
                </button>
                <button
                  onClick={() => toggleWishlist(product.id)}
                  aria-label="Favori"
                  className="min-h-[50px] min-w-[50px] border border-[#E6DFD5] bg-[#FAF8F5] flex items-center justify-center text-[#1C1917] hover:border-[#1C1917] rounded-sm"
                >
                  <Heart
                    className={`w-5 h-5 ${isWished ? 'fill-[#A3262A] text-[#A3262A]' : ''}`}
                    strokeWidth={1.6}
                  />
                </button>
              </div>

              {product.isCouture && (
                <button
                  onClick={() => navigate({ view: 'couture' })}
                  className="w-full min-h-[44px] border border-[#9C7A3C] text-[#9C7A3C] text-[13px] font-medium hover:bg-[#9C7A3C] hover:text-white transition-colors rounded-sm"
                >
                  {lang === 'tr' ? 'Özel Prova Randevusu Al' : 'Book Private Fitting'}
                </button>
              )}

              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full min-h-[44px] border border-[#E6DFD5] text-[#1C1917] text-[13px] flex items-center justify-center gap-2 hover:border-[#1C1917] transition-colors rounded-sm"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{copy.pdp.askWhatsapp}</span>
              </a>
            </div>

            {/* Shipping & Return Highlights */}
            <div className="bg-[#FAF8F5] border border-[#EFEAE2] p-4 grid grid-cols-1 gap-2.5 text-[12.5px] text-[#574335]">
              <div className="flex items-center gap-2.5">
                <Truck className="w-4 h-4 text-[#9C7A3C] shrink-0" />
                <span>{tLoc(product.deliveryDays, lang)}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <RefreshCw className="w-4 h-4 text-[#9C7A3C] shrink-0" />
                <span>
                  {product.isCouture
                    ? lang === 'tr'
                      ? 'Özel dikim ürünlerde prova ve tadilat desteği sağlanır.'
                      : 'Complimentary fitting adjustments included.'
                    : lang === 'tr'
                      ? '14 gün içinde ücretsiz değişim ve kolay iade.'
                      : '14-day easy returns & size exchanges.'}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#9C7A3C] shrink-0" />
                <span>
                  {lang === 'tr' ? 'Orijinal HALİME KESKİN garantisi ve güvenli ödeme.' : 'Authentic HALİME KESKİN guarantee & secure checkout.'}
                </span>
              </div>
            </div>

            {/* Details Accordions */}
            <div className="divide-y divide-[#EFEAE2] border-y border-[#EFEAE2]">
              {[
                { id: 'fabric', title: copy.pdp.fabric, body: tLoc(product.fabricInfo, lang) },
                { id: 'care', title: copy.pdp.care, body: tLoc(product.careInfo, lang) },
                {
                  id: 'returns',
                  title: copy.pdp.returns,
                  body: product.isCouture
                    ? lang === 'tr'
                      ? 'Kişiye özel dikim couture ve gelinlik tasarımları iade kapsamı dışındadır; prova ve tadilat desteği sağlanır.'
                      : 'Bespoke couture and bridal pieces are final sale; complimentary fitting adjustments apply.'
                    : lang === 'tr'
                      ? 'Teslim tarihinden itibaren 14 gün içinde kullanılmamış ve etiketli ürünlerde iade/değişim talebi oluşturulabilir.'
                      : 'Unworn pieces with intact tags may be returned or exchanged within 14 days of delivery.',
                },
              ].map((item) => (
                <div key={item.id}>
                  <button
                    onClick={() => setOpenAccordion(openAccordion === item.id ? '' : item.id)}
                    className="w-full py-3.5 flex items-center justify-between text-[13px] font-semibold text-[#1C1917]"
                  >
                    <span>{item.title}</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${openAccordion === item.id ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {openAccordion === item.id && (
                    <p className="pb-3.5 text-[13px] text-[#6E6257] leading-relaxed">{item.body}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Similar Products */}
        {related.length > 0 && (
          <section className="mt-14 md:mt-16">
            <h2 className="font-display text-[28px] md:text-[34px] text-[#1C1917] mb-6">
              {copy.pdp.similar}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4 md:gap-5">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} compact />
              ))}
            </div>
          </section>
        )}

        {/* Complete the Look / Cross-sell */}
        {crossSell.length > 0 && (
          <section className="mt-14 md:mt-16 pt-12 border-t border-[#E6DFD5]">
            <h2 className="font-display text-[28px] md:text-[34px] text-[#1C1917] mb-6">
              {lang === 'tr' ? 'Birlikte Keşfedebileceğiniz Ürünler' : 'Complete the Look'}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4 md:gap-5">
              {crossSell.map((item) => (
                <ProductCard key={item.id} product={item} compact />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Add-to-Bag Bar */}
      <div className="md:hidden fixed bottom-[56px] left-0 right-0 z-30 bg-[#FFFFFF]/98 backdrop-blur-md border-t border-[#E6DFD5] px-4 py-2.5 flex items-center gap-3">
        <div className="min-w-0">
          <div className="text-[11px] text-[#6E6257] truncate">{activeSize}</div>
          <div className={`text-[15px] font-semibold tabular-nums ${discountPct > 0 ? 'text-[#A3262A]' : 'text-[#1C1917]'}`}>
            {formatMoney(product.priceTRY, currency, rates, lang)}
          </div>
        </div>
        <button
          onClick={handleAdd}
          disabled={isOutOfStock}
          className="flex-1 min-h-[44px] bg-[#1C1917] text-white text-[13px] font-semibold disabled:opacity-40 rounded-sm"
        >
          {isOutOfStock ? copy.pdp.outOfStock : copy.pdp.addToBag}
        </button>
      </div>

      {/* Fullscreen Zoom Lightbox with Prev/Next */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1C1917]/94 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            onClick={() => setZoomOpen(false)}
            className="absolute top-4 right-4 min-h-[44px] min-w-[44px] text-white flex items-center justify-center"
            aria-label="Kapat"
          >
            <X className="w-6 h-6" />
          </button>
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  prevImg();
                }}
                aria-label="Önceki"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  nextImg();
                }}
                aria-label="Sonraki"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
          <img
            src={images[safeImgIdx]}
            alt={tLoc(product.title, lang)}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-full object-contain"
          />
        </div>
      )}

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 bg-[#1C1917]/50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] max-w-lg w-full p-6 border border-[#E6DFD5]">
            <div className="flex items-center justify-between pb-3 border-b border-[#E6DFD5]">
              <h3 className="font-display text-[24px] text-[#1C1917]">{copy.pdp.sizeGuide}</h3>
              <button onClick={() => setSizeGuideOpen(false)} className="p-2">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-[13px] text-left tabular-nums">
                <thead>
                  <tr className="border-b border-[#E6DFD5] text-[#6E6257]">
                    <th className="py-2 pr-4">Beden</th>
                    <th className="py-2 pr-4">Göğüs (cm)</th>
                    <th className="py-2 pr-4">Bel (cm)</th>
                    <th className="py-2">Basen (cm)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE2]">
                  {[
                    ['34 / XS', '80–83', '62–65', '88–91'],
                    ['36 / S', '84–87', '66–69', '92–95'],
                    ['38 / M', '88–91', '70–73', '96–99'],
                    ['40 / L', '92–96', '74–78', '100–104'],
                    ['42 / XL', '97–101', '79–83', '105–109'],
                    ['44', '102–107', '84–89', '110–115'],
                  ].map(([s, b, w, h]) => (
                    <tr key={s}>
                      <td className="py-2.5 pr-4 font-medium">{s}</td>
                      <td className="py-2.5 pr-4">{b}</td>
                      <td className="py-2.5 pr-4">{w}</td>
                      <td className="py-2.5">{h}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
