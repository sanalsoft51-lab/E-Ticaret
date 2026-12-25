import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { HeroSlide, HomeSection } from '../shared/types.ts';
import { useStore } from '../context/StoreContext.tsx';
import { UI_COPY, tLoc } from '../lib/i18n.ts';

interface HeroSliderProps {
  section: HomeSection;
}

interface NetworkInfo {
  saveData?: boolean;
  effectiveType?: string;
}

function getIsSlowConnection(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & { connection?: NetworkInfo }).connection;
  if (!conn) return false;
  if (conn.saveData) return true;
  return conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g';
}

function isSafeExternalUrl(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

export function HeroSlider({ section }: HeroSliderProps) {
  const { lang, navigate } = useStore();
  const copy = UI_COPY[lang];

  const slides: HeroSlide[] = useMemo(() => {
    const raw = (section.heroSlides || []).filter((s) => s.active).sort((a, b) => a.order - b.order);
    if (raw.length > 0) return raw;
    return [
      {
        id: `${section.id}-fallback`,
        eyebrow: {
          tr: 'İstanbul Atölye · Koleksiyon 2026',
          en: 'Istanbul Atelier · Collection 2026',
        },
        title: section.title,
        subtitle: section.subtitle,
        ctaLabel: section.ctaLabel,
        ctaHref: section.ctaHref || 'catalog',
        secondaryCtaLabel: { tr: copy.home.bookAtelier, en: copy.home.bookAtelier },
        secondaryCtaHref: 'couture',
        desktopImage: section.desktopImage,
        mobileImage: section.mobileImage || section.desktopImage,
        desktopVideoUrl: section.videoUrl || '',
        mobileVideoUrl: '',
        focalPoint: 'object-[68%_22%]',
        order: 1,
        active: true,
      },
    ];
  }, [section, copy.home.bookAtelier]);

  const intervalMs = Math.min(20000, Math.max(4000, Number(section.autoplayIntervalMs) || 9000));

  const [activeIdx, setActiveIdx] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [slowConnection, setSlowConnection] = useState(false);
  const [videoReadyMap, setVideoReadyMap] = useState<Record<string, boolean>>({});
  const [videoErrorMap, setVideoErrorMap] = useState<Record<string, boolean>>({});
  const [posterErrorMap, setPosterErrorMap] = useState<Record<string, boolean>>({});

  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const safeIdx = slides.length > 0 ? activeIdx % slides.length : 0;
  const activeSlide = slides[safeIdx];
  const nextIdx = slides.length > 1 ? (safeIdx + 1) % slides.length : safeIdx;
  const effectivePaused = userPaused || pageHidden || prefersReducedMotion;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mqMobile = window.matchMedia('(max-width: 767px)');
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMedia = () => setIsMobile(mqMobile.matches);
    const updateMotion = () => setPrefersReducedMotion(mqMotion.matches);
    const updateVisibility = () => setPageHidden(document.hidden);

    updateMedia();
    updateMotion();
    updateVisibility();
    setSlowConnection(getIsSlowConnection());

    mqMobile.addEventListener?.('change', updateMedia);
    mqMotion.addEventListener?.('change', updateMotion);
    document.addEventListener('visibilitychange', updateVisibility);

    return () => {
      mqMobile.removeEventListener?.('change', updateMedia);
      mqMotion.removeEventListener?.('change', updateMotion);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  const goTo = useCallback(
    (index: number) => {
      if (slides.length === 0) return;
      const wrapped = ((index % slides.length) + slides.length) % slides.length;
      setActiveIdx(wrapped);
    },
    [slides.length]
  );

  const goNext = useCallback(() => goTo(safeIdx + 1), [goTo, safeIdx]);
  const goPrev = useCallback(() => goTo(safeIdx - 1), [goTo, safeIdx]);

  // Autoplay timer respecting pause, tab visibility, and reduced motion
  useEffect(() => {
    if (slides.length <= 1 || effectivePaused) return;
    const timer = window.setTimeout(() => {
      goTo(safeIdx + 1);
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [safeIdx, slides.length, effectivePaused, intervalMs, goTo]);

  // Sync real HTML5 video elements with active slide & pause state
  useEffect(() => {
    slides.forEach((slide, idx) => {
      const el = videoRefs.current[slide.id];
      if (!el) return;
      if (idx === safeIdx && !effectivePaused) {
        const playPromise = el.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            // Autoplay blocked by device policy; poster stays gracefully visible
          });
        }
      } else {
        el.pause();
      }
    });
  }, [safeIdx, effectivePaused, slides, isMobile]);

  const navigateTarget = useCallback(
    (rawHref: string | undefined) => {
      const href = (rawHref || 'catalog').trim();
      if (isSafeExternalUrl(href)) {
        window.open(href, '_blank', 'noopener,noreferrer');
        return;
      }
      if (href === 'couture') return navigate({ view: 'couture' });
      if (href.startsWith('couture?')) {
        const params = new URLSearchParams(href.slice('couture?'.length));
        const collectionSlug = params.get('collection') || undefined;
        return navigate({ view: 'couture', collectionSlug });
      }
      if (href === 'account') return navigate({ view: 'account' });
      if (href === 'home') return navigate({ view: 'home' });
      if (href.startsWith('catalog:')) {
        const filter = href.slice('catalog:'.length) as 'new' | 'sale' | 'featured' | 'couture';
        return navigate({ view: 'catalog', filter });
      }
      if (href.startsWith('catalog/')) {
        const categorySlug = href.slice('catalog/'.length);
        return navigate({ view: 'catalog', categorySlug });
      }
      return navigate({ view: 'catalog' });
    },
    [navigate]
  );

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartX.current = t.clientX;
    touchStartY.current = t.clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (slides.length <= 1 || touchStartX.current === null || touchStartY.current === null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - touchStartX.current;
    const dy = t.clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (slides.length <= 1) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    }
  };

  const resolvePosterUrl = (slide: HeroSlide): string =>
    isMobile ? slide.mobileImage || slide.desktopImage : slide.desktopImage || slide.mobileImage;

  const resolveVideoUrl = (slide: HeroSlide): string => {
    if (prefersReducedMotion || slowConnection) return '';
    if (isMobile) {
      return (slide.mobileVideoUrl || '').trim() || (slide.desktopVideoUrl || '').trim();
    }
    return (slide.desktopVideoUrl || '').trim();
  };

  const allowKenBurns = !prefersReducedMotion && !userPaused;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={lang === 'tr' ? 'Öne çıkan kampanyalar' : 'Featured campaigns'}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative w-full bg-[#1C1917] text-[#FFFFFF] overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-[#9C7A3C] focus-visible:ring-inset"
    >
      <div className="relative w-full min-h-[60svh] sm:min-h-[58svh] md:min-h-[60vh] lg:min-h-[66vh] lg:max-h-[660px] flex items-end md:items-center">
        {/* Stacked crossfading media scenes */}
        {slides.map((slide, idx) => {
          const isActive = idx === safeIdx;
          const isNext = idx === nextIdx;
          const posterUrl = resolvePosterUrl(slide);
          const videoUrl = resolveVideoUrl(slide);
          const videoKey = `${slide.id}:${videoUrl}`;
          const shouldMountVideo = Boolean(videoUrl) && (isActive || isNext) && !videoErrorMap[videoKey];
          const isVideoReady = Boolean(videoReadyMap[videoKey]) && shouldMountVideo;
          const posterFailed = Boolean(posterErrorMap[`${slide.id}:${posterUrl}`]);
          const focal = slide.focalPoint || 'object-[68%_20%]';

          return (
            <div
              key={slide.id}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-opacity duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isActive ? 'opacity-100 z-[1]' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              {/* Poster / Fallback Editorial Photography Layer */}
              {posterUrl && !posterFailed ? (
                <img
                  src={posterUrl}
                  alt={tLoc(slide.title, lang)}
                  referrerPolicy="no-referrer"
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  decoding={idx === 0 ? 'sync' : 'async'}
                  onError={() =>
                    setPosterErrorMap((prev) => ({
                      ...prev,
                      [`${slide.id}:${posterUrl}`]: true,
                    }))
                  }
                  className={`h-full w-full object-cover ${focal} ${
                    isActive && allowKenBurns && !isVideoReady ? 'hk-hero-kenburns' : ''
                  }`}
                />
              ) : (
                <div className="h-full w-full bg-gradient-to-br from-[#2B241E] via-[#1C1917] to-[#12100E]" />
              )}

              {/* Optional Real Campaign Video Layer (muted seamless loop, lazy-mounted) */}
              {shouldMountVideo && (
                <video
                  ref={(el) => {
                    videoRefs.current[slide.id] = el;
                  }}
                  src={videoUrl}
                  poster={posterUrl || undefined}
                  autoPlay={isActive && !effectivePaused}
                  muted
                  loop
                  playsInline
                  preload={isActive ? 'auto' : 'metadata'}
                  onCanPlay={() =>
                    setVideoReadyMap((prev) => ({
                      ...prev,
                      [videoKey]: true,
                    }))
                  }
                  onPlaying={() =>
                    setVideoReadyMap((prev) => ({
                      ...prev,
                      [videoKey]: true,
                    }))
                  }
                  onError={() =>
                    setVideoErrorMap((prev) => ({
                      ...prev,
                      [videoKey]: true,
                    }))
                  }
                  className={`absolute inset-0 h-full w-full object-cover ${focal} transition-opacity duration-[900ms] ease-out ${
                    isVideoReady ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              )}
            </div>
          );
        })}

        {/* Measured Dual-Axis Contrast Scrim for WCAG AA Readability */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[2] bg-gradient-to-t from-[#1C1917]/84 via-[#1C1917]/42 to-[#1C1917]/12 md:bg-gradient-to-r md:from-[#1C1917]/78 md:via-[#1C1917]/44 md:to-transparent"
        />
        <div
          aria-hidden="true"
          className="hidden md:block absolute inset-x-0 bottom-0 h-32 z-[2] bg-gradient-to-t from-[#1C1917]/50 to-transparent"
        />

        {/* Editorial Headline & CTA Stage */}
        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-5 md:px-12 pb-24 sm:pb-24 md:pb-28 pt-28 md:pt-20">
          <div key={activeSlide.id} className="max-w-xl">
            {tLoc(activeSlide.eyebrow, lang) && (
              <p
                className="text-[12px] tracking-[0.16em] text-[#E6DDD0] mb-3.5 hk-hero-reveal"
                style={{ animationDelay: '40ms' }}
              >
                {tLoc(activeSlide.eyebrow, lang)}
              </p>
            )}
            <h1
              className="font-display text-[40px] leading-[1.04] sm:text-[54px] md:text-[66px] lg:text-[72px] font-normal text-[#FAF9F7] text-balance hk-hero-reveal"
              style={{ animationDelay: '120ms' }}
            >
              {tLoc(activeSlide.title, lang)}
            </h1>
            {tLoc(activeSlide.subtitle, lang) && (
              <p
                className="mt-4 md:mt-5 text-[14px] md:text-[16px] text-[#E7E1D7] leading-relaxed max-w-md hk-hero-reveal"
                style={{ animationDelay: '220ms' }}
              >
                {tLoc(activeSlide.subtitle, lang)}
              </p>
            )}
            <div
              className="mt-7 md:mt-8 flex flex-col sm:flex-row gap-3 hk-hero-reveal"
              style={{ animationDelay: '320ms' }}
            >
              <button
                onClick={() => navigateTarget(activeSlide.ctaHref)}
                className="min-h-[48px] px-7 bg-[#FAF6F0] text-[#231C16] text-[13px] font-medium tracking-[0.04em] hover:bg-[#EFE7DA] transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <span>{tLoc(activeSlide.ctaLabel, lang) || copy.home.discover}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
              </button>
              {activeSlide.secondaryCtaLabel && tLoc(activeSlide.secondaryCtaLabel, lang) && (
                <button
                  onClick={() => navigateTarget(activeSlide.secondaryCtaHref || 'couture')}
                  className="min-h-[48px] px-7 border border-[#FAF6F0]/70 text-[#FAF6F0] text-[13px] tracking-[0.04em] hover:bg-[#FAF6F0]/12 transition-colors flex items-center justify-center whitespace-nowrap shrink-0"
                >
                  {tLoc(activeSlide.secondaryCtaLabel, lang)}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Quiet Editorial Playback & Scene Controls */}
        {slides.length > 1 && (
          <div className="absolute inset-x-0 bottom-0 z-20 max-w-[1440px] mx-auto px-5 md:px-12 pb-6 md:pb-8 flex items-end justify-between gap-6">
            {/* Progress hairline segments */}
            <div className="flex-1 max-w-md">
              <div className="flex items-center gap-2.5" role="tablist" aria-label={lang === 'tr' ? 'Kampanya sahneleri' : 'Campaign scenes'}>
                {slides.map((slide, idx) => {
                  const isActive = idx === safeIdx;
                  const isPast = idx < safeIdx;
                  return (
                    <button
                      key={slide.id}
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`${idx + 1}. ${tLoc(slide.title, lang)}`}
                      onClick={() => goTo(idx)}
                      className="group flex-1 py-3 -my-3 cursor-pointer"
                    >
                      <span className="block w-full h-[1.5px] bg-[#FAF9F7]/30 overflow-hidden relative">
                        {isPast && <span className="absolute inset-0 bg-[#FAF9F7]" />}
                        {isActive && (
                          <span
                            key={`${slide.id}-${safeIdx}`}
                            className="absolute inset-0 bg-[#FAF9F7] hk-hero-progress"
                            style={{
                              animationDuration: `${intervalMs}ms`,
                              animationPlayState: effectivePaused ? 'paused' : 'running',
                            }}
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2.5 flex items-center gap-2 text-[11px] text-[#E5DDD0]/90 tabular-nums">
                <span>{String(safeIdx + 1).padStart(2, '0')}</span>
                <span aria-hidden="true">/</span>
                <span>{String(slides.length).padStart(2, '0')}</span>
                <span aria-hidden="true" className="mx-1">·</span>
                <span className="truncate max-w-[200px] sm:max-w-[280px] text-[#FAF9F7]/85">
                  {tLoc(activeSlide.eyebrow, lang) || tLoc(activeSlide.title, lang)}
                </span>
              </div>
            </div>

            {/* Prev / Pause / Next Controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={goPrev}
                aria-label={lang === 'tr' ? 'Önceki sahne' : 'Previous scene'}
                className="min-h-[40px] min-w-[40px] border border-[#FAF9F7]/35 bg-[#11100F]/35 backdrop-blur-xs text-[#FAF9F7] flex items-center justify-center hover:border-[#FAF9F7] hover:bg-[#11100F]/60 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={1.6} />
              </button>
              <button
                type="button"
                onClick={() => setUserPaused((p) => !p)}
                aria-label={
                  userPaused
                    ? lang === 'tr'
                      ? 'Slayt gösterisini oynat'
                      : 'Play slideshow'
                    : lang === 'tr'
                      ? 'Slayt gösterisini duraklat'
                      : 'Pause slideshow'
                }
                aria-pressed={userPaused}
                className="min-h-[40px] min-w-[40px] border border-[#FAF9F7]/35 bg-[#11100F]/35 backdrop-blur-xs text-[#FAF9F7] flex items-center justify-center hover:border-[#FAF9F7] hover:bg-[#11100F]/60 transition-colors"
              >
                {userPaused ? (
                  <Play className="w-3.5 h-3.5 translate-x-[0.5px]" strokeWidth={1.7} />
                ) : (
                  <Pause className="w-3.5 h-3.5" strokeWidth={1.7} />
                )}
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label={lang === 'tr' ? 'Sonraki sahne' : 'Next scene'}
                className="min-h-[40px] min-w-[40px] border border-[#FAF9F7]/35 bg-[#11100F]/35 backdrop-blur-xs text-[#FAF9F7] flex items-center justify-center hover:border-[#FAF9F7] hover:bg-[#11100F]/60 transition-colors"
              >
                <ChevronRight className="w-4 h-4" strokeWidth={1.6} />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
