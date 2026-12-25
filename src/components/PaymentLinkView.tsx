import { useEffect, useState } from 'react';
import { CheckCircle2, Info, Lock, MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { PAYMENT_LINK_TYPE_LABELS, formatExactMoney, tLoc } from '../lib/i18n.ts';
import { apiRequest, buildWhatsappUrl } from '../lib/api.ts';
import type { PublicPaymentLinkView } from '../shared/types.ts';

export function PaymentLinkView() {
  const { route, lang, setLang, navigate, showToast } = useStore();
  const [link, setLink] = useState<PublicPaymentLinkView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [method, setMethod] = useState<'bank_transfer' | 'card_virtual_pos'>('bank_transfer');
  const [transferNote, setTransferNote] = useState('');
  const [confirmTestMode, setConfirmTestMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<{ reference: string; message: string; status: string } | null>(null);

  const token = route.view === 'pay' ? route.token : '';

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    apiRequest<{ link: PublicPaymentLinkView }>(`/api/pay-links/${encodeURIComponent(token)}`)
      .then((res) => {
        setLink(res.link);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Bağlantı bulunamadı.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  const handlePay = async () => {
    if (!link) return;
    if (method === 'card_virtual_pos' && !link.cardGatewayReady && !confirmTestMode) {
      showToast(
        lang === 'tr'
          ? 'Canlı ödeme sağlayıcısı anahtarları tanımlı değil. Havale/EFT bildirimi gönderin veya test simülasyonunu onaylayın.'
          : 'Live card gateway keys are not yet configured.',
        'error'
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ ok: boolean; status: string; reference: string; message: string }>(
        `/api/pay-links/${encodeURIComponent(token)}/pay`,
        {
          method: 'POST',
          body: JSON.stringify({ method, transferNote, confirmTestPayment: confirmTestMode }),
        }
      );
      setReceipt({ reference: res.reference, message: res.message, status: res.status });
      setLink({ ...link, status: res.status as PublicPaymentLinkView['status'], paidReference: res.reference });
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'İşlem başarısız.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F7] flex flex-col">
      {/* Minimal Dedicated Header */}
      <header className="h-[68px] border-b border-[#E5DFD6] bg-[#FFFFFF] px-5 md:px-10 flex items-center justify-between">
        <button
          onClick={() => navigate({ view: 'home' })}
          className="font-display text-[22px] tracking-[0.16em] text-[#141312]"
        >
          HALİME KESKİN
        </button>
        <div className="flex items-center gap-4 text-[12px]">
          <button
            onClick={() => setLang(lang === 'tr' ? 'en' : 'tr')}
            className="text-[#66605A] hover:text-[#141312]"
          >
            {lang === 'tr' ? 'EN' : 'TR'}
          </button>
          <span className="flex items-center gap-1.5 text-[#141312]">
            <Lock className="w-3.5 h-3.5" />
            <span>{lang === 'tr' ? 'Güvenli Ödeme' : 'Secure Payment'}</span>
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-5 md:p-10">
        {loading ? (
          <div className="text-[14px] text-[#66605A]">
            {lang === 'tr' ? 'Ödeme bağlantısı doğrulanıyor...' : 'Verifying payment link...'}
          </div>
        ) : error || !link ? (
          <div className="max-w-md w-full border border-[#E5DFD6] bg-[#FFFFFF] p-8 text-center space-y-4">
            <h1 className="font-display text-[28px] text-[#141312]">
              {lang === 'tr' ? 'Bağlantı Geçersiz' : 'Link Unavailable'}
            </h1>
            <p className="text-[14px] text-[#66605A]">{error}</p>
            <button
              onClick={() => navigate({ view: 'home' })}
              className="min-h-[46px] px-6 bg-[#141312] text-[#FAF9F7] text-[13px]"
            >
              {lang === 'tr' ? 'Ana Sayfaya Dön' : 'Return Home'}
            </button>
          </div>
        ) : (
          <div className="max-w-xl w-full border border-[#E5DFD6] bg-[#FFFFFF] p-6 md:p-10 space-y-6">
            <div className="border-b border-[#E5DFD6] pb-5">
              <div className="flex items-center justify-between gap-2 text-[12px] text-[#66605A]">
                <span>{tLoc(PAYMENT_LINK_TYPE_LABELS[link.type], lang)}</span>
                <span className="font-mono">{link.referenceCode}</span>
              </div>
              <h1 className="mt-2 font-display text-[32px] md:text-[38px] text-[#141312] leading-tight">
                {formatExactMoney(link.amount, link.currency, lang)}
              </h1>
              <p className="mt-2 text-[14px] text-[#4E4943]">{link.description}</p>
              <div className="mt-4 grid grid-cols-2 gap-4 text-[12px] text-[#66605A]">
                <div>
                  <span className="block">{lang === 'tr' ? 'Müşteri' : 'Client'}</span>
                  <strong className="text-[#141312] font-medium">{link.customerName}</strong>
                </div>
                <div>
                  <span className="block">{lang === 'tr' ? 'Son Ödeme Tarihi' : 'Due Date'}</span>
                  <strong className="text-[#141312] font-medium tabular-nums">{link.dueDate}</strong>
                </div>
              </div>
            </div>

            {link.status === 'paid' ? (
              <div className="bg-[#F2EFEA] p-6 text-center space-y-3">
                <CheckCircle2 className="w-9 h-9 text-[#141312] mx-auto" strokeWidth={1.4} />
                <h2 className="font-display text-[26px] text-[#141312]">
                  {lang === 'tr' ? 'Bu Ödeme Tamamlanmıştır' : 'Payment Already Completed'}
                </h2>
                <p className="text-[13px] text-[#4E4943]">
                  {lang === 'tr'
                    ? 'Mükerrer tahsilatı önlemek amacıyla bu bağlantı kilitlenmiştir.'
                    : 'This link has been locked to prevent duplicate charges.'}
                </p>
                {link.paidReference && (
                  <p className="text-[12px] font-mono text-[#66605A]">Ref: {link.paidReference}</p>
                )}
              </div>
            ) : link.status === 'cancelled' || link.status === 'expired' ? (
              <div className="bg-[#F2EFEA] p-6 text-center text-[14px] text-[#66605A]">
                {lang === 'tr'
                  ? 'Bu ödeme bağlantısı artık aktif değildir. Yeni bağlantı için atölyemizle iletişime geçiniz.'
                  : 'This payment link is no longer active. Please contact our concierge.'}
              </div>
            ) : receipt ? (
              <div className="bg-[#F2EFEA] p-6 text-center space-y-3">
                <CheckCircle2 className="w-9 h-9 text-[#141312] mx-auto" strokeWidth={1.4} />
                <h2 className="font-display text-[26px] text-[#141312]">
                  {lang === 'tr' ? 'İşleminiz Kaydedildi' : 'Submitted Successfully'}
                </h2>
                <p className="text-[13px] text-[#4E4943]">{receipt.message}</p>
                <p className="text-[12px] font-mono text-[#66605A]">Ref: {receipt.reference}</p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={() => setMethod('bank_transfer')}
                    className={`min-h-[48px] px-4 border text-[13px] transition-colors ${
                      method === 'bank_transfer'
                        ? 'border-[#141312] bg-[#141312] text-[#FAF9F7]'
                        : 'border-[#DDD6CA] text-[#141312]'
                    }`}
                  >
                    {lang === 'tr' ? 'Havale / EFT' : 'Bank Transfer / Wire'}
                  </button>
                  <button
                    onClick={() => setMethod('card_virtual_pos')}
                    className={`min-h-[48px] px-4 border text-[13px] transition-colors ${
                      method === 'card_virtual_pos'
                        ? 'border-[#141312] bg-[#141312] text-[#FAF9F7]'
                        : 'border-[#DDD6CA] text-[#141312]'
                    }`}
                  >
                    {lang === 'tr' ? 'Kredi / Banka Kartı' : 'Credit / Debit Card'}
                  </button>
                </div>

                {method === 'bank_transfer' ? (
                  <div className="space-y-4">
                    <div className="bg-[#F2EFEA] p-4 space-y-2 text-[12px]">
                      {link.bankAccounts.map((acc) => (
                        <div key={acc.id} className="pb-2 border-b last:border-b-0 border-[#DDD6CA]">
                          <div className="font-medium text-[#141312]">
                            {acc.bankName} · {acc.currency}
                          </div>
                          <div className="text-[#4E4943]">{acc.accountHolder}</div>
                          <div className="font-mono text-[#141312] mt-0.5">{acc.iban}</div>
                          {acc.swift && <div className="font-mono text-[#66605A]">SWIFT: {acc.swift}</div>}
                        </div>
                      ))}
                    </div>
                    <input
                      placeholder={
                        lang === 'tr'
                          ? `Gönderen adı veya dekont notu (Ref: ${link.referenceCode})`
                          : `Sender name or wire reference (${link.referenceCode})`
                      }
                      value={transferNote}
                      onChange={(e) => setTransferNote(e.target.value)}
                      className="w-full min-h-[46px] px-3.5 border border-[#DDD6CA] text-[13px] outline-none focus:border-[#141312]"
                    />
                    <button
                      onClick={handlePay}
                      disabled={submitting}
                      className="w-full min-h-[50px] bg-[#141312] text-[#FAF9F7] text-[13px] font-medium disabled:opacity-60"
                    >
                      {submitting
                        ? lang === 'tr'
                          ? 'Gönderiliyor...'
                          : 'Sending...'
                        : lang === 'tr'
                          ? 'Havale Bildirimini Gönder'
                          : 'Notify Bank Transfer'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {!link.cardGatewayReady && (
                      <div className="border border-[#8A6D3B]/40 bg-[#F2EFEA] p-4 text-[12px] space-y-2.5">
                        <div className="flex items-center gap-2 font-medium text-[#141312]">
                          <Info className="w-4 h-4 text-[#8A6D3B]" />
                          <span>
                            {lang === 'tr'
                              ? 'Canlı Ödeme Sağlayıcısı Henüz Yapılandırılmadı'
                              : 'Live Card Gateway Pending Configuration'}
                          </span>
                        </div>
                        <p className="text-[#4E4943] leading-relaxed">
                          {lang === 'tr'
                            ? 'Kart bilgileriniz hiçbir zaman sistemimizde saklanmaz. Canlı tahsilat için Iyzico, Stripe veya PayTR anahtarlarının tanımlanması gerekir.'
                            : 'Card details are never stored here. Configure Iyzico, Stripe, or PayTR keys for live charges.'}
                        </p>
                        <label className="flex items-center gap-2 cursor-pointer text-[#141312]">
                          <input
                            type="checkbox"
                            checked={confirmTestMode}
                            onChange={(e) => setConfirmTestMode(e.target.checked)}
                            className="accent-[#141312]"
                          />
                          <span>
                            {lang === 'tr'
                              ? 'Gerçek kart çekimi yapmadan test kaydı oluşturmayı onaylıyorum.'
                              : 'Confirm recording as a labeled test-mode payment.'}
                          </span>
                        </label>
                      </div>
                    )}
                    <button
                      onClick={handlePay}
                      disabled={submitting}
                      className="w-full min-h-[50px] bg-[#141312] text-[#FAF9F7] text-[13px] font-medium disabled:opacity-60"
                    >
                      {submitting
                        ? '...'
                        : link.cardGatewayReady
                          ? lang === 'tr'
                            ? '3D Secure ile Öde'
                            : 'Pay with 3D Secure'
                          : lang === 'tr'
                            ? 'Test Simülasyonunu Tamamla'
                            : 'Complete Test Simulation'}
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="pt-4 border-t border-[#E5DFD6] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#66605A]">
              <span>{link.legalCompanyName}</span>
              <a
                href={buildWhatsappUrl(
                  link.whatsappNumber,
                  `Merhaba, ${link.referenceCode} ödeme bağlantısı hakkında destek rica ediyorum.`
                )}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 text-[#141312] hover:text-[#8A6D3B]"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
