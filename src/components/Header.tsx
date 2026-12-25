import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Globe,
  Grid,
  Heart,
  Home,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { UI_COPY, tLoc } from '../lib/i18n.ts';
import { buildWhatsappUrl } from '../lib/api.ts';
import type { Currency } from '../shared/types.ts';

export function Header() {
  const {
    data,
    lang,
    setLang,
    currency,
    setCurrency,
    navigate,
    route,
    cart,
    setBagOpen,
    wishlist,
    announcementDismissed,
    dismissAnnouncement,
    searchOpen,
    setSearchOpen,
    mobileMenuOpen,
    setMobileMenuOpen,
  } = useStore();

  const [query, setQuery] = useState('');
  const [activeMegaCatId, setActiveMegaCatId] = useState<string | null>(null);
  const [announceIdx, setAnnounceIdx] = useState(0);

  const copy = UI_COPY[lang];
  const bagCount = cart.reduce((acc, item) => acc + item.qty, 0);

  const announcements = useMemo(() => {
    const primary = data?.settings.announcementBar?.active
      ? tLoc(data.settings.announcementBar.text, lang)
      : '';
    const list = [
      primary,
      lang === 'tr'
        ? 'Yeni Sezon Takım, Dış Giyim ve Çanta Koleksiyonlarını Keşfedin'
        : 'Explore New Season Tailored Sets, Outerwear & Handbags',
      lang === 'tr'
        ? 'Türkiye İçi Ücretsiz Kargo · 14 Gün Kolay İade ve Değişim'
        : 'Complimentary Shipping in Türkiye · 14-Day Easy Returns',
    ].filter(Boolean);
    return list;
  }, [data?.settings.announcementBar, lang]);

  useEffect(() => {
    if (announcements.length <= 1) return;
    const t = window.setInterval(() => {
      setAnnounceIdx((i) => (i + 1) % announcements.length);
    }, 4500);
    return () => window.clearInterval(t);
  }, [announcements.length]);

  const productCountByCat = useMemo(() => {
    const main: Record<string, number> = {};
    const sub: Record<string, number> = {};
    (data?.products || [])
      .filter((p) => p.active)
      .forEach((p) => {
        main[p.categoryId] = (main[p.categoryId] || 0) + 1;
        if (p.subcategoryId) sub[p.subcategoryId] = (sub[p.subcategoryId] || 0) + 1;
      });
    return { main, sub };
  }, [data?.products]);

  const mainCategories = useMemo(
    () =>
      (data?.categories || [])
        .filter((c) => c.parentId === null && c.active && (productCountByCat.main[c.id] || 0) > 0)
        .sort((a, b) => a.order - b.order),
    [data?.categories, productCountByCat.main]
  );

  const getPopulatedSubs = (parentId: string) =>
    (data?.categories || [])
      .filter((c) => c.parentId === parentId && c.active && (productCountByCat.sub[c.id] || 0) > 0)
      .sort((a, b) => a.order - b.order);

  const activeMegaCat = mainCategories.find((c) => c.id === activeMegaCatId) || null;
  const activeMegaSubs = activeMegaCat ? getPopulatedSubs(activeMegaCat.id) : [];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      navigate({ view: 'catalog', search: trimmed });
      setSearchOpen(false);
    } else {
      navigate({ view: 'catalog' });
      setSearchOpen(false);
    }
  };

  if (route.view === 'pay' || route.view === 'admin') {
    return null;
  }

  return (
    <>
      {/* Rotating Slim Announcement Bar */}
      {!announcementDismissed && announcements.length > 0 && (
        <div className="bg-[#1C1917] text-[#FAF8F5] h-[34px] flex items-center justify-between px-4 md:px-8 text-[11px] tracking-[0.03em]">
          <div className="w-6 shrink-0" />
          <button
            key={announceIdx}
            onClick={() => navigate({ view: 'catalog', filter: announceIdx === 1 ? 'new' : undefined })}
            className="truncate hover:underline whitespace-nowrap hk-announce-in"
          >
            {announcements[announceIdx]}
          </button>
          <button
            onClick={dismissAnnouncement}
            aria-label={lang === 'tr' ? 'Duyuruyu kapat' : 'Close announcement'}
            className="w-6 h-6 flex items-center justify-center opacity-70 hover:opacity-100 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Professional E-Commerce Header */}
      <header
        className="sticky top-0 z-40 bg-[#FFFFFF]/96 backdrop-blur-md border-b border-[#E6DFD5]"
        onMouseLeave={() => setActiveMegaCatId(null)}
      >
        {/* Top Utility & Search Row */}
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 h-[56px] md:h-[70px] flex items-center justify-between gap-3 md:gap-6">
          {/* Mobile Left Menu Button */}
          <div className="flex items-center md:hidden">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label={copy.nav.menu}
              className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-[#1C1917]"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          {/* Brand Logo */}
          <button
            onClick={() => navigate({ view: 'home' })}
            className="font-display text-[20px] md:text-[26px] font-semibold tracking-[0.14em] text-[#1C1917] whitespace-nowrap shrink-0"
          >
            HALİME KESKİN
          </button>

          {/* Wide Desktop Search Bar (Trendyol-style clarity) */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-xl items-center relative mx-2"
          >
            <Search
              className="w-4 h-4 text-[#6E6257] absolute left-3.5 pointer-events-none"
              strokeWidth={1.7}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === 'tr'
                  ? 'Takım, trençkot, çanta, elbise veya ürün kodu ara...'
                  : 'Search sets, trench coats, bags, dresses or SKU...'
              }
              className="w-full h-[42px] pl-10 pr-20 bg-[#F5F1EB] border border-transparent focus:border-[#9C7A3C] focus:bg-[#FFFFFF] text-[13px] text-[#1C1917] placeholder:text-[#7E7267] outline-none transition-colors rounded-sm"
            />
            <button
              type="submit"
              className="absolute right-1.5 h-[32px] px-3.5 bg-[#1C1917] text-[#FFFFFF] text-[12px] font-medium hover:bg-[#574335] transition-colors rounded-sm"
            >
              {lang === 'tr' ? 'Ara' : 'Search'}
            </button>
          </form>

          {/* Right E-Commerce Actions */}
          <div className="flex items-center gap-1 md:gap-2 shrink-0">
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              aria-label={copy.nav.search}
              className="md:hidden min-h-[44px] min-w-[40px] flex items-center justify-center text-[#1C1917]"
            >
              <Search className="w-[19px] h-[19px]" strokeWidth={1.6} />
            </button>

            <button
              onClick={() => navigate({ view: 'account' })}
              aria-label={copy.nav.account}
              className="hidden md:flex items-center gap-1.5 px-2.5 h-[40px] text-[12.5px] text-[#1C1917] hover:text-[#9C7A3C] transition-colors whitespace-nowrap"
            >
              <User className="w-[18px] h-[18px]" strokeWidth={1.6} />
              <span className="hidden xl:inline">{copy.nav.account}</span>
            </button>

            <button
              onClick={() => navigate({ view: 'account' })}
              aria-label={copy.nav.wishlist}
              className="hidden md:flex items-center gap-1.5 px-2.5 h-[40px] text-[12.5px] text-[#1C1917] hover:text-[#9C7A3C] transition-colors whitespace-nowrap relative"
            >
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.6} />
              <span className="hidden xl:inline">{copy.nav.wishlist}</span>
              {wishlist.length > 0 && (
                <span className="text-[11px] font-medium text-[#9C7A3C] tabular-nums">
                  ({wishlist.length})
                </span>
              )}
            </button>

            <button
              onClick={() => setBagOpen(true)}
              aria-label={copy.nav.bag}
              className="min-h-[44px] px-2.5 md:px-3.5 md:h-[40px] flex items-center justify-center gap-1.5 text-[#1C1917] md:bg-[#1C1917] md:text-[#FFFFFF] md:hover:bg-[#574335] transition-colors whitespace-nowrap shrink-0 rounded-sm"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.6} />
              <span className="hidden md:inline text-[12.5px] font-medium">{copy.nav.bag}</span>
              <span className="text-[12px] font-medium tabular-nums md:bg-white/20 md:px-1.5 md:py-0.5 rounded-sm">
                {bagCount}
              </span>
            </button>

            <div className="hidden lg:flex items-center border-l border-[#E6DFD5] pl-2 ml-1 gap-0.5">
              <button
                onClick={() => setLang(lang === 'tr' ? 'en' : 'tr')}
                aria-label="Dil değiştir"
                className="px-2 h-8 text-[11.5px] font-medium text-[#574335] hover:text-[#1C1917] whitespace-nowrap"
              >
                {lang.toUpperCase()}
              </button>
              <button
                onClick={() => {
                  const order: Currency[] = ['TRY', 'USD', 'EUR'];
                  setCurrency(order[(order.indexOf(currency) + 1) % order.length]);
                }}
                aria-label="Para birimi değiştir"
                className="px-2 h-8 text-[11.5px] font-medium text-[#574335] hover:text-[#1C1917] whitespace-nowrap tabular-nums"
              >
                {currency}
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Organized Category Navigation Bar with Mega Menu */}
        <nav
          aria-label="Kategori Navigasyonu"
          className="hidden md:block border-t border-[#EFEAE2] bg-[#FFFFFF]"
        >
          <div className="max-w-[1440px] mx-auto px-8 h-[44px] flex items-center justify-between gap-6">
            <div className="flex items-center gap-6 lg:gap-7 text-[13px] overflow-x-auto no-scrollbar">
              <button
                onClick={() => navigate({ view: 'catalog', filter: 'new' })}
                className={`whitespace-nowrap shrink-0 h-[44px] flex items-center border-b-2 transition-colors font-medium ${
                  route.view === 'catalog' && route.filter === 'new'
                    ? 'border-[#1C1917] text-[#1C1917]'
                    : 'border-transparent text-[#1C1917] hover:border-[#9C7A3C] hover:text-[#9C7A3C]'
                }`}
              >
                {lang === 'tr' ? 'Yeni Gelenler' : 'New Arrivals'}
              </button>

              <button
                onClick={() => navigate({ view: 'catalog' })}
                className={`whitespace-nowrap shrink-0 h-[44px] flex items-center border-b-2 transition-colors ${
                  route.view === 'catalog' && !route.categorySlug && !route.filter
                    ? 'border-[#1C1917] text-[#1C1917] font-medium'
                    : 'border-transparent text-[#3D332B] hover:border-[#9C7A3C] hover:text-[#1C1917]'
                }`}
              >
                {lang === 'tr' ? 'Tüm Ürünler' : 'All Products'}
              </button>

              {mainCategories
                .filter((c) => !c.isCoutureGroup)
                .map((cat) => {
                  const hasSubs = getPopulatedSubs(cat.id).length > 0;
                  const isActive =
                    route.view === 'catalog' && route.categorySlug === cat.slug;
                  return (
                    <button
                      key={cat.id}
                      onMouseEnter={() => setActiveMegaCatId(hasSubs ? cat.id : null)}
                      onFocus={() => setActiveMegaCatId(hasSubs ? cat.id : null)}
                      onClick={() => {
                        setActiveMegaCatId(null);
                        navigate({ view: 'catalog', categorySlug: cat.slug });
                      }}
                      className={`whitespace-nowrap shrink-0 h-[44px] flex items-center gap-1 border-b-2 transition-colors ${
                        isActive || activeMegaCatId === cat.id
                          ? 'border-[#9C7A3C] text-[#1C1917] font-medium'
                          : 'border-transparent text-[#3D332B] hover:border-[#9C7A3C] hover:text-[#1C1917]'
                      }`}
                    >
                      <span>{tLoc(cat.name, lang)}</span>
                      {hasSubs && <ChevronDown className="w-3.5 h-3.5 opacity-60" />}
                    </button>
                  );
                })}

              <button
                onClick={() => navigate({ view: 'catalog', filter: 'sale' })}
                className={`whitespace-nowrap shrink-0 h-[44px] flex items-center border-b-2 transition-colors font-medium ${
                  route.view === 'catalog' && route.filter === 'sale'
                    ? 'border-[#A3262A] text-[#A3262A]'
                    : 'border-transparent text-[#A3262A] hover:border-[#A3262A]'
                }`}
              >
                {lang === 'tr' ? 'İndirim' : 'Sale'}
              </button>
            </div>

            {/* Subtle, independent Special Occasion / Bridal access on the right */}
            <button
              onClick={() => navigate({ view: 'catalog', categorySlug: 'haute-couture' })}
              onMouseEnter={() => setActiveMegaCatId('cat-couture')}
              className="whitespace-nowrap shrink-0 text-[12.5px] text-[#6E6257] hover:text-[#9C7A3C] transition-colors flex items-center gap-1"
            >
              <span>{lang === 'tr' ? 'Abiye & Gelinlik' : 'Evening & Bridal'}</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>
          </div>
        </nav>

        {/* Desktop Mega Menu Dropdown */}
        {activeMegaCat && activeMegaSubs.length > 0 && (
          <div
            onMouseLeave={() => setActiveMegaCatId(null)}
            className="hidden md:block absolute inset-x-0 top-full bg-[#FFFFFF] border-b border-[#E6DFD5] shadow-xl hk-dropdown-in z-50"
          >
            <div className="max-w-[1440px] mx-auto px-8 py-8 grid grid-cols-12 gap-8 items-start">
              <div className="col-span-4 space-y-4">
                <div className="text-[11px] uppercase tracking-[0.12em] text-[#9C7A3C]">
                  {lang === 'tr' ? 'Kategori' : 'Department'}
                </div>
                <h3 className="font-display text-[28px] text-[#1C1917] leading-tight">
                  {tLoc(activeMegaCat.name, lang)}
                </h3>
                <p className="text-[13px] text-[#6E6257] leading-relaxed">
                  {tLoc(activeMegaCat.description, lang)}
                </p>
                <button
                  onClick={() => {
                    const slug = activeMegaCat.slug;
                    setActiveMegaCatId(null);
                    navigate({ view: 'catalog', categorySlug: slug });
                  }}
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1C1917] border-b border-[#1C1917] pb-0.5 hover:text-[#9C7A3C] hover:border-[#9C7A3C]"
                >
                  <span>
                    {lang === 'tr'
                      ? `Tüm ${activeMegaCat.name.tr} (${productCountByCat.main[activeMegaCat.id] || 0})`
                      : `View All (${productCountByCat.main[activeMegaCat.id] || 0})`}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="col-span-5">
                <div className="text-[11px] uppercase tracking-[0.12em] text-[#6E6257] mb-4">
                  {lang === 'tr' ? 'Alt Kategoriler' : 'Subcategories'}
                </div>
                <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
                  {activeMegaSubs.map((sub) => (
                    <button
                      key={sub.id}
                      onClick={() => {
                        setActiveMegaCatId(null);
                        navigate({ view: 'catalog', categorySlug: sub.slug });
                      }}
                      className="flex items-center justify-between text-left py-1.5 text-[13.5px] text-[#3D332B] hover:text-[#9C7A3C] border-b border-transparent hover:border-[#E6DFD5] transition-colors"
                    >
                      <span>{tLoc(sub.name, lang)}</span>
                      <span className="text-[11px] text-[#9A8E82] tabular-nums">
                        {productCountByCat.sub[sub.id] || 0}
                      </span>
                    </button>
                  ))}
                  {activeMegaCat.id === 'cat-couture' && (
                    <button
                      onClick={() => {
                        setActiveMegaCatId(null);
                        navigate({ view: 'couture' });
                      }}
                      className="flex items-center justify-between text-left py-1.5 text-[13.5px] text-[#9C7A3C] font-medium hover:underline"
                    >
                      <span>{lang === 'tr' ? 'Özel Tasarım & Randevu' : 'Bespoke Appointments'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <button
                onClick={() => {
                  const slug = activeMegaCat.slug;
                  setActiveMegaCatId(null);
                  navigate({ view: 'catalog', categorySlug: slug });
                }}
                className="col-span-3 group relative overflow-hidden aspect-[4/3] bg-[#F5F1EB] block"
              >
                <img
                  src={activeMegaCat.image}
                  alt={tLoc(activeMegaCat.name, lang)}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/65 to-transparent flex items-end p-4">
                  <span className="text-[12.5px] font-medium text-white">
                    {lang === 'tr' ? 'Koleksiyonu İncele →' : 'Explore Collection →'}
                  </span>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* Mobile Search Bar Drawer */}
        {searchOpen && (
          <div className="md:hidden border-t border-[#E6DFD5] bg-[#FFFFFF] px-4 py-3 hk-dropdown-in">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#6E6257] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={lang === 'tr' ? 'Ürün, takım veya çanta ara...' : 'Search products...'}
                  className="w-full h-[42px] pl-9 pr-3 bg-[#F5F1EB] text-[14px] text-[#1C1917] placeholder:text-[#7E7267] outline-none rounded-sm"
                />
              </div>
              <button
                type="submit"
                className="h-[42px] px-4 text-[12.5px] font-medium bg-[#1C1917] text-white rounded-sm shrink-0"
              >
                {lang === 'tr' ? 'Ara' : 'Go'}
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Kapat"
                className="p-2 text-[#6E6257]"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Slide-Over Menu Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="absolute inset-0 bg-[#1C1917]/50 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-[88%] max-w-[360px] h-full bg-[#FFFFFF] flex flex-col shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between px-5 h-[56px] border-b border-[#E6DFD5] shrink-0">
              <span className="font-display text-[20px] font-semibold tracking-[0.14em] text-[#1C1917]">
                HALİME KESKİN
              </span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Menüyü kapat"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 divide-y divide-[#EFEAE2]">
              <div className="py-2">
                <button
                  onClick={() => navigate({ view: 'home' })}
                  className="w-full min-h-[48px] px-5 flex items-center justify-between text-[14.5px] font-medium text-[#1C1917]"
                >
                  <span>{copy.nav.home}</span>
                  <ChevronRight className="w-4 h-4 text-[#9A8E82]" />
                </button>
                <button
                  onClick={() => navigate({ view: 'catalog', filter: 'new' })}
                  className="w-full min-h-[48px] px-5 flex items-center justify-between text-[14.5px] font-medium text-[#9C7A3C]"
                >
                  <span>{lang === 'tr' ? 'Yeni Gelenler' : 'New Arrivals'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigate({ view: 'catalog', filter: 'sale' })}
                  className="w-full min-h-[48px] px-5 flex items-center justify-between text-[14.5px] font-medium text-[#A3262A]"
                >
                  <span>{lang === 'tr' ? 'İndirimli Ürünler' : 'Sale'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                {mainCategories.map((cat) => (
                  <div key={cat.id} className="py-0.5">
                    <button
                      onClick={() => navigate({ view: 'catalog', categorySlug: cat.slug })}
                      className="w-full min-h-[48px] px-5 flex items-center justify-between text-[14.5px] text-[#1C1917]"
                    >
                      <span className="truncate">{tLoc(cat.name, lang)}</span>
                      <span className="text-[11px] text-[#9A8E82] tabular-nums ml-2">
                        {productCountByCat.main[cat.id] || 0}
                      </span>
                    </button>
                    {getPopulatedSubs(cat.id).length > 0 && (
                      <div className="pl-8 pr-5 pb-2 flex flex-wrap gap-1.5">
                        {getPopulatedSubs(cat.id).map((sub) => (
                          <button
                            key={sub.id}
                            onClick={() => navigate({ view: 'catalog', categorySlug: sub.slug })}
                            className="px-2.5 py-1 bg-[#F5F1EB] text-[12px] text-[#574335] hover:bg-[#EAE3D8] rounded-sm"
                          >
                            {tLoc(sub.name, lang)} ({productCountByCat.sub[sub.id] || 0})
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                <button
                  onClick={() => navigate({ view: 'couture' })}
                  className="w-full min-h-[48px] px-5 flex items-center justify-between text-[14px] text-[#6E6257]"
                >
                  <span>{lang === 'tr' ? 'Özel Tasarım & Randevu' : 'Bespoke Appointments'}</span>
                  <ChevronRight className="w-4 h-4 text-[#9A8E82]" />
                </button>
              </div>

              <div className="py-2">
                <button
                  onClick={() => navigate({ view: 'account' })}
                  className="w-full min-h-[48px] px-5 flex items-center gap-3 text-[14px] text-[#3D332B]"
                >
                  <User className="w-4 h-4" />
                  <span>{copy.nav.account} &amp; {copy.footer.trackOrder}</span>
                </button>
                <button
                  onClick={() => navigate({ view: 'account' })}
                  className="w-full min-h-[48px] px-5 flex items-center gap-3 text-[14px] text-[#3D332B]"
                >
                  <Heart className="w-4 h-4" />
                  <span>{copy.nav.wishlist} ({wishlist.length})</span>
                </button>
                <button
                  onClick={() => navigate({ view: 'admin' })}
                  className="w-full min-h-[48px] px-5 flex items-center gap-3 text-[14px] text-[#3D332B]"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{lang === 'tr' ? 'Yönetim Paneli' : 'Admin Console'}</span>
                </button>
              </div>

              <div className="px-5 py-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[12px] text-[#6E6257]">
                    <Globe className="w-3.5 h-3.5" />
                    {lang === 'tr' ? 'Dil' : 'Language'}
                  </span>
                  <div className="flex items-center gap-1 bg-[#F5F1EB] p-1 rounded-sm">
                    {(['tr', 'en'] as const).map((code) => (
                      <button
                        key={code}
                        onClick={() => setLang(code)}
                        className={`px-3 py-1.5 text-[12px] min-w-[44px] rounded-sm ${
                          lang === code ? 'bg-[#1C1917] text-white' : 'text-[#3D332B]'
                        }`}
                      >
                        {code.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-[#6E6257]">
                    {lang === 'tr' ? 'Para Birimi' : 'Currency'}
                  </span>
                  <div className="flex items-center gap-1 bg-[#F5F1EB] p-1 rounded-sm">
                    {(['TRY', 'USD', 'EUR'] as const).map((code) => (
                      <button
                        key={code}
                        onClick={() => setCurrency(code)}
                        className={`px-2.5 py-1.5 text-[12px] tabular-nums min-w-[44px] rounded-sm ${
                          currency === code ? 'bg-[#1C1917] text-white' : 'text-[#3D332B]'
                        }`}
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                </div>

                {data && (
                  <a
                    href={buildWhatsappUrl(
                      data.settings.whatsappNumber,
                      lang === 'tr'
                        ? 'Merhaba HALİME KESKİN, ürünler hakkında bilgi almak istiyorum.'
                        : 'Hello HALİME KESKİN, I would like information about your products.'
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full min-h-[46px] bg-[#1C1917] text-white flex items-center justify-center text-[13px] rounded-sm"
                  >
                    {copy.home.whatsappHelp}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Mobil Alt Menü"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF]/98 backdrop-blur-md border-t border-[#E6DFD5] pb-safe"
      >
        <div className="grid grid-cols-5 h-[56px]">
          <button
            onClick={() => navigate({ view: 'home' })}
            className={`flex flex-col items-center justify-center gap-1 text-[10px] ${
              route.view === 'home' ? 'text-[#1C1917] font-medium' : 'text-[#6E6257]'
            }`}
          >
            <Home className="w-[19px] h-[19px]" strokeWidth={route.view === 'home' ? 2 : 1.5} />
            <span>{copy.nav.home}</span>
          </button>
          <button
            onClick={() => navigate({ view: 'catalog' })}
            className={`flex flex-col items-center justify-center gap-1 text-[10px] ${
              route.view === 'catalog' ? 'text-[#1C1917] font-medium' : 'text-[#6E6257]'
            }`}
          >
            <Grid className="w-[19px] h-[19px]" strokeWidth={route.view === 'catalog' ? 2 : 1.5} />
            <span>{lang === 'tr' ? 'Kategoriler' : 'Shop'}</span>
          </button>
          <button
            onClick={() => navigate({ view: 'account' })}
            className={`flex flex-col items-center justify-center gap-1 text-[10px] relative ${
              route.view === 'account' ? 'text-[#1C1917] font-medium' : 'text-[#6E6257]'
            }`}
          >
            <Heart className="w-[19px] h-[19px]" strokeWidth={route.view === 'account' ? 2 : 1.5} />
            <span>
              {lang === 'tr' ? 'Favoriler' : 'Saved'}
              {wishlist.length > 0 ? ` (${wishlist.length})` : ''}
            </span>
          </button>
          <button
            onClick={() => setBagOpen(true)}
            className="flex flex-col items-center justify-center gap-1 text-[10px] text-[#6E6257]"
          >
            <ShoppingBag className="w-[19px] h-[19px]" strokeWidth={1.5} />
            <span className="tabular-nums">
              {copy.nav.bag} ({bagCount})
            </span>
          </button>
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center gap-1 text-[10px] text-[#6E6257]"
          >
            <Menu className="w-[19px] h-[19px]" strokeWidth={1.5} />
            <span>{copy.nav.menu}</span>
          </button>
        </div>
      </nav>
    </>
  );
}
