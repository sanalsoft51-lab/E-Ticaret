import { useEffect, useState } from 'react';
import {
  ExternalLink,
  Instagram,
  Play,
  ShoppingBag,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { InstagramModal } from './InstagramModal.tsx';
import type {
  InstagramAccount,
  InstagramAccountKey,
  InstagramMediaItem,
} from '../shared/types.ts';

type AccountFilter = 'all' | InstagramAccountKey;
type MediaFilter = 'all' | 'photo' | 'video';

export function InstagramView() {
  const { data, lang, navigate } = useStore();
  const [accountFilter, setAccountFilter] = useState<AccountFilter>('all');
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all');
  const [includeBridal, setIncludeBridal] = useState(false);
  const [accounts, setAccounts] = useState<InstagramAccount[]>(data?.instagram?.accounts || []);
  const [media, setMedia] = useState<InstagramMediaItem[]>(data?.instagram?.media || []);
  const [loading, setLoading] = useState(true);
  const [modalIndex, setModalIndex] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams({
      account: accountFilter,
      type: mediaFilter,
      includeBridal: String(includeBridal),
    });
    apiRequest<{ accounts: InstagramAccount[]; media: InstagramMediaItem[] }>(
      `/api/instagram?${params.toString()}`
    )
      .then((res) => {
        if (cancelled) return;
        setAccounts(res.accounts);
        setMedia(res.media);
      })
      .catch(() => {
        if (!cancelled) setMedia([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [accountFilter, mediaFilter, includeBridal]);

  const anyConnected = accounts.some((a) => a.connected);

  return (
    <div className="bg-[#FAF8F5] min-h-[70vh]">
      {/* Page Header */}
      <section className="bg-[#FFFFFF] border-b border-[#E6DFD5]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-10 md:py-14">
          <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#9C7A3C] font-medium">
            <Instagram className="w-3.5 h-3.5" />
            <span>{lang === 'tr' ? 'Sosyal Galeri' : 'Social Gallery'}</span>
          </p>
          <h1 className="font-display text-[32px] md:text-[44px] text-[#1C1917] leading-tight mt-1">
            HALİME KESKİN INSTAGRAM
          </h1>
          <p className="text-[14px] text-[#6E6257] mt-2 max-w-2xl">
            {lang === 'tr'
              ? 'Moda, stil, yeni koleksiyonlar ve HALİME KESKİN dünyasından en özel paylaşımlar. Her iki resmî hesabımızın onaylanmış fotoğraf ve Reels içeriklerini tek yerde keşfedin.'
              : 'Explore approved photos and Reels from both official HALİME KESKİN Instagram accounts in one unified gallery.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            {accounts.map((acc) => (
              <a
                key={acc.key}
                href={acc.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-4 border border-[#1C1917] text-[12.5px] font-medium text-[#1C1917] hover:bg-[#1C1917] hover:text-white transition-colors inline-flex items-center gap-2 rounded-sm"
              >
                <Instagram className="w-4 h-4" />
                <span>{acc.handle}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-8 pt-7 pb-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: lang === 'tr' ? 'Tüm Hesaplar' : 'All Accounts' },
                { id: 'halime_keskin_fashion', label: '@halime_keskin_fashion' },
                { id: 'halimekeskinofficial', label: '@halimekeskinofficial' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAccountFilter(opt.id)}
                className={`min-h-[38px] px-4 text-[12.5px] font-medium border transition-colors rounded-sm ${
                  accountFilter === opt.id
                    ? 'bg-[#1C1917] text-white border-[#1C1917]'
                    : 'bg-[#FFFFFF] text-[#3D332B] border-[#E6DFD5] hover:border-[#1C1917]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: lang === 'tr' ? 'Tümü' : 'All' },
                { id: 'photo', label: lang === 'tr' ? 'Fotoğraf' : 'Photos' },
                { id: 'video', label: lang === 'tr' ? 'Reels & Video' : 'Reels & Video' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMediaFilter(opt.id)}
                className={`min-h-[36px] px-3.5 text-[12px] font-medium border transition-colors rounded-sm ${
                  mediaFilter === opt.id
                    ? 'bg-[#574335] text-white border-[#574335]'
                    : 'bg-[#FFFFFF] text-[#3D332B] border-[#E6DFD5] hover:border-[#574335]'
                }`}
              >
                {opt.label}
              </button>
            ))}

            <label className="inline-flex items-center gap-2 pl-2 text-[12px] text-[#574335] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeBridal}
                onChange={(e) => setIncludeBridal(e.target.checked)}
                className="accent-[#1C1917]"
              />
              <span>
                {lang === 'tr' ? 'Gelinlik & Nişanlık içerikleri dahil' : 'Include bridal & engagement'}
              </span>
            </label>
          </div>
        </div>
      </section>

      {/* Gallery Grid */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-8 py-6 pb-16">
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[4/5] bg-[#EFEAE2] animate-pulse" />
            ))}
          </div>
        ) : media.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 md:gap-5">
            {media.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setModalIndex(idx)}
                className="group bg-[#FFFFFF] border border-[#E6DFD5] hover:border-[#9C7A3C] transition-colors text-left overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/5] bg-[#EFEAE2] overflow-hidden">
                  <img
                    src={item.thumbnailUrl || item.mediaUrl}
                    alt={item.caption.slice(0, 100) || item.accountHandle}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-cover object-center group-hover:scale-[1.04] transition-transform duration-500"
                  />
                  {item.isReel && (
                    <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-1 bg-[#1C1917]/80 text-white text-[10.5px] font-medium">
                      <Play className="w-3 h-3 fill-current" />
                      Reels
                    </span>
                  )}
                  {item.linkedProductIds.length > 0 && (
                    <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-1 bg-[#FFFFFF]/92 text-[#1C1917] text-[10.5px] font-medium">
                      <ShoppingBag className="w-3 h-3" />
                      {lang === 'tr'
                        ? `${item.linkedProductIds.length} ürün`
                        : `${item.linkedProductIds.length} item${item.linkedProductIds.length > 1 ? 's' : ''}`}
                    </span>
                  )}
                </div>
                <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                  <div className="text-[11px] font-semibold text-[#9C7A3C]">
                    {item.accountHandle}
                  </div>
                  {item.caption && (
                    <p className="text-[12px] text-[#3D332B] line-clamp-2 leading-snug">
                      {item.caption}
                    </p>
                  )}
                  <div className="text-[11px] text-[#8E8276] pt-1">
                    {new Date(item.timestamp).toLocaleDateString(
                      lang === 'tr' ? 'tr-TR' : 'en-GB',
                      { day: 'numeric', month: 'short', year: 'numeric' }
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="border border-[#E6DFD5] bg-[#FFFFFF] p-10 md:p-14 text-center max-w-2xl mx-auto">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#F5F1EB] border border-[#E6DFD5] flex items-center justify-center text-[#574335]">
              <Instagram className="w-6 h-6" strokeWidth={1.5} />
            </div>
            <h2 className="font-display text-[26px] text-[#1C1917] mt-4">
              {anyConnected
                ? lang === 'tr'
                  ? 'Bu filtreyle eşleşen paylaşım bulunamadı'
                  : 'No posts match the selected filter'
                : lang === 'tr'
                  ? 'Instagram Hesaplarımızı Takip Edin'
                  : 'Follow Our Official Instagram Accounts'}
            </h2>
            <p className="text-[13.5px] text-[#6E6257] mt-2 leading-relaxed">
              {anyConnected
                ? lang === 'tr'
                  ? 'Farklı bir hesap veya içerik türü seçerek diğer paylaşımları görüntüleyebilirsiniz.'
                  : 'Try adjusting your account or media type filters to view more posts.'
                : lang === 'tr'
                  ? 'Resmî Meta Instagram API senkronizasyonu tamamlandığında her iki hesabın güncel fotoğraf ve Reels paylaşımları otomatik olarak bu galeride görünecektir.'
                  : 'Once official Meta Instagram API synchronization is completed, live photos and Reels from both accounts will automatically appear here.'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {accounts.map((acc) => (
                <a
                  key={acc.key}
                  href={acc.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-5 bg-[#1C1917] text-white text-[12.5px] font-medium hover:bg-[#574335] transition-colors inline-flex items-center gap-2 rounded-sm"
                >
                  <Instagram className="w-4 h-4" />
                  <span>{acc.handle}</span>
                </a>
              ))}
              <button
                type="button"
                onClick={() => navigate({ view: 'catalog' })}
                className="min-h-[42px] px-5 border border-[#1C1917] text-[#1C1917] text-[12.5px] font-medium hover:bg-[#1C1917] hover:text-white transition-colors rounded-sm"
              >
                {lang === 'tr' ? 'Koleksiyonu Keşfet' : 'Explore Collection'}
              </button>
            </div>
          </div>
        )}
      </section>

      {modalIndex !== null && media.length > 0 && (
        <InstagramModal
          items={media}
          activeIndex={modalIndex}
          onClose={() => setModalIndex(null)}
          onNavigate={setModalIndex}
        />
      )}
    </div>
  );
}
