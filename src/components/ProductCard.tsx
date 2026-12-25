import { Eye, Heart, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import type { Product } from '../shared/types.ts';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney, tLoc } from '../lib/i18n.ts';

interface ProductCardProps {
  product: Product;
  compact?: boolean;
}

export function ProductCard({ product, compact = false }: ProductCardProps) {
  const {
    data,
    lang,
    currency,
    navigate,
    wishlist,
    toggleWishlist,
    setQuickViewProduct,
    addToCart,
  } = useStore();
  const [imgFailed, setImgFailed] = useState(false);
  const [secondFailed, setSecondFailed] = useState(false);

  const rates = data?.settings.exchangeRates || { TRY: 1, USD: 0.029, EUR: 0.027 };
  const isWished = wishlist.includes(product.id);
  const hasDiscount = Boolean(
    product.compareAtPriceTRY && product.compareAtPriceTRY > product.priceTRY
  );
  const discountPct = hasDiscount && product.compareAtPriceTRY
    ? Math.round(((product.compareAtPriceTRY - product.priceTRY) / product.compareAtPriceTRY) * 100)
    : 0;

  const primaryImg = product.images[0] || '';
  const secondaryImg = product.images[1] || '';
  const showSecondaryOnHover = Boolean(secondaryImg && secondaryImg !== primaryImg && !secondFailed);

  const totalStock = product.variants.reduce((acc, v) => acc + v.stock, 0);
  const isOutOfStock = product.variants.length > 0 && totalStock <= 0;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (product.sizes.length === 1 && !isOutOfStock) {
      const c = product.colors[0];
      addToCart(product, c?.hex || '#1C1917', tLoc(c?.name, lang), product.sizes[0], 1);
    } else {
      setQuickViewProduct(product);
    }
  };

  return (
    <article className="group flex flex-col h-full bg-[#FFFFFF] border border-[#EFEAE2] hover:border-[#D5C9B9] transition-all duration-300 hover:shadow-[0_12px_30px_-14px_rgba(28,25,23,0.18)]">
      {/* Image Stage */}
      <div className="relative overflow-hidden bg-[#F5F1EB] aspect-[3/4]">
        <button
          onClick={() => navigate({ view: 'product', slug: product.slug })}
          className="block w-full h-full text-left relative"
          aria-label={tLoc(product.title, lang)}
        >
          {primaryImg && !imgFailed ? (
            <>
              <img
                src={primaryImg}
                alt={tLoc(product.title, lang)}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() => setImgFailed(true)}
                className={`h-full w-full object-cover object-top transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  showSecondaryOnHover
                    ? 'group-hover:opacity-0 group-hover:scale-[1.03]'
                    : 'group-hover:scale-[1.04]'
                }`}
              />
              {showSecondaryOnHover && (
                <img
                  src={secondaryImg}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() => setSecondFailed(true)}
                  className="absolute inset-0 h-full w-full object-cover object-top opacity-0 scale-[1.02] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 group-hover:scale-100"
                />
              )}
            </>
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center bg-[#F3EDE4] text-[#6E6257] p-4 text-center">
              <span className="font-display text-lg tracking-[0.18em]">HK</span>
              <span className="mt-1 text-[11px] line-clamp-2">{tLoc(product.title, lang)}</span>
            </div>
          )}
        </button>

        {/* Compact Top-Left Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 pointer-events-none">
          {discountPct > 0 && (
            <span className="px-2 py-0.5 bg-[#A3262A] text-white text-[11px] font-semibold tracking-[0.02em] tabular-nums w-fit">
              -%{discountPct}
            </span>
          )}
          {product.isNew && discountPct === 0 && (
            <span className="px-2 py-0.5 bg-[#1C1917] text-[#FAF8F5] text-[10.5px] font-medium tracking-[0.04em] w-fit">
              {lang === 'tr' ? 'YENİ' : 'NEW'}
            </span>
          )}
          {product.isCouture && (
            <span className="px-2 py-0.5 bg-[#9C7A3C] text-white text-[10.5px] font-medium tracking-[0.04em] w-fit">
              COUTURE
            </span>
          )}
          {isOutOfStock && (
            <span className="px-2 py-0.5 bg-[#6E6257] text-white text-[10.5px] font-medium w-fit">
              {lang === 'tr' ? 'TÜKENDİ' : 'SOLD OUT'}
            </span>
          )}
        </div>

        {/* Wishlist Heart Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={isWished ? 'Favorilerden çıkar' : 'Favorilere ekle'}
          className="absolute top-2.5 right-2.5 h-9 w-9 rounded-full bg-[#FFFFFF]/92 backdrop-blur-xs shadow-sm flex items-center justify-center text-[#1C1917] hover:scale-105 active:scale-95 transition-transform"
        >
          <Heart
            className={`w-[17px] h-[17px] transition-colors ${
              isWished ? 'fill-[#A3262A] text-[#A3262A]' : ''
            }`}
            strokeWidth={1.6}
          />
        </button>

        {/* Desktop Hover Action Strip (Quick View + Add) */}
        <div className="hidden md:grid grid-cols-2 absolute bottom-0 inset-x-0 bg-[#FFFFFF]/95 backdrop-blur-sm border-t border-[#E6DFD5] opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-250">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setQuickViewProduct(product);
            }}
            className="h-10 text-[11.5px] font-medium text-[#1C1917] hover:bg-[#F5F1EB] flex items-center justify-center gap-1.5 border-r border-[#E6DFD5] transition-colors"
          >
            <Eye className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>{lang === 'tr' ? 'İncele' : 'Quick View'}</span>
          </button>
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleQuickAdd}
            className="h-10 text-[11.5px] font-medium text-[#1C1917] hover:bg-[#1C1917] hover:text-white disabled:opacity-40 flex items-center justify-center gap-1.5 transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>{lang === 'tr' ? 'Sepete Ekle' : 'Add to Bag'}</span>
          </button>
        </div>
      </div>

      {/* Clean Structured Product Details */}
      <div className={`flex flex-col flex-1 ${compact ? 'p-3 gap-1.5' : 'p-3.5 md:p-4 gap-2'}`}>
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#7E7267]">
          <span className="truncate font-medium">
            {tLoc(product.subtitle, lang) || 'HALİME KESKİN'}
          </span>
          {product.colors.length > 0 && (
            <div className="flex items-center gap-1 shrink-0" aria-label="Renk seçenekleri">
              {product.colors.slice(0, 4).map((c) => (
                <span
                  key={c.hex}
                  className="w-2.5 h-2.5 rounded-full border border-[#CFC5B8]"
                  style={{ backgroundColor: c.hex }}
                  title={tLoc(c.name, lang)}
                />
              ))}
              {product.colors.length > 4 && (
                <span className="text-[10px] text-[#7E7267]">+{product.colors.length - 4}</span>
              )}
            </div>
          )}
        </div>

        <button
          onClick={() => navigate({ view: 'product', slug: product.slug })}
          className="text-left text-[13.5px] md:text-[14px] font-medium text-[#1C1917] hover:text-[#9C7A3C] transition-colors line-clamp-2 leading-snug"
        >
          {tLoc(product.title, lang)}
        </button>

        {/* Price Row */}
        <div className="mt-auto pt-1.5 flex items-baseline flex-wrap gap-x-2 gap-y-0.5 tabular-nums">
          <span
            className={`text-[15px] md:text-[16px] font-semibold ${
              discountPct > 0 ? 'text-[#A3262A]' : 'text-[#1C1917]'
            }`}
          >
            {formatMoney(product.priceTRY, currency, rates, lang)}
          </span>
          {hasDiscount && product.compareAtPriceTRY && (
            <span className="text-[12px] text-[#8E8276] line-through">
              {formatMoney(product.compareAtPriceTRY, currency, rates, lang)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
