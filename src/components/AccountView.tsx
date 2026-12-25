import { useEffect, useState } from 'react';
import { LogOut, Package, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { ORDER_STATUS_LABELS, formatExactMoney, tLoc } from '../lib/i18n.ts';
import { apiRequest } from '../lib/api.ts';
import type { Order } from '../shared/types.ts';
import { ProductCard } from './ProductCard.tsx';

export function AccountView() {
  const { data, lang, user, authToken, setSession, wishlist, navigate, showToast } = useStore();
  const [tab, setTab] = useState<'account' | 'track' | 'wishlist'>('account');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Guest order tracking
  const [trackNumber, setTrackNumber] = useState('');
  const [trackEmail, setTrackEmail] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [returnReason, setReturnReason] = useState('');

  useEffect(() => {
    if (authToken && user?.role === 'customer') {
      apiRequest<{ orders: Order[] }>('/api/auth/me', {}, authToken)
        .then((res) => setOrders(res.orders || []))
        .catch(() => {});
    }
  }, [authToken, user]);

  if (!data) return null;

  const wishedProducts = data.products.filter((p) => wishlist.includes(p.id));

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        authMode === 'login' ? { email, password } : { fullName, email, phone, password };
      const res = await apiRequest<{ token: string; user: typeof user }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setSession(res.token, res.user);
      showToast(
        lang === 'tr' ? 'Hoş geldiniz.' : 'Signed in successfully.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'İşlem başarısız.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ order: Order }>(
        `/api/orders/track?orderNumber=${encodeURIComponent(trackNumber)}&email=${encodeURIComponent(trackEmail)}`
      );
      setTrackedOrder(res.order);
    } catch (err) {
      setTrackedOrder(null);
      showToast(err instanceof Error ? err.message : 'Sipariş bulunamadı.', 'error');
    }
  };

  const handleReturnRequest = async (orderNumber: string, targetEmail: string) => {
    if (!returnReason.trim()) {
      showToast(lang === 'tr' ? 'Lütfen iade/değişim nedeninizi yazınız.' : 'Enter a return reason.', 'error');
      return;
    }
    try {
      const res = await apiRequest<{ order: Order }>(
        `/api/orders/${encodeURIComponent(orderNumber)}/return-request`,
        {
          method: 'POST',
          body: JSON.stringify({ email: targetEmail, reason: returnReason }),
        }
      );
      setTrackedOrder(res.order);
      setOrders((prev) => prev.map((o) => (o.orderNumber === orderNumber ? res.order : o)));
      setReturnReason('');
      showToast(lang === 'tr' ? 'İade/değişim talebiniz alındı.' : 'Return request submitted.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Talep gönderilemedi.', 'error');
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 md:px-10 py-10 md:py-16">
      <div className="pb-6 border-b border-[#E5DFD6] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <h1 className="font-display text-[34px] md:text-[44px] text-[#141312]">
          {lang === 'tr' ? 'Hesabım & Siparişler' : 'Account & Orders'}
        </h1>
        <div className="flex items-center gap-1 bg-[#EAE5DC] p-1 w-fit">
          {[
            { id: 'account', label: lang === 'tr' ? 'Üyelik' : 'Account' },
            { id: 'track', label: lang === 'tr' ? 'Sipariş Takibi' : 'Track Order' },
            { id: 'wishlist', label: `${lang === 'tr' ? 'Favoriler' : 'Wishlist'} (${wishlist.length})` },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as typeof tab)}
              className={`px-3.5 py-2 text-[12px] whitespace-nowrap transition-colors ${
                tab === item.id ? 'bg-[#141312] text-[#FAF9F7]' : 'text-[#3F3B37]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: Member Account */}
      {tab === 'account' && (
        <div className="pt-8">
          {user ? (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#E5DFD6] bg-[#FFFFFF] p-6">
                <div>
                  <h2 className="font-display text-[26px] text-[#141312]">{user.fullName}</h2>
                  <p className="text-[13px] text-[#66605A]">
                    {user.email} · {user.group === 'wholesale' ? (lang === 'tr' ? 'Toptan Müşteri' : 'Wholesale') : (lang === 'tr' ? 'Perakende Üye' : 'Member')}
                  </p>
                </div>
                <div className="flex gap-3">
                  {(user.role === 'super_admin' || user.role === 'manager' || user.role === 'editor') && (
                    <button
                      onClick={() => navigate({ view: 'admin' })}
                      className="min-h-[42px] px-5 bg-[#8A6D3B] text-[#FAF9F7] text-[12px]"
                    >
                      {lang === 'tr' ? 'Yönetim Paneli' : 'Admin Console'}
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setSession(null, null);
                      setOrders([]);
                    }}
                    className="min-h-[42px] px-4 border border-[#DDD6CA] text-[12px] flex items-center gap-2 text-[#141312]"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{lang === 'tr' ? 'Çıkış Yap' : 'Sign Out'}</span>
                  </button>
                </div>
              </div>

              <div>
                <h3 className="font-display text-[24px] text-[#141312] mb-4">
                  {lang === 'tr' ? 'Sipariş Geçmişim' : 'Order History'}
                </h3>
                {orders.length === 0 ? (
                  <div className="border border-[#E5DFD6] bg-[#FFFFFF] p-8 text-[14px] text-[#66605A]">
                    {lang === 'tr' ? 'Henüz bir siparişiniz bulunmuyor.' : 'You have no orders yet.'}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map((ord) => (
                      <div key={ord.id} className="border border-[#E5DFD6] bg-[#FFFFFF] p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                          <span className="font-mono font-medium text-[#141312]">{ord.orderNumber}</span>
                          <span className="text-[#8A6D3B]">
                            {tLoc(ORDER_STATUS_LABELS[ord.orderStatus], lang)}
                          </span>
                          <span className="tabular-nums font-medium">
                            {formatExactMoney(ord.total, ord.currency, lang)}
                          </span>
                        </div>
                        {ord.trackingNumber && (
                          <div className="text-[12px] text-[#66605A]">
                            Kargo: {ord.carrierName || 'Kargo'} · <span className="font-mono">{ord.trackingNumber}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="max-w-md mx-auto border border-[#E5DFD6] bg-[#FFFFFF] p-7 md:p-8 space-y-5">
              <div className="flex border-b border-[#E5DFD6]">
                <button
                  onClick={() => setAuthMode('login')}
                  className={`flex-1 pb-3 text-[13px] border-b-2 transition-colors ${
                    authMode === 'login' ? 'border-[#141312] text-[#141312]' : 'border-transparent text-[#66605A]'
                  }`}
                >
                  {lang === 'tr' ? 'Giriş Yap' : 'Sign In'}
                </button>
                <button
                  onClick={() => setAuthMode('register')}
                  className={`flex-1 pb-3 text-[13px] border-b-2 transition-colors ${
                    authMode === 'register' ? 'border-[#141312] text-[#141312]' : 'border-transparent text-[#66605A]'
                  }`}
                >
                  {lang === 'tr' ? 'Üye Ol' : 'Create Account'}
                </button>
              </div>
              <form onSubmit={handleAuth} className="space-y-4">
                {authMode === 'register' && (
                  <>
                    <input
                      required
                      placeholder={lang === 'tr' ? 'Ad Soyad' : 'Full Name'}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full min-h-[46px] px-3.5 border border-[#DDD6CA] text-[14px]"
                    />
                    <input
                      placeholder={lang === 'tr' ? 'Telefon' : 'Phone'}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full min-h-[46px] px-3.5 border border-[#DDD6CA] text-[14px]"
                    />
                  </>
                )}
                <input
                  required
                  type="email"
                  placeholder={lang === 'tr' ? 'E-posta' : 'Email'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 border border-[#DDD6CA] text-[14px]"
                />
                <input
                  required
                  type="password"
                  minLength={8}
                  placeholder={lang === 'tr' ? 'Şifre (en az 8 karakter)' : 'Password (min 8 chars)'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 border border-[#DDD6CA] text-[14px]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] bg-[#141312] text-[#FAF9F7] text-[13px] disabled:opacity-60"
                >
                  {submitting
                    ? '...'
                    : authMode === 'login'
                      ? lang === 'tr'
                        ? 'Giriş Yap'
                        : 'Sign In'
                      : lang === 'tr'
                        ? 'Hesap Oluştur'
                        : 'Create Account'}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Guest Order Tracking & Returns */}
      {tab === 'track' && (
        <div className="pt-8 max-w-xl mx-auto space-y-6">
          <form onSubmit={handleTrack} className="border border-[#E5DFD6] bg-[#FFFFFF] p-6 space-y-4">
            <h2 className="font-display text-[24px] text-[#141312] flex items-center gap-2">
              <Package className="w-5 h-5" />
              <span>{lang === 'tr' ? 'Sipariş & Kargo Takibi' : 'Order & Shipment Lookup'}</span>
            </h2>
            <input
              required
              placeholder={lang === 'tr' ? 'Sipariş No (örn: HK-2026-1001)' : 'Order Number (e.g., HK-2026-1001)'}
              value={trackNumber}
              onChange={(e) => setTrackNumber(e.target.value)}
              className="w-full min-h-[46px] px-3.5 border border-[#DDD6CA] text-[14px]"
            />
            <input
              required
              type="email"
              placeholder={lang === 'tr' ? 'Sipariş e-posta adresi' : 'Email used at checkout'}
              value={trackEmail}
              onChange={(e) => setTrackEmail(e.target.value)}
              className="w-full min-h-[46px] px-3.5 border border-[#DDD6CA] text-[14px]"
            />
            <button
              type="submit"
              className="w-full min-h-[48px] bg-[#141312] text-[#FAF9F7] text-[13px] flex items-center justify-center gap-2"
            >
              <Search className="w-4 h-4" />
              <span>{lang === 'tr' ? 'Siparişi Sorgula' : 'Find Order'}</span>
            </button>
          </form>

          {trackedOrder && (
            <div className="border border-[#E5DFD6] bg-[#FFFFFF] p-6 space-y-4 text-[13px]">
              <div className="flex justify-between items-center border-b border-[#E5DFD6] pb-3">
                <span className="font-mono font-medium">{trackedOrder.orderNumber}</span>
                <span className="text-[#8A6D3B]">
                  {tLoc(ORDER_STATUS_LABELS[trackedOrder.orderStatus], lang)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#66605A]">{lang === 'tr' ? 'Toplam' : 'Total'}</span>
                <span className="tabular-nums font-medium">
                  {formatExactMoney(trackedOrder.total, trackedOrder.currency, lang)}
                </span>
              </div>
              {trackedOrder.trackingNumber && (
                <div>
                  <span className="text-[#66605A]">{lang === 'tr' ? 'Kargo Takip' : 'Tracking'}: </span>
                  <span className="font-mono">{trackedOrder.carrierName} {trackedOrder.trackingNumber}</span>
                </div>
              )}
              <div className="pt-3 border-t border-[#E5DFD6] space-y-2">
                <label className="block text-[12px] text-[#66605A]">
                  {lang === 'tr' ? 'İade / Değişim Talebi Oluştur' : 'Request Return or Exchange'}
                </label>
                <input
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  placeholder={lang === 'tr' ? 'Beden değişimi / iade nedeni...' : 'Reason for return/exchange...'}
                  className="w-full min-h-[42px] px-3 border border-[#DDD6CA]"
                />
                <button
                  onClick={() => handleReturnRequest(trackedOrder.orderNumber, trackedOrder.address.email)}
                  className="min-h-[42px] px-5 border border-[#141312] text-[12px] hover:bg-[#141312] hover:text-[#FAF9F7]"
                >
                  {lang === 'tr' ? 'Talep Gönder' : 'Submit Request'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Wishlist */}
      {tab === 'wishlist' && (
        <div className="pt-8">
          {wishedProducts.length === 0 ? (
            <div className="border border-[#E5DFD6] bg-[#FFFFFF] p-12 text-center text-[14px] text-[#66605A]">
              {lang === 'tr' ? 'Favori listenizde henüz ürün yok.' : 'Your wishlist is empty.'}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {wishedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
