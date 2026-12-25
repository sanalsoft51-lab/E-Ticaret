import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Copy,
  CreditCard,
  FileText,
  FolderTree,
  Globe,
  Instagram,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  MessageCircle,
  Package,
  Plus,
  Settings,
  ShoppingBag,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest, buildWhatsappUrl, uploadAdminMedia } from '../lib/api.ts';
import { AdminHeroEditor } from './AdminHeroEditor.tsx';
import { AdminInstagramPanel } from './AdminInstagramPanel.tsx';
import {
  APPOINTMENT_SERVICE_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_LINK_TYPE_LABELS,
  formatExactMoney,
  tLoc,
} from '../lib/i18n.ts';
import type {
  Appointment,
  BlogPost,
  Category,
  Coupon,
  CoutureCollection,
  Currency,
  CustomerSummary,
  HomeSection,
  LegalDocument,
  NotificationLog,
  Order,
  OrderStatus,
  PaymentLink,
  PaymentLinkType,
  Product,
  ProviderReadiness,
  ShippingZone,
  SiteSettings,
} from '../shared/types.ts';

interface AdminOverview {
  categories: Category[];
  products: Product[];
  collections: CoutureCollection[];
  homeSections: HomeSection[];
  shippingZones: ShippingZone[];
  coupons: Coupon[];
  orders: Order[];
  paymentLinks: PaymentLink[];
  appointments: Appointment[];
  blogPosts: BlogPost[];
  legalDocuments: LegalDocument[];
  settings: SiteSettings;
  customers: CustomerSummary[];
  newsletter: Array<{ id: string; email: string; language: string; createdAt: string }>;
  notifications: NotificationLog[];
  providers: ProviderReadiness;
}

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'paylinks'
  | 'appointments'
  | 'customers'
  | 'coupons'
  | 'cms'
  | 'instagram'
  | 'journal'
  | 'intl'
  | 'settings';

