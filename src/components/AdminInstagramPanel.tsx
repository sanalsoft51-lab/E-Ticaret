import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Instagram,
  Link2,
  Play,
  RefreshCw,
  Search,
  ShoppingBag,
  Star,
  Unlink,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import type {
  InstagramAccount,
  InstagramAccountKey,
  InstagramCategoryTag,
  InstagramMediaItem,
  InstagramSyncState,
  Product,
} from '../shared/types.ts';

interface AdminInstagramPanelProps {
  authToken: string;
  products: Product[];
  onChanged: () => void;
  showToast: (msg: string, type?: 'info' | 'error' | 'success') => void;
}

interface AdminInstagramOverview {
  accounts: InstagramAccount[];
  media: InstagramMediaItem[];
  syncState: InstagramSyncState;
}

export function AdminInstagramPanel({
  authToken,
  products,
  onChanged,
  showToast,
}: AdminInstagramPanelProps) {
  const [overview, setOverview] = useState<AdminInstagramOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [connectingKey, setConnectingKey] = useState<InstagramAccountKey | null>(null);
  const [accountFilter, setAccountFilter] = useState<'all' | InstagramAccountKey>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'photo' | 'video'>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'visible' | 'hidden'>('all');
  const [linkingMediaId, setLinkingMediaId] = useState<string | null>(null);
  const [productQuery, setProductQuery] = useState('');

  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const stopPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<AdminInstagramOverview>(
        '/api/admin/instagram/overview',
        {},
        authToken
      );
      setOverview(res);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Instagram verileri alınamadı.', 'error');
    } finally {
      setLoading(false);
    }
  }, [authToken, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Listen for OAuth popup completion with strict same-origin + source checks
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (!popupRef.current || event.source !== popupRef.current) return;
      if (event.data?.provider !== 'instagram') return;

      stopPolling();
      popupRef.current = null;
      setConnectingKey(null);

      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        showToast('Instagram hesabı başarıyla bağlandı ve senkronize edildi.', 'success');
        loadData();
        onChanged();
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        showToast(event.data?.error || 'Instagram yetkilendirmesi tamamlanamadı.', 'error');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopPolling();
    };
  }, [loadData, onChanged, showToast]);

  const handleConnect = async (accountKey: InstagramAccountKey) => {
    setConnectingKey(accountKey);
    try {
      const res = await apiRequest<{ url: string; redirectUri: string }>(
        `/api/admin/instagram/auth-url?accountKey=${encodeURIComponent(accountKey)}`,
        {},
        authToken
      );
      const popup = window.open(
        res.url,
        'instagram_oauth_popup',
        'width=600,height=720,scrollbars=yes'
      );
      if (!popup) {
        setConnectingKey(null);
        showToast('Lütfen tarayıcınızda açılır pencerelere (popup) izin verin.', 'error');
        return;
      }
      popupRef.current = popup;
      stopPolling();
      pollTimerRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopPolling();
        popupRef.current = null;
        setConnectingKey(null);
        // Re-check status in case COOP severed window.opener
        await loadData();
        onChanged();
      }, 600);
    } catch (err) {
      setConnectingKey(null);
      showToast(err instanceof Error ? err.message : 'Meta bağlantısı başlatılamadı.', 'error');
    }
  };

  const handleDisconnect = async (account: InstagramAccount) => {
    const removeMedia = window.confirm(
      `${account.handle} bağlantısını kaldırmak istiyor musunuz?\n\nTamam: Bağlantıyı kaldır (Instagram hesabınızdan hiçbir içerik silinmez; mevcut galeri önbelleği korunur).\nİptal: Vazgeç.`
    );
    if (!removeMedia) return;
    try {
      await apiRequest(
        `/api/admin/instagram/accounts/${account.key}`,
        { method: 'DELETE' },
        authToken
      );
      showToast(`${account.handle} bağlantısı kaldırıldı.`, 'info');
      await loadData();
      onChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bağlantı kaldırılamadı.', 'error');
    }
  };

  const handleSync = async (accountKey?: InstagramAccountKey) => {
    setSyncing(true);
    try {
      const res = await apiRequest<{
        results: Array<{
          accountKey: InstagramAccountKey;
          ok: boolean;
          syncedCount: number;
          error?: string;
        }>;
      }>(
        '/api/admin/instagram/sync',
        {
          method: 'POST',
          body: JSON.stringify(accountKey ? { accountKey } : {}),
        },
        authToken
      );
      const okTotal = res.results.reduce((acc, r) => acc + (r.ok ? r.syncedCount : 0), 0);
      const errors = res.results.filter((r) => !r.ok).map((r) => `${r.accountKey}: ${r.error}`);
      if (errors.length > 0 && okTotal === 0) {
        showToast(errors.join(' · '), 'error');
      } else {
        showToast(`${okTotal} Instagram içeriği senkronize edildi.`, 'success');
      }
      await loadData();
      onChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Senkronizasyon başarısız.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleUpdateMedia = async (
    itemId: string,
    patch: Partial<
      Pick<
        InstagramMediaItem,
        'visible' | 'featured' | 'displayOrder' | 'categoryTag' | 'linkedProductIds'
      >
    >
  ) => {
    try {
      const res = await apiRequest<{ item: InstagramMediaItem }>(
        `/api/admin/instagram/media/${itemId}`,
        {
          method: 'PUT',
          body: JSON.stringify(patch),
        },
        authToken
      );
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              media: prev.media.map((m) => (m.id === itemId ? res.item : m)),
            }
          : prev
      );
      onChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Güncelleme başarısız.', 'error');
    }
  };

  const handleMoveOrder = async (item: InstagramMediaItem, direction: 'up' | 'down') => {
    const nextOrder =
      direction === 'up' ? Math.max(0, item.displayOrder - 1) : item.displayOrder + 1;
    await handleUpdateMedia(item.id, { displayOrder: nextOrder });
    await loadData();
  };

  const filteredMedia = useMemo(() => {
    const all = overview?.media || [];
    return all.filter((m) => {
      if (accountFilter !== 'all' && m.accountKey !== accountFilter) return false;
      if (typeFilter === 'photo' && m.mediaType === 'VIDEO') return false;
      if (typeFilter === 'video' && m.mediaType !== 'VIDEO' && !m.isReel) return false;
      if (visibilityFilter === 'visible' && !m.visible) return false;
      if (visibilityFilter === 'hidden' && m.visible) return false;
      return true;
    });
  }, [overview?.media, accountFilter, typeFilter, visibilityFilter]);

  const linkingItem = useMemo(
    () => overview?.media.find((m) => m.id === linkingMediaId) || null,
    [overview?.media, linkingMediaId]
  );

  const searchableProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    return products
      .filter((p) => p.active)
      .filter(
        (p) =>
          !q ||
          p.title.tr.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [products, productQuery]);

  const copyCallbackUrl = () => {
    const url = `${window.location.origin}/auth/instagram/callback`;
    navigator.clipboard?.writeText(url).then(
      () => showToast('Callback URL kopyalandı.', 'success'),
      () => showToast(url, 'info')
    );
  };

  if (loading && !overview) {
    return (
      <div className="bg-[#FFFFFF] border border-[#E5DFD6] p-8 text-[13px] text-[#66605A]">
        Instagram entegrasyon bilgileri yükleniyor...
      </div>
    );
  }

  const syncState = overview?.syncState;
  const accounts = overview?.accounts || [];
  const runtimeCallbackUrl = `${window.location.origin}/auth/instagram/callback`;

  return (
    <div className="space-y-6">
      {/* Header & Manual Sync */}
      <div className="bg-[#FFFFFF] border border-[#E5DFD6] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-[26px] text-[#141312] flex items-center gap-2.5">
            <Instagram className="w-6 h-6 text-[#574335]" />
            <span>Instagram Entegrasyonu</span>
          </h2>
          <p className="text-[13px] text-[#66605A] mt-1">
            Her iki resmî HALİME KESKİN hesabını Meta OAuth 2.0 ile güvenli şekilde bağlayın,
            fotoğraf ve Reels paylaşımlarını yönetin ve ürünlere etiketleyin.
          </p>
        </div>
        <button
          type="button"
          disabled={syncing || !accounts.some((a) => a.connected)}
          onClick={() => handleSync()}
          className="min-h-[42px] px-5 bg-[#141312] text-[#FAF9F7] text-[12.5px] font-medium hover:bg-[#574335] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Senkronize Ediliyor...' : 'Şimdi Senkronize Et'}</span>
        </button>
      </div>

      {/* Meta App Setup Readiness Notice */}
      {syncState && !syncState.configured && (
        <div className="bg-[#FFF9F0] border border-[#E3C99D] p-5 space-y-3 text-[13px] text-[#4E3B23]">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[#9C7A3C] shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <div className="font-semibold text-[#1C1917]">
                Meta Instagram API Yapılandırması Bekleniyor
              </div>
              <p className="text-[12.5px] leading-relaxed">
                Gerçek gönderi ve Reels senkronizasyonunu başlatmak için Meta Developer
                uygulamanızın kimlik bilgilerini <strong>Settings &gt; Secrets</strong> paneline
                ekleyiniz. Eksik anahtarlar:{' '}
                <code className="px-1.5 py-0.5 bg-white border border-[#E3C99D] text-[11.5px]">
                  {syncState.missingEnvVars.join(', ')}
                </code>
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[12px] font-medium">Callback (Redirect) URL:</span>
                <code className="px-2 py-1 bg-white border border-[#E3C99D] text-[11.5px] break-all">
                  {runtimeCallbackUrl}
                </code>
                <button
                  type="button"
                  onClick={copyCallbackUrl}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-[#E3C99D] text-[11.5px] hover:bg-[#FAF6F0]"
                >
                  <Copy className="w-3 h-3" />
                  Kopyala
                </button>
              </div>
              <p className="text-[12px] text-[#6B573A]">
                Gerekli izin: <code>{syncState.requiredScope}</code> · Hesap tipi: Instagram Business
                veya Creator hesabı gereklidir. Şifre istenmez ve erişim belirteçleri sunucuda
                şifrelenerek saklanır.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Account Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {accounts.map((acc) => (
          <div
            key={acc.key}
            className="bg-[#FFFFFF] border border-[#E5DFD6] p-5 space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-[15px] font-semibold text-[#141312]">{acc.handle}</h3>
                    <span
                      className={`px-2 py-0.5 text-[10.5px] font-medium border ${
                        acc.connected
                          ? 'bg-[#EEF6EE] text-[#22543D] border-[#C6E2C6]'
                          : 'bg-[#F5F1EB] text-[#66605A] border-[#E5DFD6]'
                      }`}
                    >
                      {acc.connected ? 'Bağlı' : 'Bağlı Değil'}
                    </span>
                  </div>
                  <a
                    href={acc.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11.5px] text-[#9C7A3C] hover:underline mt-0.5"
                  >
                    <span>{acc.profileUrl}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <span className="text-[12px] text-[#66605A] tabular-nums">
                  {acc.mediaCount} gönderi
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-[12px] bg-[#FAF8F5] border border-[#EFEAE2] p-3">
                <div>
                  <div className="text-[#8E8276]">Son Senkronizasyon</div>
                  <div className="text-[#1C1917] font-medium mt-0.5">
                    {acc.lastSyncAt
                      ? new Date(acc.lastSyncAt).toLocaleString('tr-TR')
                      : 'Henüz yapılmadı'}
                  </div>
                </div>
                <div>
                  <div className="text-[#8E8276]">Belirteç Geçerliliği</div>
                  <div
                    className={`font-medium mt-0.5 ${
                      acc.tokenExpiringSoon ? 'text-[#B45309]' : 'text-[#1C1917]'
                    }`}
                  >
                    {acc.tokenExpiresAt
                      ? new Date(acc.tokenExpiresAt).toLocaleDateString('tr-TR')
                      : '—'}
                  </div>
                </div>
              </div>

              {acc.tokenExpiringSoon && (
                <div className="text-[11.5px] text-[#92400E] bg-[#FEF3C7] px-3 py-2">
                  Erişim belirtecinin süresi yaklaşıyor. Otomatik yenileme çalışacak; gerekirse
                  hesabı yeniden bağlayın.
                </div>
              )}

              {acc.lastError && (
                <div className="text-[11.5px] text-[#991B1B] bg-[#FEE2E2] px-3 py-2">
                  {acc.lastError}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#EFEAE2]">
              <button
                type="button"
                disabled={connectingKey !== null}
                onClick={() => handleConnect(acc.key)}
                className="min-h-[38px] px-4 bg-[#141312] text-white text-[12px] font-medium hover:bg-[#574335] transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Instagram className="w-3.5 h-3.5" />
                <span>
                  {connectingKey === acc.key
                    ? 'Pencere Açık...'
                    : acc.connected
                      ? 'Yeniden Yetkilendir'
                      : 'Meta ile Bağla'}
                </span>
              </button>

              {acc.connected && (
                <>
                  <button
                    type="button"
                    disabled={syncing}
                    onClick={() => handleSync(acc.key)}
                    className="min-h-[38px] px-3.5 border border-[#DDD6CA] text-[12px] text-[#1C1917] hover:border-[#141312] inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Senkronize Et
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDisconnect(acc)}
                    className="min-h-[38px] px-3.5 border border-[#E5DFD6] text-[12px] text-[#991B1B] hover:bg-[#FEF2F2] inline-flex items-center gap-1.5"
                  >
                    <Unlink className="w-3.5 h-3.5" />
                    Bağlantıyı Kaldır
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Sync Status Bar */}
      {syncState && (
        <div className="bg-[#FFFFFF] border border-[#E5DFD6] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#574335]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#22543D]" />
              Otomatik senkron: her <strong>{syncState.autoSyncIntervalHours} saatte bir</strong>
            </span>
            <span>
              Önbellek TTL: <strong>{syncState.cacheTtlMinutes} dk</strong>
            </span>
            {typeof syncState.rateLimitRemaining === 'number' && (
              <span>
                API Limit Kalan: <strong>%{syncState.rateLimitRemaining}</strong>
              </span>
            )}
            {!syncState.encryptionKeyPersistent && (
              <span className="text-[#92400E]">
                Not: Kalıcı şifreleme için <code>INSTAGRAM_TOKEN_ENCRYPTION_KEY</code> ekleyiniz.
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={copyCallbackUrl}
            className="text-[11.5px] underline underline-offset-4 hover:text-[#141312]"
          >
            Callback URL Kopyala
          </button>
        </div>
      )}

      {/* Unified Media Management */}
      <div className="bg-[#FFFFFF] border border-[#E5DFD6] p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-[22px] text-[#141312]">
              Birleşik Instagram Galerisi ({filteredMedia.length})
            </h3>
            <p className="text-[12px] text-[#66605A]">
              Gizleme işlemi yalnızca web sitesinden kaldırır; orijinal Instagram gönderisine dokunmaz.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-[12px]">
            <select
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value as 'all' | InstagramAccountKey)}
              className="min-h-[36px] px-3 border border-[#DDD6CA] bg-white"
            >
              <option value="all">Tüm Hesaplar</option>
              <option value="halime_keskin_fashion">@halime_keskin_fashion</option>
              <option value="halimekeskinofficial">@halimekeskinofficial</option>
            </select>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | 'photo' | 'video')}
              className="min-h-[36px] px-3 border border-[#DDD6CA] bg-white"
            >
              <option value="all">Tüm Türler</option>
              <option value="photo">Fotoğraf</option>
              <option value="video">Reels & Video</option>
            </select>
            <select
              value={visibilityFilter}
              onChange={(e) => setVisibilityFilter(e.target.value as 'all' | 'visible' | 'hidden')}
              className="min-h-[36px] px-3 border border-[#DDD6CA] bg-white"
            >
              <option value="all">Görünürlük: Tümü</option>
              <option value="visible">Yayında</option>
              <option value="hidden">Gizli</option>
            </select>
          </div>
        </div>

        {filteredMedia.length === 0 ? (
          <div className="py-10 text-center text-[13px] text-[#66605A] border border-dashed border-[#DDD6CA] bg-[#FAF8F5]">
            Henüz senkronize edilmiş Instagram içeriği bulunmuyor. Yukarıdan hesaplarınızı Meta
            OAuth ile bağlayıp senkronize ettiğinizde gönderiler burada listelenecektir.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredMedia.map((item) => (
              <div
                key={item.id}
                className={`border ${
                  item.visible ? 'border-[#E5DFD6] bg-[#FFFFFF]' : 'border-[#EAE5DC] bg-[#FAF8F5] opacity-75'
                } flex flex-col`}
              >
                <div className="flex gap-3 p-3.5 border-b border-[#EFEAE2]">
                  <div className="relative w-20 h-24 bg-[#EFEAE2] shrink-0 overflow-hidden">
                    <img
                      src={item.thumbnailUrl || item.mediaUrl}
                      alt={item.accountHandle}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    {item.isReel && (
                      <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-[#1C1917]/80 text-white flex items-center justify-center">
                        <Play className="w-2.5 h-2.5 fill-current" />
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#9C7A3C] truncate">
                        {item.accountHandle}
                      </span>
                      <a
                        href={item.permalink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#8E8276] hover:text-[#141312]"
                        title="Instagram'da Aç"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <p className="text-[12px] text-[#3D332B] line-clamp-2 leading-snug">
                      {item.caption || 'Açıklama yok'}
                    </p>
                    <div className="text-[10.5px] text-[#8E8276] flex items-center gap-2">
                      <span>{new Date(item.timestamp).toLocaleDateString('tr-TR')}</span>
                      <span>·</span>
                      <span>Sıra #{item.displayOrder}</span>
                    </div>
                  </div>
                </div>

                <div className="p-3 space-y-2.5 text-[11.5px]">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <select
                      value={item.categoryTag}
                      onChange={(e) =>
                        handleUpdateMedia(item.id, {
                          categoryTag: e.target.value as InstagramCategoryTag,
                        })
                      }
                      className="min-h-[30px] px-2 border border-[#DDD6CA] bg-white text-[11.5px]"
                    >
                      <option value="general">Genel Kadın Giyim</option>
                      <option value="bridal">Gelinlik</option>
                      <option value="engagement">Nişanlık / Kına</option>
                    </select>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveOrder(item, 'up')}
                        className="p-1.5 border border-[#DDD6CA] hover:bg-[#FAF8F5]"
                        title="Yukarı Taşı"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveOrder(item, 'down')}
                        className="p-1.5 border border-[#DDD6CA] hover:bg-[#FAF8F5]"
                        title="Aşağı Taşı"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleUpdateMedia(item.id, { visible: !item.visible })}
                      className={`flex-1 min-h-[32px] px-2.5 border inline-flex items-center justify-center gap-1 ${
                        item.visible
                          ? 'bg-[#EEF6EE] text-[#22543D] border-[#C6E2C6]'
                          : 'bg-white text-[#66605A] border-[#DDD6CA]'
                      }`}
                    >
                      {item.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{item.visible ? 'Yayında' : 'Gizli'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateMedia(item.id, { featured: !item.featured })}
                      className={`flex-1 min-h-[32px] px-2.5 border inline-flex items-center justify-center gap-1 ${
                        item.featured
                          ? 'bg-[#FEF3C7] text-[#92400E] border-[#E3C99D]'
                          : 'bg-white text-[#66605A] border-[#DDD6CA]'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${item.featured ? 'fill-current' : ''}`} />
                      <span>{item.featured ? 'Öne Çıkan' : 'Öne Çıkar'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLinkingMediaId(item.id);
                        setProductQuery('');
                      }}
                      className="w-full min-h-[32px] px-2.5 border border-[#141312] text-[#141312] hover:bg-[#141312] hover:text-white inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Ürün Etiketle ({item.linkedProductIds.length})</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Product Linking Drawer / Modal */}
      {linkingItem && (
        <div
          className="fixed inset-0 z-50 bg-[#141312]/70 flex items-center justify-center p-4"
          onClick={() => setLinkingMediaId(null)}
        >
          <div
            className="w-full max-w-xl bg-white border border-[#E5DFD6] max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-[#EFEAE2] flex items-center justify-between">
              <div className="flex items-center gap-2 font-medium text-[14px]">
                <Link2 className="w-4 h-4 text-[#9C7A3C]" />
                <span>Gönderiye Ürün Etiketle ({linkingItem.accountHandle})</span>
              </div>
              <button
                type="button"
                onClick={() => setLinkingMediaId(null)}
                className="p-1 text-[#66605A] hover:text-[#141312]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 border-b border-[#EFEAE2]">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8E8276]" />
                <input
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="Ürün adı veya SKU ara..."
                  className="w-full min-h-[40px] pl-9 pr-3 border border-[#DDD6CA] text-[13px]"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-[#EFEAE2]">
              {searchableProducts.map((prod) => {
                const selected = linkingItem.linkedProductIds.includes(prod.id);
                return (
                  <label
                    key={prod.id}
                    className="flex items-center gap-3 p-3 hover:bg-[#FAF8F5] cursor-pointer text-[13px]"
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => {
                        const next = selected
                          ? linkingItem.linkedProductIds.filter((id) => id !== prod.id)
                          : [...linkingItem.linkedProductIds, prod.id];
                        handleUpdateMedia(linkingItem.id, { linkedProductIds: next });
                      }}
                      className="accent-[#141312]"
                    />
                    <img
                      src={prod.images[0]}
                      alt={prod.title.tr}
                      referrerPolicy="no-referrer"
                      className="w-10 h-12 object-cover bg-[#EFEAE2] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-[#141312] truncate">{prod.title.tr}</div>
                      <div className="text-[11px] text-[#8E8276]">
                        {prod.sku} · {prod.priceTRY.toLocaleString('tr-TR')} TL
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
            <div className="p-4 border-t border-[#EFEAE2] bg-[#FAF8F5] flex justify-end">
              <button
                type="button"
                onClick={() => setLinkingMediaId(null)}
                className="min-h-[38px] px-5 bg-[#141312] text-white text-[12.5px]"
              >
                Tamam
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
