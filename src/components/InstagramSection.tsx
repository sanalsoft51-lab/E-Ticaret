import { useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  Instagram,
  Play,
  ShoppingBag,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { InstagramModal } from './InstagramModal.tsx';
import { ScrollReveal } from './ScrollReveal.tsx';

export function InstagramSection() {
  const { data, lang, navigate } = useStore();
  const [modalIndex, setModalIndex] = useState<number | null>(null);

  const ig = data?.instagram;
  const accounts = ig?.accounts || [
    {
      key: 'halime_keskin_fashion' as const,
      handle: '@halime_keskin_fashion',
      profileUrl: 'https://www.instagram.com/halime_keskin_fashion/',
      displayName: 'HALİME KESKİN Fashion',
      connected: false,
      mediaCount: 0,
      autoSyncEnabled: true,
    },
    {
      key: 'halimekeskinofficial' as const,
      handle: '@halimekeskinofficial',
      profileUrl: 'https://www.instagram.com/halimekeskinofficial/',
      displayName: 'HALİME KESKİN Official',
      connected: false,
      mediaCount: 0,
      autoSyncEnabled: true,
    },
  ];
  const showcaseMedia = (ig?.media || []).slice(0, 8);

  return (
    <ScrollReveal>
      <section className="bg-[#FAF8F5] border-t border-[#E6DFD5]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-12 md:py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#9C7A3C] font-medium">
                <Instagram className="w-3.5 h-3.5" />
                <span>{lang === 'tr' ? 'Sosyal Alışveriş' : 'Social Commerce'}</span>
              </p>
              <h2 className="font-display text-[28px] md:text-[38px] font-normal text-[#1C1917] leading-tight mt-0.5">
                HALİME KESKİN INSTAGRAM
              </h2>
              <p className="text-[13.5px] text-[#6E6257] mt-1.5 max-w-2xl">
                {lang === 'tr'
                  ? 'Moda, stil, yeni koleksiyonlar ve HALİME KESKİN dünyasından en özel paylaşımlar.'
                  : 'Style inspiration, new collections, and highlights from the world of HALİME KESKİN.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {accounts.map((acc) => (
                <a
                  key={acc.key}
                  href={acc.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] px-3.5 border border-[#DDD6CA] bg-[#FFFFFF] text-[12px] font-medium text-[#1C1917] hover:border-[#1C1917] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm"
                >
                  <Instagram className="w-3.5 h-3.5 text-[#574335]" />
                  <span>{acc.handle}</span>
                </a>
              ))}
              <button
                type="button"
                onClick={() => navigate({ view: 'instagram' })}
                className="min-h-[38px] px-4 bg-[#1C1917] text-white text-[12px] font-medium hover:bg-[#574335] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm"
              >
                <span>{lang === 'tr' ? 'Tümünü Gör' : 'View All'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {showcaseMedia.length > 0 ? (
            <div className="flex md:grid md:grid-cols-4 gap-3.5 md:gap-4 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 md:mx-0 md:px-0">
              {showcaseMedia.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setModalIndex(idx)}
                  className="group relative aspect-[4/5] w-[220px] sm:w-[240px] md:w-auto shrink-0 overflow-hidden bg-[#EFEAE2] text-left"
                >
                  <img
                    src={item.thumbnailUrl || item.mediaUrl}
                    alt={item.caption.slice(0, 90) || item.accountHandle}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-cover object-center group-hover:scale-[1.05] transition-transform duration-500"
                  />
                  {item.isReel && (
                    <span className="absolute top-2.5 right-2.5 inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#1C1917]/75 text-white">
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    </span>
                  )}
                  {item.linkedProductIds.length > 0 && (
                    <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-1 bg-[#FFFFFF]/92 text-[#1C1917] text-[10.5px] font-medium">
                      <ShoppingBag className="w-3 h-3" />
                      {item.linkedProductIds.length}
                    </span>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/80 via-[#1C1917]/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-3.5 text-white">
                    <span className="text-[11px] font-medium text-[#E6D6BC]">
                      {item.accountHandle}
                    </span>
                    {item.caption && (
                      <p className="text-[12px] line-clamp-2 mt-1 leading-snug">
                        {item.caption}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            /* Honest social follow cards when Meta OAuth accounts have not been connected yet (no fake posts) */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
              {accounts.map((acc) => {
                const isFashion = acc.key === 'halime_keskin_fashion';
                return (
                  <a
                    key={acc.key}
                    href={acc.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group border border-[#E6DFD5] bg-[#FFFFFF] hover:border-[#9C7A3C] transition-colors p-6 md:p-8 flex items-center justify-between gap-5"
                  >
                    <div className="min-w-0">
                      <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-[#9C7A3C] font-medium">
                        <Instagram className="w-3.5 h-3.5" />
                        <span>
                          {isFashion
                            ? lang === 'tr'
                              ? 'Günlük Kombinler & Hazır Giyim'
                              : 'Ready-to-Wear & Daily Looks'
                            : lang === 'tr'
                              ? 'Resmî Marka & Kampanyalar'
                              : 'Official Brand & Campaigns'}
                        </span>
                      </div>
                      <h3 className="font-display text-[24px] md:text-[28px] text-[#1C1917] mt-1.5 truncate">
                        {acc.handle}
                      </h3>
                      <p className="text-[13px] text-[#6E6257] mt-1 leading-relaxed">
                        {isFashion
                          ? lang === 'tr'
                            ? 'Yeni sezon takımlar, dış giyim ve çanta kombinlerimizi Instagram üzerinden takip edin.'
                            : 'Follow our new season sets, outerwear, and handbag styling on Instagram.'
                          : lang === 'tr'
                            ? 'Marka duyuruları, özel koleksiyonlar ve kamera arkası paylaşımlarımıza ulaşın.'
                            : 'Explore brand announcements, capsule collections, and behind-the-scenes stories.'}
                      </p>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#1C1917] border-b border-[#1C1917] pb-0.5 group-hover:text-[#9C7A3C] group-hover:border-[#9C7A3C]">
                        <span>{lang === 'tr' ? "Instagram'da Takip Et" : 'Follow on Instagram'}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-[#F5F1EB] border border-[#E6DFD5] flex items-center justify-center text-[#574335] group-hover:bg-[#1C1917] group-hover:text-white transition-colors shrink-0">
                      <Instagram className="w-7 h-7" strokeWidth={1.5} />
                    </div>
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {modalIndex !== null && showcaseMedia.length > 0 && (
        <InstagramModal
          items={showcaseMedia}
          activeIndex={modalIndex}
          onClose={() => setModalIndex(null)}
          onNavigate={setModalIndex}
        />
      )}
    </ScrollReveal>
  );
}