export function AdminView() {
  const { authToken, user, setSession, navigate, reloadBootstrap, showToast, lang } = useStore();
  const [adminStatus, setAdminStatus] = useState<{
    envConfigured: boolean;
    needsSetup: boolean;
    adminEmailHint: string;
  } | null>(null);
  const [loginEmail, setLoginEmail] = useState('admin@halimekeskin.com');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  // Forms
  const [newProd, setNewProd] = useState({
    titleTr: '',
    titleEn: '',
    categoryId: 'cat-rtw',
    priceTRY: '12900',
    sku: '',
    image: '/src/assets/images/modest_ready_to_wear_1798200893515.jpg',
    isCouture: false,
    isNew: true,
    isFeatured: false,
  });
  const [newCat, setNewCat] = useState({ nameTr: '', nameEn: '', parentId: '' });
  const [newPayLink, setNewPayLink] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    country: 'Almanya',
    amount: '2500',
    currency: 'EUR' as Currency,
    type: 'deposit' as PaymentLinkType,
    description: 'Özel Tasarım Gelinlik Kapora Ödemesi',
    dueDate: new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10),
  });
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    type: 'percent' as 'percent' | 'fixed_try',
    value: '10',
    minSpendTRY: '5000',
    descriptionTr: '',
  });
  const [newBlog, setNewBlog] = useState({
    titleTr: '',
    excerptTr: '',
    contentTr: '',
    image: '/src/assets/images/hero_couture_campaign_1798200889932.jpg',
  });
  const [cmsDraft, setCmsDraft] = useState<HomeSection[]>([]);
  const [collectionsDraft, setCollectionsDraft] = useState<CoutureCollection[]>([]);
  const [cmsUploadingKey, setCmsUploadingKey] = useState<string>('');
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings | null>(null);

  const isAdmin =
    Boolean(authToken) &&
    (user?.role === 'super_admin' || user?.role === 'manager' || user?.role === 'editor');

  useEffect(() => {
    apiRequest<{ envConfigured: boolean; needsSetup: boolean; adminEmailHint: string }>(
      '/api/auth/admin-status'
    )
      .then((res) => {
        setAdminStatus(res);
        setLoginEmail(res.adminEmailHint);
      })
      .catch(() => {});
  }, []);

  const loadOverview = useCallback(async () => {
    if (!authToken) return;
    setLoadingData(true);
    try {
      const res = await apiRequest<AdminOverview>('/api/admin/overview', {}, authToken);
      setOverview(res);
      setCmsDraft(res.homeSections);
      setCollectionsDraft(res.collections);
      setSettingsDraft(res.settings);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Veriler alınamadı.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [authToken, showToast]);

  useEffect(() => {
    if (isAdmin) {
      loadOverview();
    }
  }, [isAdmin, loadOverview]);

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    try {
      const endpoint = adminStatus?.needsSetup ? '/api/auth/admin-setup' : '/api/auth/admin-login';
      const res = await apiRequest<{ token: string; user: typeof user }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      setSession(res.token, res.user);
      setLoginPassword('');
      showToast(
        adminStatus?.needsSetup ? 'Yönetici hesabı oluşturuldu.' : 'Yönetim paneline giriş yapıldı.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Giriş başarısız.', 'error');
    } finally {
      setLoginBusy(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] flex flex-col items-center justify-center p-5">
        <div className="max-w-md w-full border border-[#E5DFD6] bg-[#FFFFFF] p-7 md:p-10 space-y-6">
          <div className="text-center">
            <button
              onClick={() => navigate({ view: 'home' })}
              className="font-display text-[24px] tracking-[0.16em] text-[#141312]"
            >
              HALİME KESKİN
            </button>
            <p className="mt-1.5 text-[12px] text-[#66605A]">
              {adminStatus?.needsSetup ? 'İlk Yönetici Kurulumu' : 'Yönetim Paneli Girişi'}
            </p>
          </div>

          {adminStatus?.needsSetup && (
            <div className="bg-[#F2EFEA] p-4 text-[12px] text-[#4E4943] leading-relaxed">
              İlk kurulumda yönetici e-posta ve parolanızı (en az 8 karakter) belirleyin. Bu işlem sunucuda güvenli şekilde şifrelenerek saklanır ve kurulum tek seferlik olarak kilitlenir.
            </div>
          )}

          <form onSubmit={handleAdminAuth} className="space-y-4">
            <input
              required
              type="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="Yönetici e-posta"
              className="w-full min-h-[46px] px-3.5 border border-[#DDD6CA] text-[14px]"
            />
            <input
              required
              type="password"
              minLength={adminStatus?.needsSetup ? 8 : 1}
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder={adminStatus?.needsSetup ? 'Yeni parola (min 8 karakter)' : 'Yönetici parolası'}
              className="w-full min-h-[46px] px-3.5 border border-[#DDD6CA] text-[14px]"
            />
            <button
              type="submit"
              disabled={loginBusy}
              className="w-full min-h-[48px] bg-[#141312] text-[#FAF9F7] text-[13px] font-medium disabled:opacity-60"
            >
              {loginBusy
                ? 'Doğrulanıyor...'
                : adminStatus?.needsSetup
                  ? 'Yönetici Parolasını Oluştur ve Giriş Yap'
                  : 'Panele Giriş Yap'}
            </button>
          </form>

          <button
            onClick={() => navigate({ view: 'home' })}
            className="w-full text-[12px] text-[#66605A] hover:text-[#141312]"
          >
            Mağazaya Dön
          </button>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Genel Bakış', icon: LayoutDashboard },
    { id: 'paylinks', label: 'Özel Ödeme Linkleri', icon: Link2 },
    { id: 'orders', label: 'Siparişler & Kargo', icon: ShoppingBag },
    { id: 'appointments', label: 'Couture & Randevular', icon: Calendar },
    { id: 'products', label: 'Ürün & Stok Yönetimi', icon: Package },
    { id: 'categories', label: 'Kategoriler', icon: FolderTree },
    { id: 'customers', label: 'Müşteriler & Gruplar', icon: Users },
    { id: 'coupons', label: 'Kupon & Kampanya', icon: Tag },
    { id: 'cms', label: 'Ana Sayfa & Banner', icon: CreditCard },
    { id: 'instagram', label: 'Instagram Galerisi', icon: Instagram },
    { id: 'journal', label: 'Blog & İçerik', icon: FileText },
    { id: 'intl', label: 'Dil, Kur & Kargo', icon: Globe },
    { id: 'settings', label: 'Ödeme & Ayarlar', icon: Settings },
  ];

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest(
        '/api/admin/products',
        {
          method: 'POST',
          body: JSON.stringify({
            title: { tr: newProd.titleTr, en: newProd.titleEn || newProd.titleTr },
            categoryId: newProd.categoryId,
            priceTRY: Number(newProd.priceTRY),
            sku: newProd.sku || undefined,
            images: [newProd.image],
            sizes: ['36', '38', '40', '42'],
            variants: [
              { id: 'v1', size: '36', colorHex: '#141312', stock: 5, sku: `${newProd.sku || 'NEW'}-36` },
              { id: 'v2', size: '38', colorHex: '#141312', stock: 5, sku: `${newProd.sku || 'NEW'}-38` },
            ],
            isCouture: newProd.isCouture,
            isNew: newProd.isNew,
            isFeatured: newProd.isFeatured,
          }),
        },
        authToken
      );
      setNewProd({ ...newProd, titleTr: '', titleEn: '', sku: '' });
      showToast('Ürün eklendi.', 'success');
      loadOverview();
      reloadBootstrap();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Hata', 'error');
    }
  };

  const handleCreatePayLink = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ link: PaymentLink }>(
        '/api/admin/pay-links',
        {
          method: 'POST',
          body: JSON.stringify({ ...newPayLink, amount: Number(newPayLink.amount) }),
        },
        authToken
      );
      showToast(`Ödeme bağlantısı oluşturuldu: ${res.link.referenceCode}`, 'success');
      setNewPayLink({ ...newPayLink, customerName: '', customerEmail: '', customerPhone: '' });
      loadOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Hata', 'error');
    }
  };

  const copyLinkUrl = (token: string) => {
    const url = `${window.location.origin}/pay/${token}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    showToast('Ödeme bağlantısı kopyalandı.', 'success');
  };

  const moveSection = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= cmsDraft.length) return;
    const next = [...cmsDraft];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setCmsDraft(next);
  };

  const saveCmsSections = async () => {
    try {
      await apiRequest('/api/admin/home-sections', { method: 'PUT', body: JSON.stringify({ sections: cmsDraft }) }, authToken);
      showToast('Ana sayfa düzeni kaydedildi.', 'success');
      loadOverview();
      reloadBootstrap();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Hata', 'error');
    }
  };

  const handleSectionImageUpload = async (
    idx: number,
    field: 'desktopImage' | 'mobileImage',
    file: File | undefined
  ) => {
    if (!file || !authToken) return;
    const key = `sec:${cmsDraft[idx].id}:${field}`;
    setCmsUploadingKey(key);
    try {
      const res = await uploadAdminMedia(file, authToken);
      const next = [...cmsDraft];
      next[idx] = { ...next[idx], [field]: res.url };
      setCmsDraft(next);
      showToast('Görsel yüklendi. Yayınlamak için "Değişiklikleri Yayınla" butonuna basın.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Görsel yüklenemedi.', 'error');
    } finally {
      setCmsUploadingKey('');
    }
  };

  const handleCollectionImageUpload = async (
    idx: number,
    file: File | undefined,
    addToGallery = false
  ) => {
    if (!file || !authToken) return;
    const col = collectionsDraft[idx];
    const key = `col:${col.id}:${addToGallery ? 'gal' : 'hero'}`;
    setCmsUploadingKey(key);
    try {
      const res = await uploadAdminMedia(file, authToken);
      const next = [...collectionsDraft];
      next[idx] = addToGallery
        ? { ...col, gallery: [...(col.gallery || []), res.url] }
        : { ...col, heroImage: res.url };
      setCollectionsDraft(next);
      showToast('Koleksiyon görseli yüklendi. Kaydetmek için "Koleksiyonu Kaydet" butonuna basın.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Görsel yüklenemedi.', 'error');
    } finally {
      setCmsUploadingKey('');
    }
  };

  const saveCollection = async (col: CoutureCollection) => {
    try {
      await apiRequest(`/api/admin/collections/${col.id}`, { method: 'PUT', body: JSON.stringify(col) }, authToken);
      showToast(`${col.title.tr} güncellendi.`, 'success');
      loadOverview();
      reloadBootstrap();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Hata', 'error');
    }
  };

  const saveSettings = async () => {
    if (!settingsDraft) return;
    try {
      await apiRequest('/api/admin/settings', { method: 'PUT', body: JSON.stringify(settingsDraft) }, authToken);
      showToast('Ayarlar kaydedildi.', 'success');
      loadOverview();
      reloadBootstrap();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Hata', 'error');
    }
  };

  const totalRevenueTRY = (overview?.orders || []).reduce((acc, o) => {
    const rate = overview?.settings.exchangeRates[o.currency] || 1;
    return acc + (rate > 0 ? o.total / rate : o.total);
  }, 0);

  return (
    <div className="min-h-screen bg-[#F5F3EF] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-[260px] bg-[#141312] text-[#E6DFD5] flex-col shrink-0">
        <div className="h-[68px] px-6 flex items-center border-b border-white/10">
          <button
            onClick={() => navigate({ view: 'home' })}
            className="font-display text-[20px] tracking-[0.14em] text-[#FAF9F7] whitespace-nowrap"
          >
            HALİME KESKİN
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-[13px] transition-colors text-left ${
                  tab === item.id ? 'bg-white/12 text-[#FAF9F7]' : 'text-[#B8B0A6] hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="p-4 border-t border-white/10 space-y-2 text-[12px]">
          <button
            onClick={() => navigate({ view: 'home' })}
            className="w-full py-2 border border-white/20 text-[#FAF9F7] hover:bg-white/10"
          >
            Mağazayı Görüntüle
          </button>
          <button
            onClick={() => {
              setSession(null, null);
              navigate({ view: 'home' });
            }}
            className="w-full py-2 flex items-center justify-center gap-2 text-[#B8B0A6] hover:text-white"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Çıkış Yap</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-[270px] bg-[#141312] text-[#FAF9F7] h-full flex flex-col">
            <div className="h-[60px] px-5 flex items-center justify-between border-b border-white/10">
              <span className="font-display text-[19px] tracking-[0.14em]">HALİME KESKİN</span>
              <button onClick={() => setSidebarOpen(false)} className="p-2">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-3 px-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-3 text-[13px] ${
                      tab === item.id ? 'bg-white/15 text-white' : 'text-[#B8B0A6]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-[64px] bg-[#FFFFFF] border-b border-[#E5DFD6] px-4 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 -ml-2">
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-[15px] md:text-[17px] font-medium text-[#141312] truncate">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
          </div>
          <button
            onClick={() => navigate({ view: 'home' })}
            className="text-[12px] text-[#66605A] hover:text-[#141312] whitespace-nowrap shrink-0"
          >
            Mağaza →
          </button>
        </header>

        <main className="flex-1 p-4 md:p-8 overflow-y-auto">
          {loadingData && !overview ? (
            <div className="text-[14px] text-[#66605A]">Yükleniyor...</div>
          ) : overview ? (
            <div className="max-w-[1280px] space-y-8">
              {/* OVERVIEW */}
              {tab === 'overview' && (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: 'Toplam Ürün', value: overview.products.length },
                      { label: 'Sipariş Sayısı', value: overview.orders.length },
                      { label: 'Sipariş Cirosu (TRY)', value: formatExactMoney(Math.round(totalRevenueTRY), 'TRY', 'tr') },
                      { label: 'Aktif Ödeme Linki', value: overview.paymentLinks.filter((p) => p.status === 'pending' || p.status === 'awaiting_transfer').length },
                    ].map((stat) => (
                      <div key={stat.label} className="bg-[#FFFFFF] border border-[#E5DFD6] p-5">
                        <div className="text-[12px] text-[#66605A]">{stat.label}</div>
                        <div className="mt-2 text-[26px] font-medium text-[#141312] tabular-nums">
                          {stat.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-[#FFFFFF] border border-[#E5DFD6] p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="text-[14px] font-medium text-[#141312]">Son Bildirim & İşlem Kayıtları</h2>
                        <span className="text-[11px] text-[#66605A] tabular-nums">{overview.notifications.length} kayıt</span>
                      </div>
                      {overview.notifications.length === 0 ? (
                        <p className="text-[13px] text-[#66605A] py-4">Henüz işlem kaydı bulunmuyor.</p>
                      ) : (
                        <div className="divide-y divide-[#EAE5DC] max-h-[280px] overflow-y-auto text-[12px]">
                          {overview.notifications.slice(0, 10).map((n) => (
                            <div key={n.id} className="py-2.5">
                              <div className="font-medium text-[#141312]">{n.subject}</div>
                              <div className="text-[#66605A] mt-0.5">{n.summary}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="bg-[#FFFFFF] border border-[#E5DFD6] p-5 space-y-3">
                      <h2 className="text-[14px] font-medium text-[#141312]">Altyapı Hazırlık Durumu</h2>
                      <div className="divide-y divide-[#EAE5DC] text-[13px]">
                        {[
                          { name: 'Iyzico Sanal POS', ready: overview.providers.iyzico },
                          { name: 'Stripe (Uluslararası)', ready: overview.providers.stripe },
                          { name: 'PayTR Sanal POS', ready: overview.providers.paytr },
                          { name: 'SMTP E-posta Servisi', ready: overview.providers.smtp },
                        ].map((row) => (
                          <div key={row.name} className="py-2.5 flex justify-between">
                            <span>{row.name}</span>
                            <span className={row.ready ? 'text-[#166534]' : 'text-[#8A6D3B]'}>
                              {row.ready ? 'API Tanımlı' : 'Anahtar Bekleniyor'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* CUSTOM PAYMENT LINKS */}
              {tab === 'paylinks' && (
                <div className="space-y-8">
                  <form onSubmit={handleCreatePayLink} className="bg-[#FFFFFF] border border-[#E5DFD6] p-6 space-y-4">
                    <h2 className="font-display text-[26px] text-[#141312]">Yeni Özel Ödeme Bağlantısı Oluştur</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <input required placeholder="Müşteri Ad Soyad *" value={newPayLink.customerName} onChange={(e) => setNewPayLink({ ...newPayLink, customerName: e.target.value })} className="min-h-[44px] px-3 border border-[#DDD6CA] text-[13px]" />
                      <input placeholder="E-posta" value={newPayLink.customerEmail} onChange={(e) => setNewPayLink({ ...newPayLink, customerEmail: e.target.value })} className="min-h-[44px] px-3 border border-[#DDD6CA] text-[13px]" />
                      <input placeholder="WhatsApp / Telefon" value={newPayLink.customerPhone} onChange={(e) => setNewPayLink({ ...newPayLink, customerPhone: e.target.value })} className="min-h-[44px] px-3 border border-[#DDD6CA] text-[13px]" />
                      <input required type="number" step="0.01" placeholder="Tutar *" value={newPayLink.amount} onChange={(e) => setNewPayLink({ ...newPayLink, amount: e.target.value })} className="min-h-[44px] px-3 border border-[#DDD6CA] text-[13px] tabular-nums" />
                      <select value={newPayLink.currency} onChange={(e) => setNewPayLink({ ...newPayLink, currency: e.target.value as Currency })} className="min-h-[44px] px-3 border border-[#DDD6CA] text-[13px]">
                        <option value="EUR">EUR (€)</option>
                        <option value="USD">USD ($)</option>
                        <option value="TRY">TRY (₺)</option>
                      </select>
                      <select value={newPayLink.type} onChange={(e) => setNewPayLink({ ...newPayLink, type: e.target.value as PaymentLinkType })} className="min-h-[44px] px-3 border border-[#DDD6CA] text-[13px]">
                        {Object.entries(PAYMENT_LINK_TYPE_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>{v.tr}</option>
                        ))}
                      </select>
                      <input placeholder="Ülke" value={newPayLink.country} onChange={(e) => setNewPayLink({ ...newPayLink, country: e.target.value })} className="min-h-[44px] px-3 border border-[#DDD6CA] text-[13px]" />
                      <input type="date" value={newPayLink.dueDate} onChange={(e) => setNewPayLink({ ...newPayLink, dueDate: e.target.value })} className="min-h-[44px] px-3 border border-[#DDD6CA] text-[13px]" />
                      <input placeholder="Açıklama" value={newPayLink.description} onChange={(e) => setNewPayLink({ ...newPayLink, description: e.target.value })} className="min-h-[44px] px-3 border border-[#DDD6CA] text-[13px]" />
                    </div>
                    <button type="submit" className="min-h-[46px] px-6 bg-[#141312] text-[#FAF9F7] text-[13px] inline-flex items-center gap-2">
                      <Plus className="w-4 h-4" />
                      <span>Güvenli Ödeme Bağlantısı Oluştur</span>
                    </button>
                  </form>

                  <div className="bg-[#FFFFFF] border border-[#E5DFD6] overflow-x-auto">
                    <table className="w-full text-[13px] text-left">
                      <thead className="border-b border-[#E5DFD6] text-[#66605A] text-[12px]">
                        <tr>
                          <th className="py-3 px-4">Kod</th>
                          <th className="py-3 px-4">Müşteri</th>
                          <th className="py-3 px-4">Tür</th>
                          <th className="py-3 px-4 text-right">Tutar</th>
                          <th className="py-3 px-4">Durum</th>
                          <th className="py-3 px-4 text-right">İşlemler</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE5DC]">
                        {overview.paymentLinks.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-10 text-center text-[#66605A]">
                              Henüz özel ödeme bağlantısı oluşturulmadı.
                            </td>
                          </tr>
                        ) : (
                          overview.paymentLinks.map((pl) => {
                            const url = `${window.location.origin}/pay/${pl.token}`;
                            return (
                              <tr key={pl.id}>
                                <td className="py-3 px-4 font-mono text-[12px]">{pl.referenceCode}</td>
                                <td className="py-3 px-4">
                                  <div className="font-medium text-[#141312]">{pl.customerName}</div>
                                  <div className="text-[11px] text-[#66605A]">{pl.country} · {pl.dueDate}</div>
                                </td>
                                <td className="py-3 px-4 text-[12px]">{PAYMENT_LINK_TYPE_LABELS[pl.type]?.tr}</td>
                                <td className="py-3 px-4 text-right tabular-nums font-medium">
                                  {formatExactMoney(pl.amount, pl.currency, 'tr')}
                                </td>
                                <td className="py-3 px-4 text-[12px]">{pl.status}</td>
                                <td className="py-3 px-4">
                                  <div className="flex items-center justify-end gap-2">
                                    <button onClick={() => copyLinkUrl(pl.token)} className="px-2.5 py-1.5 border border-[#DDD6CA] text-[11px] inline-flex items-center gap-1">
                                      <Copy className="w-3 h-3" /> Kopyala
                                    </button>
                                    <a
                                      href={buildWhatsappUrl(pl.customerPhone || overview.settings.whatsappNumber, `Sayın ${pl.customerName}, ${pl.description} için HALİME KESKİN güvenli ödeme bağlantınız (${pl.amount} ${pl.currency}): ${url}`)}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="px-2.5 py-1.5 border border-[#DDD6CA] text-[11px] inline-flex items-center gap-1"
                                    >
                                      <MessageCircle className="w-3 h-3" /> WhatsApp
                                    </a>
                                    <button onClick={() => navigate({ view: 'pay', token: pl.token })} className="px-2.5 py-1.5 bg-[#141312] text-[#FAF9F7] text-[11px]">
                                      Aç
                                    </button>
                                    {pl.status !== 'paid' && (
                                      <button
                                        onClick={async () => {
                                          await apiRequest(`/api/admin/pay-links/${pl.id}`, { method: 'PUT', body: JSON.stringify({ status: 'paid' }) }, authToken);
                                          loadOverview();
                                          showToast('Tahsil edildi olarak işaretlendi.', 'success');
                                        }}
                                        className="px-2.5 py-1.5 border border-[#8A6D3B] text-[#8A6D3B] text-[11px]"
                                      >
                                        Tahsil Edildi
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ORDERS */}
              {tab === 'orders' && (
                <div className="bg-[#FFFFFF] border border-[#E5DFD6] overflow-x-auto">
                  <table className="w-full text-[13px] text-left">
                    <thead className="border-b border-[#E5DFD6] text-[#66605A] text-[12px]">
                      <tr>
                        <th className="py-3 px-4">Sipariş No</th>
                        <th className="py-3 px-4">Müşteri</th>
                        <th className="py-3 px-4 text-right">Tutar</th>
                        <th className="py-3 px-4">Durum</th>
                        <th className="py-3 px-4">Kargo Takip</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE5DC]">
                      {overview.orders.length === 0 ? (
                        <tr><td colSpan={5} className="py-10 text-center text-[#66605A]">Henüz sipariş bulunmuyor.</td></tr>
                      ) : overview.orders.map((ord) => (
                        <tr key={ord.id}>
                          <td className="py-3 px-4 font-mono text-[12px]">{ord.orderNumber}</td>
                          <td className="py-3 px-4">
                            <div className="font-medium">{ord.address.fullName}</div>
                            <div className="text-[11px] text-[#66605A]">{ord.address.city} / {ord.shippingZoneCode}</div>
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums">{formatExactMoney(ord.total, ord.currency, 'tr')}</td>
                          <td className="py-3 px-4">
                            <select
                              value={ord.orderStatus}
                              onChange={async (e) => {
                                await apiRequest(`/api/admin/orders/${ord.id}`, { method: 'PUT', body: JSON.stringify({ orderStatus: e.target.value as OrderStatus }) }, authToken);
                                loadOverview();
                              }}
                              className="border border-[#DDD6CA] px-2 py-1 text-[12px]"
                            >
                              {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
                                <option key={k} value={k}>{v.tr}</option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 px-4">
                            <input
                              defaultValue={ord.trackingNumber || ''}
                              placeholder="Takip no gir & Enter"
                              onKeyDown={async (e) => {
                                if (e.key === 'Enter') {
                                  await apiRequest(`/api/admin/orders/${ord.id}`, { method: 'PUT', body: JSON.stringify({ trackingNumber: (e.target as HTMLInputElement).value, carrierName: 'DHL / Yurtiçi' }) }, authToken);
                                  showToast('Kargo takip kaydedildi.', 'success');
                                }
                              }}
                              className="border border-[#DDD6CA] px-2 py-1 text-[12px] w-44"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* APPOINTMENTS */}
              {tab === 'appointments' && (
                <div className="bg-[#FFFFFF] border border-[#E5DFD6] overflow-x-auto">
                  <table className="w-full text-[13px] text-left">
                    <thead className="border-b border-[#E5DFD6] text-[#66605A] text-[12px]">
                      <tr>
                        <th className="py-3 px-4">Kod</th>
                        <th className="py-3 px-4">Müşteri</th>
                        <th className="py-3 px-4">Hizmet</th>
                        <th className="py-3 px-4">Tarih / Saat</th>
                        <th className="py-3 px-4">Durum</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE5DC]">
                      {overview.appointments.length === 0 ? (
                        <tr><td colSpan={5} className="py-10 text-center text-[#66605A]">Henüz randevu talebi bulunmuyor.</td></tr>
                      ) : overview.appointments.map((apt) => (
                        <tr key={apt.id}>
                          <td className="py-3 px-4 font-mono text-[12px]">{apt.code}</td>
                          <td className="py-3 px-4">
                            <div className="font-medium">{apt.customerName}</div>
                            <div className="text-[11px] text-[#66605A]">{apt.phone} · {apt.cityCountry}</div>
                          </td>
                          <td className="py-3 px-4">{tLoc(APPOINTMENT_SERVICE_LABELS[apt.serviceType], lang)}</td>
                          <td className="py-3 px-4 tabular-nums">{apt.preferredDate} · {apt.preferredTime}</td>
                          <td className="py-3 px-4">
                            <select
                              value={apt.status}
                              onChange={async (e) => {
                                await apiRequest(`/api/admin/appointments/${apt.id}`, { method: 'PUT', body: JSON.stringify({ status: e.target.value }) }, authToken);
                                loadOverview();
                              }}
                              className="border border-[#DDD6CA] px-2 py-1 text-[12px]"
                            >
                              <option value="pending">Bekliyor</option>
                              <option value="confirmed">Onaylandı</option>
                              <option value="completed">Tamamlandı</option>
                              <option value="cancelled">İptal</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* PRODUCTS */}
              {tab === 'products' && (
                <div className="space-y-6">
                  <form onSubmit={handleCreateProduct} className="bg-[#FFFFFF] border border-[#E5DFD6] p-6 space-y-4">
                    <h2 className="font-display text-[24px] text-[#141312]">Yeni Ürün Ekle</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <input required placeholder="Ürün Adı (TR) *" value={newProd.titleTr} onChange={(e) => setNewProd({ ...newProd, titleTr: e.target.value })} className="min-h-[42px] px-3 border border-[#DDD6CA] text-[13px]" />
                      <input placeholder="Product Title (EN)" value={newProd.titleEn} onChange={(e) => setNewProd({ ...newProd, titleEn: e.target.value })} className="min-h-[42px] px-3 border border-[#DDD6CA] text-[13px]" />
                      <select value={newProd.categoryId} onChange={(e) => setNewProd({ ...newProd, categoryId: e.target.value })} className="min-h-[42px] px-3 border border-[#DDD6CA] text-[13px]">
                        {overview.categories.filter((c) => c.parentId === null).map((c) => (
                          <option key={c.id} value={c.id}>{c.name.tr}</option>
                        ))}
                      </select>
                      <input required type="number" placeholder="Fiyat (TRY) *" value={newProd.priceTRY} onChange={(e) => setNewProd({ ...newProd, priceTRY: e.target.value })} className="min-h-[42px] px-3 border border-[#DDD6CA] text-[13px]" />
                      <input placeholder="SKU Kodu" value={newProd.sku} onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })} className="min-h-[42px] px-3 border border-[#DDD6CA] text-[13px]" />
                      <input placeholder="Görsel URL" value={newProd.image} onChange={(e) => setNewProd({ ...newProd, image: e.target.value })} className="min-h-[42px] px-3 border border-[#DDD6CA] text-[13px]" />
                    </div>
                    <div className="flex flex-wrap gap-5 text-[13px]">
                      <label className="flex items-center gap-2"><input type="checkbox" checked={newProd.isCouture} onChange={(e) => setNewProd({ ...newProd, isCouture: e.target.checked })} /> Haute Couture</label>
                      <label className="flex items-center gap-2"><input type="checkbox" checked={newProd.isNew} onChange={(e) => setNewProd({ ...newProd, isNew: e.target.checked })} /> Yeni Sezon</label>
                      <label className="flex items-center gap-2"><input type="checkbox" checked={newProd.isFeatured} onChange={(e) => setNewProd({ ...newProd, isFeatured: e.target.checked })} /> Öne Çıkan</label>
                    </div>
                    <button type="submit" className="min-h-[44px] px-6 bg-[#141312] text-[#FAF9F7] text-[13px]">Ürünü Kaydet</button>
                  </form>

                  <div className="bg-[#FFFFFF] border border-[#E5DFD6] overflow-x-auto">
                    <table className="w-full text-[13px] text-left">
                      <thead className="border-b border-[#E5DFD6] text-[#66605A] text-[12px]">
                        <tr>
                          <th className="py-3 px-4">SKU</th>
                          <th className="py-3 px-4">Ürün</th>
                          <th className="py-3 px-4 text-right">Fiyat</th>
                          <th className="py-3 px-4 text-right">Stok</th>
                          <th className="py-3 px-4 text-right">Sil</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE5DC]">
                        {overview.products.map((p) => (
                          <tr key={p.id}>
                            <td className="py-3 px-4 font-mono text-[12px]">{p.sku}</td>
                            <td className="py-3 px-4 font-medium">{p.title.tr}</td>
                            <td className="py-3 px-4 text-right tabular-nums">{formatExactMoney(p.priceTRY, 'TRY', 'tr')}</td>
                            <td className="py-3 px-4 text-right tabular-nums">{p.variants.reduce((a, v) => a + v.stock, 0)}</td>
                            <td className="py-3 px-4 text-right">
                              <button
                                onClick={async () => {
                                  await apiRequest(`/api/admin/products/${p.id}`, { method: 'DELETE' }, authToken);
                                  loadOverview();
                                  reloadBootstrap();
                                }}
                                className="p-1.5 text-[#8A837B] hover:text-red-700"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* CATEGORIES */}
              {tab === 'categories' && (
                <div className="space-y-6">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await apiRequest('/api/admin/categories', { method: 'POST', body: JSON.stringify({ name: { tr: newCat.nameTr, en: newCat.nameEn || newCat.nameTr }, parentId: newCat.parentId || null }) }, authToken);
                      setNewCat({ nameTr: '', nameEn: '', parentId: '' });
                      loadOverview();
                      reloadBootstrap();
                      showToast('Kategori eklendi.', 'success');
                    }}
                    className="bg-[#FFFFFF] border border-[#E5DFD6] p-6 grid grid-cols-1 md:grid-cols-4 gap-4"
                  >
                    <input required placeholder="Kategori Adı (TR)" value={newCat.nameTr} onChange={(e) => setNewCat({ ...newCat, nameTr: e.target.value })} className="min-h-[42px] px-3 border border-[#DDD6CA] text-[13px]" />
                    <input placeholder="Category Name (EN)" value={newCat.nameEn} onChange={(e) => setNewCat({ ...newCat, nameEn: e.target.value })} className="min-h-[42px] px-3 border border-[#DDD6CA] text-[13px]" />
                    <select value={newCat.parentId} onChange={(e) => setNewCat({ ...newCat, parentId: e.target.value })} className="min-h-[42px] px-3 border border-[#DDD6CA] text-[13px]">
                      <option value="">Ana Kategori</option>
                      {overview.categories.filter((c) => c.parentId === null).map((c) => (
                        <option key={c.id} value={c.id}>Üst: {c.name.tr}</option>
                      ))}
                    </select>
                    <button type="submit" className="min-h-[42px] bg-[#141312] text-[#FAF9F7] text-[13px]">Ekle</button>
                  </form>
                  <div className="bg-[#FFFFFF] border border-[#E5DFD6] divide-y divide-[#EAE5DC]">
                    {overview.categories.map((c) => (
                      <div key={c.id} className="px-4 py-3 flex items-center justify-between text-[13px]">
                        <span className={c.parentId ? 'pl-6 text-[#66605A]' : 'font-medium text-[#141312]'}>
                          {c.parentId ? '— ' : ''}{c.name.tr} / {c.name.en}
                        </span>
                        <button
                          onClick={async () => {
                            await apiRequest(`/api/admin/categories/${c.id}`, { method: 'DELETE' }, authToken);
                            loadOverview();
                            reloadBootstrap();
                          }}
                          className="text-[#8A837B] hover:text-red-700 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* CUSTOMERS */}
              {tab === 'customers' && (
                <div className="bg-[#FFFFFF] border border-[#E5DFD6] overflow-x-auto">
                  <table className="w-full text-[13px] text-left">
                    <thead className="border-b border-[#E5DFD6] text-[#66605A] text-[12px]">
                      <tr>
                        <th className="py-3 px-4">Ad Soyad</th>
                        <th className="py-3 px-4">E-posta</th>
                        <th className="py-3 px-4">Grup</th>
                        <th className="py-3 px-4 text-right">Sipariş</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE5DC]">
                      {overview.customers.length === 0 ? (
                        <tr><td colSpan={4} className="py-10 text-center text-[#66605A]">Henüz kayıtlı üye bulunmuyor.</td></tr>
                      ) : overview.customers.map((u) => (
                        <tr key={u.id}>
                          <td className="py-3 px-4 font-medium">{u.fullName}</td>
                          <td className="py-3 px-4 text-[#66605A]">{u.email}</td>
                          <td className="py-3 px-4">
                            <select
                              value={u.group}
                              onChange={async (e) => {
                                await apiRequest(`/api/admin/customers/${u.id}`, { method: 'PUT', body: JSON.stringify({ group: e.target.value }) }, authToken);
                                loadOverview();
                              }}
                              className="border border-[#DDD6CA] px-2 py-1 text-[12px]"
                            >
                              <option value="retail">Perakende</option>
                              <option value="wholesale">Toptan</option>
                              <option value="vip_couture">VIP Couture</option>
                            </select>
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums">{u.orderCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* COUPONS */}
              {tab === 'coupons' && (
                <div className="space-y-6">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await apiRequest('/api/admin/coupons', { method: 'POST', body: JSON.stringify({ code: newCoupon.code, type: newCoupon.type, value: Number(newCoupon.value), minSpendTRY: Number(newCoupon.minSpendTRY), description: { tr: newCoupon.descriptionTr, en: newCoupon.descriptionTr } }) }, authToken);
                      setNewCoupon({ code: '', type: 'percent', value: '10', minSpendTRY: '5000', descriptionTr: '' });
                      loadOverview();
                      showToast('Kupon oluşturuldu.', 'success');
                    }}
                    className="bg-[#FFFFFF] border border-[#E5DFD6] p-6 grid grid-cols-1 md:grid-cols-5 gap-3"
                  >
                    <input required placeholder="KOD" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} className="min-h-[42px] px-3 border border-[#DDD6CA] text-[13px] uppercase" />
                    <select value={newCoupon.type} onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value as 'percent' | 'fixed_try' })} className="min-h-[42px] px-3 border border-[#DDD6CA] text-[13px]">
                      <option value="percent">Yüzde (%)</option>
                      <option value="fixed_try">Sabit (TRY)</option>
                    </select>
                    <input required type="number" placeholder="Değer" value={newCoupon.value} onChange={(e) => setNewCoupon({ ...newCoupon, value: e.target.value })} className="min-h-[42px] px-3 border border-[#DDD6CA] text-[13px]" />
                    <input placeholder="Min Sepet (TRY)" value={newCoupon.minSpendTRY} onChange={(e) => setNewCoupon({ ...newCoupon, minSpendTRY: e.target.value })} className="min-h-[42px] px-3 border border-[#DDD6CA] text-[13px]" />
                    <button type="submit" className="min-h-[42px] bg-[#141312] text-[#FAF9F7] text-[13px]">Kupon Ekle</button>
                  </form>
                  <div className="bg-[#FFFFFF] border border-[#E5DFD6] divide-y divide-[#EAE5DC]">
                    {overview.coupons.map((cp) => (
                      <div key={cp.id} className="p-4 flex items-center justify-between text-[13px]">
                        <div>
                          <span className="font-mono font-medium">{cp.code}</span>
                          <span className="ml-3 text-[#66605A]">{cp.type === 'percent' ? `%${cp.value}` : `${cp.value} TL`} · Kullanım: {cp.usedCount}/{cp.usageLimit}</span>
                        </div>
                        <button
                          onClick={async () => {
                            await apiRequest(`/api/admin/coupons/${cp.id}`, { method: 'DELETE' }, authToken);
                            loadOverview();
                          }}
                          className="text-[#8A837B] hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* HOME CMS & BANNERS */}
              {tab === 'cms' && (
                <div className="space-y-8">
                  <div className="space-y-4">
                    <div className="flex flex-wrap justify-between items-center gap-3">
                      <p className="text-[13px] text-[#5B4636]">Ana sayfa bölümlerini sıralayın, masaüstü/mobil görselleri bağımsız yükleyin ve metinleri düzenleyin.</p>
                      <button onClick={saveCmsSections} className="min-h-[44px] px-6 bg-[#231C16] text-[#FAF6F0] text-[13px] hover:bg-[#5B4636]">Değişiklikleri Yayınla</button>
                    </div>
                    {cmsDraft.map((sec, idx) => {
                      const deskBusy = cmsUploadingKey === `sec:${sec.id}:desktopImage`;
                      const mobBusy = cmsUploadingKey === `sec:${sec.id}:mobileImage`;
                      return (
                        <div key={sec.id} className="bg-[#FFFFFF] border border-[#E0D5C5] p-5 space-y-3">
                          <div className="flex items-center justify-between">
                            <strong className="text-[13px] font-medium text-[#231C16]">{idx + 1}. {sec.title.tr || sec.type} <span className="text-[#6B5D50] font-normal">({sec.type})</span></strong>
                            <div className="flex items-center gap-2">
                              <label className="text-[12px] flex items-center gap-1.5">
                                <input
                                  type="checkbox"
                                  checked={sec.active}
                                  onChange={(e) => {
                                    const next = [...cmsDraft];
                                    next[idx] = { ...sec, active: e.target.checked };
                                    setCmsDraft(next);
                                  }}
                                />
                                Yayında
                              </label>
                              <button onClick={() => moveSection(idx, -1)} className="p-1.5 border border-[#E0D5C5]"><ArrowUp className="w-3.5 h-3.5" /></button>
                              <button onClick={() => moveSection(idx, 1)} className="p-1.5 border border-[#E0D5C5]"><ArrowDown className="w-3.5 h-3.5" /></button>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]">
                            <input
                              value={sec.title.tr}
                              onChange={(e) => {
                                const next = [...cmsDraft];
                                next[idx] = { ...sec, title: { ...sec.title, tr: e.target.value } };
                                setCmsDraft(next);
                              }}
                              placeholder="Başlık (TR)"
                              className="min-h-[40px] px-3 border border-[#E0D5C5]"
                            />
                            <input
                              value={sec.title.en}
                              onChange={(e) => {
                                const next = [...cmsDraft];
                                next[idx] = { ...sec, title: { ...sec.title, en: e.target.value } };
                                setCmsDraft(next);
                              }}
                              placeholder="Title (EN)"
                              className="min-h-[40px] px-3 border border-[#E0D5C5]"
                            />
                            <textarea
                              rows={2}
                              value={sec.subtitle.tr}
                              onChange={(e) => {
                                const next = [...cmsDraft];
                                next[idx] = { ...sec, subtitle: { ...sec.subtitle, tr: e.target.value } };
                                setCmsDraft(next);
                              }}
                              placeholder="Açıklama (TR)"
                              className="p-2.5 border border-[#E0D5C5]"
                            />
                            <textarea
                              rows={2}
                              value={sec.subtitle.en}
                              onChange={(e) => {
                                const next = [...cmsDraft];
                                next[idx] = { ...sec, subtitle: { ...sec.subtitle, en: e.target.value } };
                                setCmsDraft(next);
                              }}
                              placeholder="Subtitle (EN)"
                              className="p-2.5 border border-[#E0D5C5]"
                            />
                            <input
                              value={sec.ctaLabel.tr}
                              onChange={(e) => {
                                const next = [...cmsDraft];
                                next[idx] = { ...sec, ctaLabel: { ...sec.ctaLabel, tr: e.target.value } };
                                setCmsDraft(next);
                              }}
                              placeholder="Buton Metni (TR)"
                              className="min-h-[40px] px-3 border border-[#E0D5C5]"
                            />
                            <input
                              value={sec.ctaHref}
                              onChange={(e) => {
                                const next = [...cmsDraft];
                                next[idx] = { ...sec, ctaHref: e.target.value };
                                setCmsDraft(next);
                              }}
                              placeholder="Hedef Bağlantı (örn. couture?collection=nisanlik-koleksiyonu)"
                              className="min-h-[40px] px-3 border border-[#E0D5C5]"
                            />
                            {sec.type !== 'hero' && (
                              <>
                                <div className="space-y-1.5">
                                  <span className="text-[11px] text-[#6B5D50]">Masaüstü Görseli</span>
                                  <div className="flex gap-2">
                                    <input
                                      value={sec.desktopImage}
                                      onChange={(e) => {
                                        const next = [...cmsDraft];
                                        next[idx] = { ...sec, desktopImage: e.target.value };
                                        setCmsDraft(next);
                                      }}
                                      placeholder="Masaüstü Görsel URL"
                                      className="flex-1 min-w-0 min-h-[38px] px-3 border border-[#E0D5C5] text-[12px]"
                                    />
                                    <label className="min-h-[38px] px-3 border border-[#231C16] bg-[#FFFFFF] text-[#231C16] hover:bg-[#231C16] hover:text-[#FAF6F0] transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap text-[12px]">
                                      <Upload className="w-3.5 h-3.5" />
                                      <span>{deskBusy ? 'Yükleniyor...' : 'Görsel Yükle'}</span>
                                      <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        disabled={deskBusy}
                                        className="hidden"
                                        onChange={(e) => {
                                          const f = e.target.files?.[0];
                                          e.target.value = '';
                                          handleSectionImageUpload(idx, 'desktopImage', f);
                                        }}
                                      />
                                    </label>
                                  </div>
                                </div>
                                <div className="space-y-1.5">
                                  <span className="text-[11px] text-[#6B5D50]">Mobil Görseli</span>
                                  <div className="flex gap-2">
                                    <input
                                      value={sec.mobileImage}
                                      onChange={(e) => {
                                        const next = [...cmsDraft];
                                        next[idx] = { ...sec, mobileImage: e.target.value };
                                        setCmsDraft(next);
                                      }}
                                      placeholder="Mobil Görsel URL"
                                      className="flex-1 min-w-0 min-h-[38px] px-3 border border-[#E0D5C5] text-[12px]"
                                    />
                                    <label className="min-h-[38px] px-3 border border-[#231C16] bg-[#FFFFFF] text-[#231C16] hover:bg-[#231C16] hover:text-[#FAF6F0] transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap text-[12px]">
                                      <Upload className="w-3.5 h-3.5" />
                                      <span>{mobBusy ? 'Yükleniyor...' : 'Görsel Yükle'}</span>
                                      <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        disabled={mobBusy}
                                        className="hidden"
                                        onChange={(e) => {
                                          const f = e.target.files?.[0];
                                          e.target.value = '';
                                          handleSectionImageUpload(idx, 'mobileImage', f);
                                        }}
                                      />
                                    </label>
                                  </div>
                                </div>
                              </>
                            )}
                          </div>
                          {sec.type === 'hero' && (
                            <AdminHeroEditor
                              section={sec}
                              authToken={authToken || ''}
                              onChange={(nextSection) => {
                                const next = [...cmsDraft];
                                next[idx] = nextSection;
                                setCmsDraft(next);
                              }}
                              onToast={showToast}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Collection Pages Management */}
                  <div className="space-y-4 pt-6 border-t border-[#E0D5C5]">
                    <div>
                      <h2 className="font-display text-[26px] text-[#231C16]">Koleksiyon Sayfaları Yönetimi</h2>
                      <p className="text-[13px] text-[#6B5D50]">Nişanlık, Gelinlik, Abiye ve Özel Tasarım sayfalarının görsellerini, hikâyelerini ve lookbook galerilerini bağımsız olarak güncelleyin.</p>
                    </div>
                    {collectionsDraft.map((col, idx) => {
                      const heroBusy = cmsUploadingKey === `col:${col.id}:hero`;
                      const galBusy = cmsUploadingKey === `col:${col.id}:gal`;
                      return (
                        <div key={col.id} className="bg-[#FFFFFF] border border-[#E0D5C5] p-5 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EFE7DA]">
                            <div className="flex items-center gap-3 min-w-0">
                              <img src={col.heroImage} alt={col.title.tr} className="w-12 h-16 object-cover border border-[#E0D5C5] shrink-0" />
                              <div>
                                <div className="font-medium text-[14px] text-[#231C16]">{col.title.tr}</div>
                                <div className="text-[11px] text-[#6B5D50]">Sayfa: #couture?collection={col.slug}</div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => saveCollection(col)}
                              className="min-h-[40px] px-5 bg-[#231C16] text-[#FAF6F0] text-[12px] hover:bg-[#5B4636]"
                            >
                              Koleksiyonu Kaydet
                            </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]">
                            <input
                              value={col.title.tr}
                              onChange={(e) => {
                                const next = [...collectionsDraft];
                                next[idx] = { ...col, title: { ...col.title, tr: e.target.value } };
                                setCollectionsDraft(next);
                              }}
                              placeholder="Koleksiyon Adı (TR)"
                              className="min-h-[40px] px-3 border border-[#E0D5C5]"
                            />
                            <input
                              value={col.title.en}
                              onChange={(e) => {
                                const next = [...collectionsDraft];
                                next[idx] = { ...col, title: { ...col.title, en: e.target.value } };
                                setCollectionsDraft(next);
                              }}
                              placeholder="Collection Title (EN)"
                              className="min-h-[40px] px-3 border border-[#E0D5C5]"
                            />
                            <input
                              value={col.subtitle.tr}
                              onChange={(e) => {
                                const next = [...collectionsDraft];
                                next[idx] = { ...col, subtitle: { ...col.subtitle, tr: e.target.value } };
                                setCollectionsDraft(next);
                              }}
                              placeholder="Alt Başlık (TR)"
                              className="min-h-[40px] px-3 border border-[#E0D5C5]"
                            />
                            <input
                              value={col.subtitle.en}
                              onChange={(e) => {
                                const next = [...collectionsDraft];
                                next[idx] = { ...col, subtitle: { ...col.subtitle, en: e.target.value } };
                                setCollectionsDraft(next);
                              }}
                              placeholder="Subtitle (EN)"
                              className="min-h-[40px] px-3 border border-[#E0D5C5]"
                            />
                            <textarea
                              rows={2}
                              value={col.story.tr}
                              onChange={(e) => {
                                const next = [...collectionsDraft];
                                next[idx] = { ...col, story: { ...col.story, tr: e.target.value } };
                                setCollectionsDraft(next);
                              }}
                              placeholder="Koleksiyon Hikâyesi (TR)"
                              className="p-2.5 border border-[#E0D5C5]"
                            />
                            <textarea
                              rows={2}
                              value={col.craftNotes.tr}
                              onChange={(e) => {
                                const next = [...collectionsDraft];
                                next[idx] = { ...col, craftNotes: { ...col.craftNotes, tr: e.target.value } };
                                setCollectionsDraft(next);
                              }}
                              placeholder="Atölye Notu (TR)"
                              className="p-2.5 border border-[#E0D5C5]"
                            />
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[12px]">
                            <div className="space-y-1.5">
                              <span className="text-[#5B4636] font-medium">Ana Koleksiyon Görseli</span>
                              <div className="flex gap-2">
                                <input
                                  value={col.heroImage}
                                  onChange={(e) => {
                                    const next = [...collectionsDraft];
                                    next[idx] = { ...col, heroImage: e.target.value };
                                    setCollectionsDraft(next);
                                  }}
                                  className="flex-1 min-w-0 min-h-[38px] px-2.5 border border-[#E0D5C5]"
                                />
                                <label className="min-h-[38px] px-3 border border-[#231C16] bg-[#FFFFFF] text-[#231C16] hover:bg-[#231C16] hover:text-[#FAF6F0] flex items-center gap-1.5 cursor-pointer shrink-0">
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>{heroBusy ? 'Yükleniyor...' : 'Yükle'}</span>
                                  <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    disabled={heroBusy}
                                    className="hidden"
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      e.target.value = '';
                                      handleCollectionImageUpload(idx, f, false);
                                    }}
                                  />
                                </label>
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <span className="text-[#5B4636] font-medium">Lookbook Galerisine Görsel Ekle ({(col.gallery || []).length})</span>
                              <div className="flex flex-wrap items-center gap-2">
                                {(col.gallery || []).map((gUrl, gi) => (
                                  <div key={`${col.id}-g-${gi}`} className="relative group">
                                    <img src={gUrl} alt="" className="w-10 h-12 object-cover border border-[#E0D5C5]" />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = [...collectionsDraft];
                                        next[idx] = { ...col, gallery: col.gallery.filter((_, k) => k !== gi) };
                                        setCollectionsDraft(next);
                                      }}
                                      aria-label="Görseli kaldır"
                                      className="absolute -top-1.5 -right-1.5 bg-[#231C16] text-[#FAF6F0] p-0.5 rounded-full opacity-90 hover:opacity-100"
                                    >
                                      <X className="w-2.5 h-2.5" />
                                    </button>
                                  </div>
                                ))}
                                <label className="min-h-[38px] px-3 border border-[#E0D5C5] bg-[#FAF6F0] text-[#231C16] hover:border-[#231C16] flex items-center gap-1.5 cursor-pointer shrink-0">
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>{galBusy ? 'Yükleniyor...' : 'Galeri Görseli'}</span>
                                  <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    disabled={galBusy}
                                    className="hidden"
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      e.target.value = '';
                                      handleCollectionImageUpload(idx, f, true);
                                    }}
                                  />
                                </label>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* JOURNAL / BLOG */}
              {tab === 'journal' && (
                <div className="space-y-6">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await apiRequest('/api/admin/blog', { method: 'POST', body: JSON.stringify({ title: { tr: newBlog.titleTr, en: newBlog.titleTr }, excerpt: { tr: newBlog.excerptTr, en: newBlog.excerptTr }, content: { tr: newBlog.contentTr, en: newBlog.contentTr }, image: newBlog.image }) }, authToken);
                      setNewBlog({ ...newBlog, titleTr: '', excerptTr: '', contentTr: '' });
                      loadOverview();
                      reloadBootstrap();
                      showToast('Yazı yayınlandı.', 'success');
                    }}
                    className="bg-[#FFFFFF] border border-[#E5DFD6] p-6 space-y-3"
                  >
                    <input required placeholder="Başlık" value={newBlog.titleTr} onChange={(e) => setNewBlog({ ...newBlog, titleTr: e.target.value })} className="w-full min-h-[42px] px-3 border border-[#DDD6CA] text-[13px]" />
                    <input placeholder="Kısa Özet" value={newBlog.excerptTr} onChange={(e) => setNewBlog({ ...newBlog, excerptTr: e.target.value })} className="w-full min-h-[42px] px-3 border border-[#DDD6CA] text-[13px]" />
                    <textarea rows={3} placeholder="İçerik" value={newBlog.contentTr} onChange={(e) => setNewBlog({ ...newBlog, contentTr: e.target.value })} className="w-full p-3 border border-[#DDD6CA] text-[13px]" />
                    <button type="submit" className="min-h-[44px] px-6 bg-[#141312] text-[#FAF9F7] text-[13px]">Yayınla</button>
                  </form>
                  <div className="bg-[#FFFFFF] border border-[#E5DFD6] divide-y divide-[#EAE5DC]">
                    {overview.blogPosts.map((bp) => (
                      <div key={bp.id} className="p-4 flex items-center justify-between text-[13px]">
                        <div>
                          <div className="font-medium">{bp.title.tr}</div>
                          <div className="text-[11px] text-[#66605A]">{bp.publishedAt}</div>
                        </div>
                        <button onClick={async () => { await apiRequest(`/api/admin/blog/${bp.id}`, { method: 'DELETE' }, authToken); loadOverview(); reloadBootstrap(); }} className="text-[#8A837B] hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* INSTAGRAM INTEGRATION */}
              {tab === 'instagram' && authToken && (
                <AdminInstagramPanel
                  authToken={authToken}
                  products={overview.products}
                  onChanged={() => {
                    reloadBootstrap();
                  }}
                  showToast={showToast}
                />
              )}

              {/* INTL & CURRENCIES */}
              {tab === 'intl' && settingsDraft && (
                <div className="space-y-6">
                  <div className="bg-[#FFFFFF] border border-[#E5DFD6] p-6 space-y-4">
                    <h2 className="font-display text-[24px] text-[#141312]">Döviz Kurları (1 TRY Bazında)</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[13px]">
                      <label className="space-y-1"><span className="text-[#66605A]">TRY</span><input disabled value="1" className="w-full min-h-[42px] px-3 border border-[#E5DFD6] bg-[#FAF9F7]" /></label>
                      <label className="space-y-1"><span className="text-[#66605A]">USD Oranı</span><input type="number" step="0.001" value={settingsDraft.exchangeRates.USD} onChange={(e) => setSettingsDraft({ ...settingsDraft, exchangeRates: { ...settingsDraft.exchangeRates, USD: Number(e.target.value) } })} className="w-full min-h-[42px] px-3 border border-[#DDD6CA]" /></label>
                      <label className="space-y-1"><span className="text-[#66605A]">EUR Oranı</span><input type="number" step="0.001" value={settingsDraft.exchangeRates.EUR} onChange={(e) => setSettingsDraft({ ...settingsDraft, exchangeRates: { ...settingsDraft.exchangeRates, EUR: Number(e.target.value) } })} className="w-full min-h-[42px] px-3 border border-[#DDD6CA]" /></label>
                    </div>
                    <button onClick={saveSettings} className="min-h-[44px] px-6 bg-[#141312] text-[#FAF9F7] text-[13px]">Kurları Kaydet</button>
                  </div>
                  <div className="bg-[#FFFFFF] border border-[#E5DFD6] p-6 space-y-3">
                    <h2 className="font-display text-[24px] text-[#141312]">Uluslararası Kargo Bölgeleri</h2>
                    {overview.shippingZones.map((z) => (
                      <div key={z.id} className="py-3 border-b last:border-b-0 border-[#EAE5DC] flex flex-wrap justify-between text-[13px] gap-2">
                        <div><strong>{z.name.tr}</strong> ({z.countries.join(', ')})</div>
                        <div className="tabular-nums text-[#66605A]">{z.rateTRY === 0 ? 'Ücretsiz' : `${z.rateTRY} TL`} · {z.estimatedDays.tr}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SETTINGS */}
              {tab === 'settings' && settingsDraft && (
                <div className="bg-[#FFFFFF] border border-[#E5DFD6] p-6 space-y-5 text-[13px]">
                  <h2 className="font-display text-[26px] text-[#141312]">Genel Mağaza, Şirket & SEO Ayarları</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="space-y-1"><span className="text-[#66605A]">Marka Adı</span><input value={settingsDraft.brandName} onChange={(e) => setSettingsDraft({ ...settingsDraft, brandName: e.target.value })} className="w-full min-h-[42px] px-3 border border-[#DDD6CA]" /></label>
                    <label className="space-y-1"><span className="text-[#66605A]">Resmî Şirket Unvanı</span><input value={settingsDraft.legalCompanyName} onChange={(e) => setSettingsDraft({ ...settingsDraft, legalCompanyName: e.target.value })} className="w-full min-h-[42px] px-3 border border-[#DDD6CA]" /></label>
                    <label className="space-y-1"><span className="text-[#66605A]">WhatsApp Numarası</span><input value={settingsDraft.whatsappNumber} onChange={(e) => setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })} className="w-full min-h-[42px] px-3 border border-[#DDD6CA]" /></label>
                    <label className="space-y-1"><span className="text-[#66605A]">Destek E-posta</span><input value={settingsDraft.supportEmail} onChange={(e) => setSettingsDraft({ ...settingsDraft, supportEmail: e.target.value })} className="w-full min-h-[42px] px-3 border border-[#DDD6CA]" /></label>
                    <label className="space-y-1"><span className="text-[#66605A]">Vergi Dairesi</span><input value={settingsDraft.taxOffice} onChange={(e) => setSettingsDraft({ ...settingsDraft, taxOffice: e.target.value })} className="w-full min-h-[42px] px-3 border border-[#DDD6CA]" /></label>
                    <label className="space-y-1"><span className="text-[#66605A]">Vergi Numarası</span><input value={settingsDraft.taxNumber} onChange={(e) => setSettingsDraft({ ...settingsDraft, taxNumber: e.target.value })} className="w-full min-h-[42px] px-3 border border-[#DDD6CA]" /></label>
                    <label className="space-y-1"><span className="text-[#66605A]">GA4 Ölçüm Kimliği</span><input value={settingsDraft.seo.ga4MeasurementId} onChange={(e) => setSettingsDraft({ ...settingsDraft, seo: { ...settingsDraft.seo, ga4MeasurementId: e.target.value } })} placeholder="G-XXXXXXXXXX" className="w-full min-h-[42px] px-3 border border-[#DDD6CA]" /></label>
                    <label className="space-y-1"><span className="text-[#66605A]">Meta Pixel ID</span><input value={settingsDraft.seo.metaPixelId} onChange={(e) => setSettingsDraft({ ...settingsDraft, seo: { ...settingsDraft.seo, metaPixelId: e.target.value } })} className="w-full min-h-[42px] px-3 border border-[#DDD6CA]" /></label>
                  </div>
                  <label className="block space-y-1">
                    <span className="text-[#66605A]">Üst Duyuru Bandı (TR)</span>
                    <input value={settingsDraft.announcementBar.text.tr} onChange={(e) => setSettingsDraft({ ...settingsDraft, announcementBar: { ...settingsDraft.announcementBar, text: { ...settingsDraft.announcementBar.text, tr: e.target.value } } })} className="w-full min-h-[42px] px-3 border border-[#DDD6CA]" />
                  </label>
                  <button onClick={saveSettings} className="min-h-[46px] px-7 bg-[#141312] text-[#FAF9F7] text-[13px]">Ayarları Kaydet</button>
                </div>
              )}
            </div>
          ) : null}
        </main>
      </div>
    </div>
  );
}
