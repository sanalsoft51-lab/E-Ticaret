import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext.tsx';
import { UI_COPY, formatMoney, tLoc } from '../lib/i18n.ts';
import { EditorialImage } from './IconsAndMedia.tsx';

export function CartDrawer() {
  const {
    data,
    lang,
    currency,
    cart,
    bagOpen,
    setBagOpen,
    updateCartQty,
    removeFromCart,
    navigate,
    quickViewProduct,
    setQuickViewProduct,
    addToCart,
  } = useStore();
  const [qvSize, setQvSize] = useState('');
  const [qvColorIdx, setQvColorIdx] = useState(0);

  const qvProductId = quickViewProduct?.id || '';
  useEffect(() => {
    setQvSize('');
    setQvColorIdx(0);
  }, [qvProductId]);

  const copy = UI_COPY[lang];
  const rates = data?.settings.exchangeRates || { TRY: 1, USD: 0.029, EUR: 0.027 };
  const subtotalTRY = cart.reduce((acc, item) => acc + item.unitPriceTRY * item.qty, 0);

  const qvColor = quickViewProduct?.colors[qvColorIdx] || quickViewProduct?.colors[0];
  const qvActiveSize = qvSize || quickViewProduct?.sizes[0] || 'Standart';
  const qvVariant = quickViewProduct?.variants.find(
    (v) => v.size === qvActiveSize && v.colorHex.toLowerCase() === (qvColor?.hex || '').toLowerCase()
  ) || quickViewProduct?.variants.find((v) => v.size === qvActiveSize);
  const qvOutOfStock = qvActiveSize === 'Özel Ölçü' ? false : (qvVariant ? qvVariant.stock <= 0 : false);

  return (
    <>
      {/* Shopping Bag Slide-Over Drawer */}
      {bagOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-[#141312]/45 backdrop-blur-[2px]"
            onClick={() => setBagOpen(false)}
          />
          <div className="relative w-full max-w-[440px] h-full bg-[#FAF9F7] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-5 md:px-6 h-[64px] border-b border-[#E5DFD6] shrink-0">
              <h2 className="font-display text-[24px] text-[#141312]">
                {copy.bag.title} ({cart.reduce((a, b) => a + b.qty, 0)})
              </h2>
              <button
                onClick={() => setBagOpen(false)}
                aria-label="Sepeti kapat"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
                <p className="text-[15px] text-[#66605A]">{copy.bag.empty}</p>
                <button
                  onClick={() => {
                    setBagOpen(false);
                    navigate({ view: 'catalog' });
                  }}
                  className="mt-6 min-h-[48px] px-7 bg-[#141312] text-[#FAF9F7] text-[13px]"
                >
                  {copy.bag.continueShopping}
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-5 md:px-6 py-4 divide-y divide-[#E5DFD6]">
                  {cart.map((item) => (
                    <div key={item.key} className="py-4 flex gap-4">
                      <button
                        onClick={() => {
                          setBagOpen(false);
                          navigate({ view: 'product', slug: item.slug });
                        }}
                        className="w-20 h-26 shrink-0"
                      >
                        <EditorialImage src={item.image} alt={item.title} aspectClass="aspect-[3/4]" />
                      </button>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-[14px] font-medium text-[#141312] line-clamp-1">
                              {item.title}
                            </h3>
                            <button
                              onClick={() => removeFromCart(item.key)}
                              aria-label={copy.bag.remove}
                              className="text-[#8A837B] hover:text-[#141312] p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="text-[12px] text-[#66605A] mt-0.5">
                            {item.colorName} · {item.size}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3">
                          <div className="flex items-center border border-[#DDD6CA] bg-[#FFFFFF]">
                            <button
                              onClick={() => updateCartQty(item.key, item.qty - 1)}
                              aria-label="Azalt"
                              className="w-8 h-8 flex items-center justify-center text-[#141312]"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center text-[13px] tabular-nums">{item.qty}</span>
                            <button
                              onClick={() => updateCartQty(item.key, item.qty + 1)}
                              aria-label="Artır"
                              className="w-8 h-8 flex items-center justify-center text-[#141312]"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="text-[14px] font-medium text-[#141312] tabular-nums">
                            {formatMoney(item.unitPriceTRY * item.qty, currency, rates, lang)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#E5DFD6] bg-[#FFFFFF] p-5 md:p-6 space-y-4 pb-safe">
                  <div className="flex items-center justify-between text-[15px]">
                    <span className="text-[#66605A]">{copy.bag.subtotal}</span>
                    <strong className="font-medium text-[#141312] tabular-nums">
                      {formatMoney(subtotalTRY, currency, rates, lang)}
                    </strong>
                  </div>
                  <p className="text-[12px] text-[#66605A]">{copy.bag.freeShipTR}</p>
                  <button
                    onClick={() => {
                      setBagOpen(false);
                      navigate({ view: 'checkout' });
                    }}
                    className="w-full min-h-[50px] bg-[#141312] text-[#FAF9F7] text-[13px] font-medium tracking-[0.04em] hover:bg-[#2C2A28]"
                  >
                    {copy.bag.checkout}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Quick View Modal */}
      {quickViewProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-[#141312]/50 backdrop-blur-[2px]"
            onClick={() => setQuickViewProduct(null)}
          />
          <div className="relative bg-[#FAF9F7] max-w-3xl w-full grid grid-cols-1 md:grid-cols-2 border border-[#E5DFD6] shadow-2xl overflow-hidden max-h-[90vh]">
            <button
              onClick={() => setQuickViewProduct(null)}
              aria-label="Kapat"
              className="absolute top-3 right-3 z-10 min-h-[40px] min-w-[40px] bg-[#FAF9F7]/90 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
            <EditorialImage
              src={quickViewProduct.images[0]}
              alt={tLoc(quickViewProduct.title, lang)}
              aspectClass="aspect-[3/4]"
              className="hidden md:block"
            />
            <div className="p-6 md:p-8 flex flex-col justify-between overflow-y-auto">
              <div className="space-y-4">
                <div className="text-[11px] text-[#66605A]">{tLoc(quickViewProduct.subtitle, lang)}</div>
                <h3 className="font-display text-[28px] text-[#141312] leading-tight">
                  {tLoc(quickViewProduct.title, lang)}
                </h3>
                <div className="text-[18px] tabular-nums text-[#141312]">
                  {formatMoney(quickViewProduct.priceTRY, currency, rates, lang)}
                </div>
                <p className="text-[13px] text-[#4E4943] leading-relaxed line-clamp-4 whitespace-pre-line">
                  {tLoc(quickViewProduct.description, lang)}
                </p>

                <div>
                  <div className="text-[12px] text-[#66605A] mb-2">{copy.catalog.color}</div>
                  <div className="flex gap-2">
                    {quickViewProduct.colors.map((c, idx) => (
                      <button
                        key={c.hex}
                        onClick={() => setQvColorIdx(idx)}
                        className={`w-7 h-7 rounded-full border ${
                          qvColorIdx === idx ? 'border-[#141312] ring-2 ring-[#8A6D3B] ring-offset-1' : 'border-[#CFC7BB]'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={tLoc(c.name, lang)}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[12px] text-[#66605A] mb-2">{copy.catalog.size}</div>
                  <div className="flex flex-wrap gap-2">
                    {quickViewProduct.sizes.map((sz) => {
                      const active = (qvSize || quickViewProduct.sizes[0]) === sz;
                      return (
                        <button
                          key={sz}
                          onClick={() => setQvSize(sz)}
                          className={`min-h-[38px] px-3 text-[12px] border ${
                            active ? 'border-[#141312] bg-[#141312] text-[#FAF9F7]' : 'border-[#DDD6CA]'
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-6 space-y-2.5">
                <button
                  disabled={qvOutOfStock}
                  onClick={() => {
                    if (qvOutOfStock) return;
                    addToCart(
                      quickViewProduct,
                      qvColor?.hex || '#141312',
                      tLoc(qvColor?.name, lang),
                      qvActiveSize,
                      1
                    );
                    setQuickViewProduct(null);
                  }}
                  className="w-full min-h-[48px] bg-[#141312] text-[#FAF9F7] text-[13px] disabled:opacity-40"
                >
                  {qvOutOfStock ? copy.pdp.outOfStock : copy.pdp.addToBag}
                </button>
                <button
                  onClick={() => {
                    const slug = quickViewProduct.slug;
                    setQuickViewProduct(null);
                    navigate({ view: 'product', slug });
                  }}
                  className="w-full min-h-[42px] border border-[#DDD6CA] text-[12px] text-[#141312]"
                >
                  {lang === 'tr' ? 'Ürün Detayına Git' : 'View Full Details'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
