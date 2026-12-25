import { useState } from 'react';
import { CheckCircle2, Info, Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { PAYMENT_METHOD_LABELS, formatExactMoney, formatMoney, tLoc } from '../lib/i18n.ts';
import { apiRequest } from '../lib/api.ts';
import type { Order, PaymentMethod } from '../shared/types.ts';
import { EditorialImage } from './IconsAndMedia.tsx';

export function CheckoutView() {
  const { data, lang, currency, cart, clearCart, authToken, user, navigate, showToast } = useStore();
  const [zoneCode, setZoneCode] = useState('TR');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank_transfer');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountTRY: number } | null>(null);
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [confirmTestMode, setConfirmTestMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const [address, setAddress] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    city: '',
    district: '',
    addressLine: '',
    postalCode: '',
    invoiceType: 'individual' as 'individual' | 'corporate',
    companyName: '',
    taxOffice: '',
    taxNumber: '',
  });
  const [notes, setNotes] = useState('');

  if (!data) return null;

  const rates = data.settings.exchangeRates;
  const cardGatewayReady = data.providers.iyzico || data.providers.stripe || data.providers.paytr;
  const activeZone =
    data.shippingZones.find((z) => z.code === zoneCode) || data.shippingZones[0];

  const subtotalTRY = cart.reduce((acc, item) => acc + item.unitPriceTRY * item.qty, 0);
  const discountTRY = appliedCoupon?.discountTRY || 0;
  let shippingTRY =
    activeZone.freeThresholdTRY > 0 && subtotalTRY - discountTRY >= activeZone.freeThresholdTRY
      ? 0
      : activeZone.rateTRY;
  if ((paymentMethod === 'cash_on_delivery' || paymentMethod === 'card_on_delivery') && zoneCode === 'TR') {
    shippingTRY += data.settings.cashOnDeliveryFeeTRY;
  }
  const totalTRY = Math.max(0, subtotalTRY - discountTRY + shippingTRY);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const res = await apiRequest<{ code: string; discountTRY: number }>('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponInput.trim(), subtotalTRY }),
      });
      setAppliedCoupon({ code: res.code, discountTRY: res.discountTRY });
      showToast(lang === 'tr' ? `Kupon uygulandı: ${res.code}` : `Coupon applied: ${res.code}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Geçersiz kupon.', 'error');
      setAppliedCoupon(null);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!legalAccepted) {
      showToast(
        lang === 'tr'
          ? 'Lütfen ön bilgilendirme ve mesafeli satış sözleşmesini onaylayın.'
          : 'Please accept the legal agreements to continue.',
        'error'
      );
      return;
    }
    if (paymentMethod === 'card_virtual_pos' && !cardGatewayReady && !confirmTestMode) {
      showToast(
        lang === 'tr'
          ? 'Canlı sanal POS anahtarı tanımlı değil. Havale/EFT, Kapıda Ödeme seçebilir veya test modunu onaylayabilirsiniz.'
          : 'Live card gateway keys are not configured. Choose bank transfer, cash on delivery, or confirm test mode.',
        'error'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: Order }>(
        '/api/orders',
        {
          method: 'POST',
          body: JSON.stringify({
            items: cart.map((item) => ({
              productId: item.productId,
              colorHex: item.colorHex,
              colorName: item.colorName,
              size: item.size,
              qty: item.qty,
            })),
            currency,
            couponCode: appliedCoupon?.code,
            shippingZoneCode: zoneCode,
            paymentMethod,
            confirmTestPayment: confirmTestMode,
            address: { ...address, countryCode: zoneCode },
            notes,
            legalAccepted,
          }),
        },
        authToken
      );
      setCompletedOrder(res.order);
      clearCart();
      showToast(
        lang === 'tr' ? 'Siparişiniz başarıyla oluşturuldu.' : 'Order created successfully.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sipariş oluşturulamadı.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (completedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-5 py-16 md:py-24">
        <div className="border border-[#E5DFD6] bg-[#FFFFFF] p-7 md:p-10 space-y-6">
          <div className="text-center">
            <CheckCircle2 className="w-11 h-11 text-[#141312] mx-auto" strokeWidth={1.4} />
            <h1 className="mt-4 font-display text-[34px] text-[#141312]">
              {lang === 'tr' ? 'Siparişiniz Alındı' : 'Order Confirmed'}
            </h1>
            <p className="mt-1 text-[14px] text-[#66605A]">
              {lang === 'tr' ? 'Sipariş Numaranız: ' : 'Order Number: '}
              <strong className="font-mono text-[#141312]">{completedOrder.orderNumber}</strong>
            </p>
          </div>

          <div className="border-y border-[#E5DFD6] py-5 space-y-2 text-[13px]">
            <div className="flex justify-between">
              <span className="text-[#66605A]">{lang === 'tr' ? 'Fatura Düzenleyen' : 'Invoice Issuer'}</span>
              <span className="text-[#141312]">{completedOrder.invoiceIssuer}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#66605A]">{lang === 'tr' ? 'Ödeme Yöntemi' : 'Payment Method'}</span>
              <span>{tLoc(PAYMENT_METHOD_LABELS[completedOrder.paymentMethod], lang)}</span>
            </div>
            <div className="flex justify-between font-medium text-[15px] pt-2">
              <span>{lang === 'tr' ? 'Toplam Tutar' : 'Total'}</span>
              <span className="tabular-nums">
                {formatExactMoney(completedOrder.total, completedOrder.currency, lang)}
              </span>
            </div>
          </div>

          {completedOrder.paymentMethod === 'bank_transfer' && (
            <div className="bg-[#F2EFEA] p-5 space-y-2 text-[13px]">
              <div className="font-medium text-[#141312]">
                {lang === 'tr' ? 'Havale / EFT Hesap Bilgileri' : 'Bank Wire Details'}
              </div>
              <p className="text-[#4E4943]">
                {lang === 'tr'
                  ? `Lütfen açıklama kısmına ${completedOrder.orderNumber} sipariş numarasını yazınız.`
                  : `Please include reference ${completedOrder.orderNumber} in your transfer note.`}
              </p>
              {data.settings.bankAccounts.map((acc) => (
                <div key={acc.id} className="pt-2 border-t border-[#DDD6CA] text-[12px] space-y-0.5">
                  <div className="font-medium">{acc.bankName} ({acc.currency})</div>
                  <div>{acc.accountHolder}</div>
                  <div className="font-mono">{acc.iban}</div>
                </div>
              ))}
            </div>
          )}

          {completedOrder.paymentStatus === 'test_paid' && (
            <div className="bg-[#F2EFEA] p-4 text-[12px] text-[#4E4943]">
              {lang === 'tr'
                ? 'Not: Bu sipariş canlı sanal POS anahtarı tanımlı olmadığından açıkça işaretlenmiş test simülasyon moduyla kaydedilmiştir. Gerçek kart çekimi yapılmamıştır.'
                : 'Note: Recorded in labeled test simulation mode because live gateway keys are not yet configured. No real card was charged.'}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => navigate({ view: 'home' })}
              className="flex-1 min-h-[48px] bg-[#141312] text-[#FAF9F7] text-[13px]"
            >
              {lang === 'tr' ? 'Mağazaya Dön' : 'Back to Store'}
            </button>
            <button
              onClick={() => navigate({ view: 'account' })}
              className="flex-1 min-h-[48px] border border-[#DDD6CA] text-[13px] text-[#141312]"
            >
              {lang === 'tr' ? 'Sipariş Takibi' : 'Track Order'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-5 py-24 text-center">
        <h1 className="font-display text-[32px] text-[#141312]">
          {lang === 'tr' ? 'Sepetiniz boş' : 'Your bag is empty'}
        </h1>
        <button
          onClick={() => navigate({ view: 'catalog' })}
          className="mt-6 min-h-[48px] px-7 bg-[#141312] text-[#FAF9F7] text-[13px]"
        >
          {lang === 'tr' ? 'Alışverişe Başla' : 'Explore Collection'}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-8 md:py-14">
      <div className="pb-6 border-b border-[#E5DFD6] flex items-center justify-between">
        <div>
          <h1 className="font-display text-[32px] md:text-[42px] text-[#141312]">
            {lang === 'tr' ? 'Güvenli Ödeme' : 'Secure Checkout'}
          </h1>
          <p className="text-[12px] text-[#66605A] mt-1">
            {user
              ? `${lang === 'tr' ? 'Üye olarak devam ediliyor' : 'Signed in as'}: ${user.email}`
              : lang === 'tr'
                ? 'Üye olmadan hızlı alışveriş yapabilirsiniz.'
                : 'Guest checkout enabled — no account required.'}
          </p>
        </div>
        <Lock className="w-5 h-5 text-[#66605A]" />
      </div>

      <form onSubmit={handlePlaceOrder} className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Address & Payment */}
        <div className="lg:col-span-7 space-y-8">
          <div className="space-y-4">
            <h2 className="font-display text-[24px] text-[#141312]">
              1. {lang === 'tr' ? 'Teslimat & Fatura Bilgileri' : 'Delivery & Billing Details'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                required
                placeholder={lang === 'tr' ? 'Ad Soyad *' : 'Full Name *'}
                value={address.fullName}
                onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                className="min-h-[46px] px-3.5 border border-[#DDD6CA] bg-[#FFFFFF] text-[14px] outline-none focus:border-[#141312]"
              />
              <input
                required
                type="email"
                placeholder={lang === 'tr' ? 'E-posta *' : 'Email *'}
                value={address.email}
                onChange={(e) => setAddress({ ...address, email: e.target.value })}
                className="min-h-[46px] px-3.5 border border-[#DDD6CA] bg-[#FFFFFF] text-[14px] outline-none focus:border-[#141312]"
              />
              <input
                required
                placeholder={lang === 'tr' ? 'Telefon *' : 'Phone *'}
                value={address.phone}
                onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                className="min-h-[46px] px-3.5 border border-[#DDD6CA] bg-[#FFFFFF] text-[14px] outline-none focus:border-[#141312]"
              />
              <select
                value={zoneCode}
                onChange={(e) => setZoneCode(e.target.value)}
                className="min-h-[46px] px-3.5 border border-[#DDD6CA] bg-[#FFFFFF] text-[14px] outline-none focus:border-[#141312]"
              >
                {data.shippingZones.map((z) => (
                  <option key={z.id} value={z.code}>
                    {tLoc(z.name, lang)}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder={lang === 'tr' ? 'Şehir *' : 'City *'}
                value={address.city}
                onChange={(e) => setAddress({ ...address, city: e.target.value })}
                className="min-h-[46px] px-3.5 border border-[#DDD6CA] bg-[#FFFFFF] text-[14px] outline-none focus:border-[#141312]"
              />
              <input
                placeholder={lang === 'tr' ? 'İlçe / Bölge' : 'District / State'}
                value={address.district}
                onChange={(e) => setAddress({ ...address, district: e.target.value })}
                className="min-h-[46px] px-3.5 border border-[#DDD6CA] bg-[#FFFFFF] text-[14px] outline-none focus:border-[#141312]"
              />
            </div>
            <textarea
              required
              rows={2}
              placeholder={lang === 'tr' ? 'Açık Teslimat Adresi *' : 'Full Street Address *'}
              value={address.addressLine}
              onChange={(e) => setAddress({ ...address, addressLine: e.target.value })}
              className="w-full p-3.5 border border-[#DDD6CA] bg-[#FFFFFF] text-[14px] outline-none focus:border-[#141312]"
            />
            <div className="flex items-center gap-6 text-[13px] pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  checked={address.invoiceType === 'individual'}
                  onChange={() => setAddress({ ...address, invoiceType: 'individual' })}
                  className="accent-[#141312]"
                />
                <span>{lang === 'tr' ? 'Bireysel Fatura' : 'Individual Invoice'}</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  checked={address.invoiceType === 'corporate'}
                  onChange={() => setAddress({ ...address, invoiceType: 'corporate' })}
                  className="accent-[#141312]"
                />
                <span>{lang === 'tr' ? 'Kurumsal Fatura' : 'Corporate Invoice'}</span>
              </label>
            </div>
            {address.invoiceType === 'corporate' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  placeholder={lang === 'tr' ? 'Şirket Unvanı' : 'Company Name'}
                  value={address.companyName}
                  onChange={(e) => setAddress({ ...address, companyName: e.target.value })}
                  className="min-h-[44px] px-3 border border-[#DDD6CA] bg-[#FFFFFF] text-[13px]"
                />
                <input
                  placeholder={lang === 'tr' ? 'Vergi Dairesi' : 'Tax Office'}
                  value={address.taxOffice}
                  onChange={(e) => setAddress({ ...address, taxOffice: e.target.value })}
                  className="min-h-[44px] px-3 border border-[#DDD6CA] bg-[#FFFFFF] text-[13px]"
                />
                <input
                  placeholder={lang === 'tr' ? 'Vergi Numarası' : 'Tax Number'}
                  value={address.taxNumber}
                  onChange={(e) => setAddress({ ...address, taxNumber: e.target.value })}
                  className="min-h-[44px] px-3 border border-[#DDD6CA] bg-[#FFFFFF] text-[13px]"
                />
              </div>
            )}
            <p className="text-[12px] text-[#66605A]">
              {tLoc(activeZone.estimatedDays, lang)} · {tLoc(activeZone.taxNote, lang)} ·{' '}
              {tLoc(activeZone.customsNote, lang)}
            </p>
          </div>

          <div className="space-y-4 pt-6 border-t border-[#E5DFD6]">
            <h2 className="font-display text-[24px] text-[#141312]">
              2. {lang === 'tr' ? 'Ödeme Yöntemi' : 'Payment Method'}
            </h2>
            <div className="space-y-2.5">
              {(['bank_transfer', 'cash_on_delivery', 'card_on_delivery', 'card_virtual_pos'] as PaymentMethod[]).map(
                (m) => {
                  const disabledIntlCOD = (m === 'cash_on_delivery' || m === 'card_on_delivery') && zoneCode !== 'TR';
                  return (
                    <label
                      key={m}
                      className={`flex items-start gap-3 p-4 border cursor-pointer transition-colors ${
                        disabledIntlCOD
                          ? 'opacity-45 cursor-not-allowed border-[#E5DFD6]'
                          : paymentMethod === m
                            ? 'border-[#141312] bg-[#FFFFFF]'
                            : 'border-[#E5DFD6] bg-[#FAF9F7] hover:border-[#B5ACA0]'
                      }`}
                    >
                      <input
                        type="radio"
                        disabled={disabledIntlCOD}
                        checked={paymentMethod === m}
                        onChange={() => setPaymentMethod(m)}
                        className="mt-1 accent-[#141312]"
                      />
                      <div className="text-[13px] flex-1">
                        <div className="font-medium text-[#141312]">
                          {tLoc(PAYMENT_METHOD_LABELS[m], lang)}
                        </div>
                        {m === 'bank_transfer' && (
                          <div className="text-[#66605A] mt-0.5">
                            {lang === 'tr'
                              ? 'TRY / USD / EUR kurumsal hesaplarımıza havale veya EFT.'
                              : 'Direct bank transfer to our corporate accounts.'}
                          </div>
                        )}
                        {(m === 'cash_on_delivery' || m === 'card_on_delivery') && (
                          <div className="text-[#66605A] mt-0.5 tabular-nums">
                            {lang === 'tr'
                              ? `Yalnızca Türkiye içi (+${formatMoney(data.settings.cashOnDeliveryFeeTRY, currency, rates, lang)})`
                              : 'Available within Türkiye only.'}
                          </div>
                        )}
                      </div>
                    </label>
                  );
                }
              )}
            </div>

            {paymentMethod === 'card_virtual_pos' && !cardGatewayReady && (
              <div className="border border-[#8A6D3B]/40 bg-[#F2EFEA] p-4 text-[13px] space-y-2.5">
                <div className="flex items-start gap-2 text-[#141312] font-medium">
                  <Info className="w-4 h-4 mt-0.5 text-[#8A6D3B] shrink-0" />
                  <span>
                    {lang === 'tr'
                      ? 'Canlı Sanal POS API Anahtarları Henüz Yapılandırılmadı'
                      : 'Live Card Gateway Keys Not Configured'}
                  </span>
                </div>
                <p className="text-[12px] text-[#4E4943] leading-relaxed">
                  {lang === 'tr'
                    ? 'Kredi kartı bilgileri hiçbir şekilde sistemimizde saklanmaz. Canlı tahsilat için sunucu ayarlarına Iyzico, Stripe veya PayTR anahtarları eklenmelidir. İsterseniz Havale/EFT seçebilir ya da yalnızca geliştirme testi olarak onaylayabilirsiniz.'
                    : 'Card numbers are never stored on our servers. Add live Iyzico, Stripe, or PayTR keys to enable real charges. You may use bank transfer or explicitly confirm a test-mode order.'}
                </p>
                <label className="flex items-center gap-2 text-[12px] cursor-pointer text-[#141312]">
                  <input
                    type="checkbox"
                    checked={confirmTestMode}
                    onChange={(e) => setConfirmTestMode(e.target.checked)}
                    className="accent-[#141312]"
                  />
                  <span>
                    {lang === 'tr'
                      ? 'Gerçek çekim yapmadan test simülasyon siparişi olarak kaydetmeyi onaylıyorum.'
                      : 'Confirm recording as a labeled test-mode order without charging a real card.'}
                  </span>
                </label>
              </div>
            )}

            <textarea
              rows={2}
              placeholder={lang === 'tr' ? 'Sipariş notu (opsiyonel)' : 'Order notes (optional)'}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3.5 border border-[#DDD6CA] bg-[#FFFFFF] text-[13px] outline-none focus:border-[#141312]"
            />

            <label className="flex items-start gap-2.5 text-[12px] text-[#4E4943] cursor-pointer pt-2">
              <input
                type="checkbox"
                checked={legalAccepted}
                onChange={(e) => setLegalAccepted(e.target.checked)}
                className="mt-0.5 accent-[#141312]"
              />
              <span>
                {lang === 'tr'
                  ? `Satıcı ${data.settings.legalCompanyName} tarafından sunulan Ön Bilgilendirme Formu, Mesafeli Satış Sözleşmesi ve KVKK Aydınlatma Metni'ni okudum, onaylıyorum.`
                  : `I agree to the Pre-Information Form, Distance Sales Agreement, and KVKK notice provided by ${data.settings.legalCompanyName}.`}
              </span>
            </label>
          </div>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5">
          <div className="border border-[#E5DFD6] bg-[#FFFFFF] p-6 md:p-7 space-y-5 lg:sticky lg:top-24">
            <h2 className="font-display text-[24px] text-[#141312]">
              {lang === 'tr' ? 'Sipariş Özeti' : 'Order Summary'}
            </h2>
            <div className="divide-y divide-[#EAE5DC] max-h-[300px] overflow-y-auto">
              {cart.map((item) => (
                <div key={item.key} className="py-3 flex gap-3 text-[13px]">
                  <EditorialImage src={item.image} alt={item.title} className="w-14 h-18 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-[#141312] font-medium truncate">{item.title}</div>
                    <div className="text-[12px] text-[#66605A]">
                      {item.colorName} · {item.size} · ×{item.qty}
                    </div>
                  </div>
                  <div className="tabular-nums text-[#141312] shrink-0">
                    {formatMoney(item.unitPriceTRY * item.qty, currency, rates, lang)}
                  </div>
                </div>
              ))}
            </div>

            {/* Coupon */}
            <div className="flex gap-2 pt-2 border-t border-[#E5DFD6]">
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder={lang === 'tr' ? 'İndirim kodu (örn: HK10)' : 'Coupon code (e.g., HK10)'}
                className="flex-1 min-h-[42px] px-3 border border-[#DDD6CA] text-[13px] uppercase outline-none"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="min-h-[42px] px-4 border border-[#141312] text-[12px] hover:bg-[#141312] hover:text-[#FAF9F7]"
              >
                {lang === 'tr' ? 'Uygula' : 'Apply'}
              </button>
            </div>

            <div className="space-y-2 text-[13px] pt-2 border-t border-[#E5DFD6] tabular-nums">
              <div className="flex justify-between text-[#66605A]">
                <span>{lang === 'tr' ? 'Ara Toplam' : 'Subtotal'}</span>
                <span>{formatMoney(subtotalTRY, currency, rates, lang)}</span>
              </div>
              {discountTRY > 0 && (
                <div className="flex justify-between text-[#8A6D3B]">
                  <span>
                    {lang === 'tr' ? 'İndirim' : 'Discount'} ({appliedCoupon?.code})
                  </span>
                  <span>-{formatMoney(discountTRY, currency, rates, lang)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#66605A]">
                <span>{lang === 'tr' ? 'Kargo' : 'Shipping'}</span>
                <span>
                  {shippingTRY === 0
                    ? lang === 'tr'
                      ? 'Ücretsiz'
                      : 'Free'
                    : formatMoney(shippingTRY, currency, rates, lang)}
                </span>
              </div>
              <div className="flex justify-between text-[17px] font-medium text-[#141312] pt-3 border-t border-[#E5DFD6]">
                <span>{lang === 'tr' ? 'Toplam' : 'Total'}</span>
                <span>{formatMoney(totalTRY, currency, rates, lang)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[52px] bg-[#141312] text-[#FAF9F7] text-[13px] font-medium tracking-[0.04em] hover:bg-[#2C2A28] disabled:opacity-60"
            >
              {submitting
                ? lang === 'tr'
                  ? 'İşleniyor...'
                  : 'Processing...'
                : lang === 'tr'
                  ? 'Siparişi Onayla'
                  : 'Complete Order'}
            </button>

            <div className="flex items-center justify-center gap-2 text-[11px] text-[#66605A]">
              <ShieldCheck className="w-4 h-4" />
              <span>{lang === 'tr' ? 'SSL korumalı · Kart bilgisi saklanmaz' : 'SSL secured · No card data stored'}</span>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
