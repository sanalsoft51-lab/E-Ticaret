import { useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Instagram,
  Play,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatMoney, tLoc } from '../lib/i18n.ts';
import type { InstagramMediaItem } from '../shared/types.ts';

interface InstagramModalProps {
  items: InstagramMediaItem[];
  activeIndex: number;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export function InstagramModal({
  items,
  activeIndex,
  onClose,
  onNavigate,
}: InstagramModalProps) {
  const { data, lang, currency, navigate } = useStore();
  const item = items[activeIndex];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && items.length > 1) {
        onNavigate((activeIndex - 1 + items.length) % items.length);
      }
      if (e.key === 'ArrowRight' && items.length > 1) {
        onNavigate((activeIndex + 1) % items.length);
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [activeIndex, items.length, onClose, onNavigate]);

  const linkedProducts = useMemo(() => {
    if (!item || !data?.products) return [];
    const byId = new Map(data.products.filter((p) => p.active).map((p) => [p.id, p]));
    return item.linkedProductIds
      .map((id) => byId.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [item, data?.products]);

  if (!item) return null;

  const formattedDate = (() => {
    try {
      return new Date(item.timestamp).toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  })();

  const rates = data?.settings.exchangeRates || { TRY: 1, USD: 0.029, EUR: 0.027 };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C1917]/85 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={item.accountHandle}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[92vh] bg-[#FFFFFF] grid grid-cols-1 lg:grid-cols-12 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={lang === 'tr' ? 'Kapat' : 'Close'}
          className="absolute top-3 right-3 z-20 w-9 h-9 bg-[#FFFFFF]/95 hover:bg-[#1C1917] hover:text-white text-[#1C1917] flex items-center justify-center border border-[#E6DFD5] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => onNavigate((activeIndex - 1 + items.length) % items.length)}
              aria-label={lang === 'tr' ? 'Önceki' : 'Previous'}
              className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-[#FFFFFF]/90 hover:bg-[#FFFFFF] text-[#1C1917] items-center justify-center shadow"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate((activeIndex + 1) % items.length)}
              aria-label={lang === 'tr' ? 'Sonraki' : 'Next'}
              className="hidden sm:flex absolute right-3 lg:right-[42%] top-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-[#FFFFFF]/90 hover:bg-[#FFFFFF] text-[#1C1917] items-center justify-center shadow"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Media Column */}
        <div className="lg:col-span-7 bg-[#141312] flex items-center justify-center max-h-[52vh] lg:max-h-[92vh] overflow-hidden relative">
          {item.mediaType === 'VIDEO' ? (
            <video
              key={item.id}
              src={item.mediaUrl}
              poster={item.thumbnailUrl}
              controls
              playsInline
              preload="metadata"
              className="w-full h-full max-h-[52vh] lg:max-h-[92vh] object-contain bg-[#141312]"
            />
          ) : (
            <img
              src={item.mediaUrl || item.thumbnailUrl}
              alt={item.caption.slice(0, 120) || item.accountHandle}
              referrerPolicy="no-referrer"
              className="w-full h-full max-h-[52vh] lg:max-h-[92vh] object-contain"
            />
          )}
          {item.isReel && (
            <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 bg-[#1C1917]/80 text-white text-[11px] font-medium">
              <Play className="w-3 h-3 fill-current" />
              Reels
            </span>
          )}
        </div>

        {/* Details & Shoppable Links Column */}
        <div className="lg:col-span-5 flex flex-col max-h-[40vh] lg:max-h-[92vh] overflow-y-auto">
          <div className="p-5 border-b border-[#EFEAE2] flex items-center gap-3 pr-14">
            <div className="w-9 h-9 rounded-full bg-[#F5F1EB] border border-[#E6DFD5] flex items-center justify-center text-[#574335] shrink-0">
              <Instagram className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold text-[#1C1917] truncate">
                {item.accountHandle}
              </div>
              {formattedDate && (
                <div className="text-[11.5px] text-[#8E8276]">{formattedDate}</div>
              )}
            </div>
          </div>

          <div className="p-5 space-y-5 flex-1">
            {item.caption && (
              <p className="text-[13.5px] text-[#3D332B] leading-relaxed whitespace-pre-line">
                {item.caption}
              </p>
            )}

            {/* Tagged Real Store Products */}
            {linkedProducts.length > 0 && (
              <div className="pt-4 border-t border-[#EFEAE2] space-y-3">
                <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#574335]">
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'tr' ? 'Bu Görseldeki Ürünler' : 'Shop the Look'}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {linkedProducts.map((prod) => (
                    <div
                      key={prod.id}
                      className="flex items-center gap-3 p-2.5 border border-[#E6DFD5] bg-[#FAF8F5] hover:border-[#9C7A3C] transition-colors"
                    >
                      <img
                        src={prod.images[0]}
                        alt={tLoc(prod.title, lang)}
                        referrerPolicy="no-referrer"
                        className="w-14 h-16 object-cover bg-[#EFEAE2] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[12.5px] font-medium text-[#1C1917] line-clamp-1">
                          {tLoc(prod.title, lang)}
                        </div>
                        <div className="text-[12.5px] font-semibold text-[#574335] mt-0.5 tabular-nums">
                          {formatMoney(prod.priceTRY, currency, rates, lang)}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            navigate({ view: 'product', slug: prod.slug });
                          }}
                          className="mt-1.5 text-[11.5px] font-medium text-[#1C1917] underline underline-offset-4 hover:text-[#9C7A3C]"
                        >
                          {lang === 'tr' ? 'Ürünü İncele' : 'View Product'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="p-5 border-t border-[#EFEAE2] bg-[#FAF8F5] flex flex-wrap gap-2.5">
            <a
              href={item.permalink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-[42px] px-4 bg-[#1C1917] text-white text-[12.5px] font-medium hover:bg-[#574335] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Instagram className="w-4 h-4" />
              <span>{lang === 'tr' ? "Instagram'da Gör" : 'View on Instagram'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            {linkedProducts.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate({ view: 'product', slug: linkedProducts[0].slug });
                }}
                className="min-h-[42px] px-4 border border-[#1C1917] text-[#1C1917] text-[12.5px] font-medium hover:bg-[#1C1917] hover:text-white transition-colors whitespace-nowrap"
              >
                {lang === 'tr' ? 'Alışverişe Başla' : 'Shop Now'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
