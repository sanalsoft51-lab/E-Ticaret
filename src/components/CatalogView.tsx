import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { UI_COPY, formatMoney, tLoc } from '../lib/i18n.ts';
import { ProductCard } from './ProductCard.tsx';
import { EditorialImage } from './IconsAndMedia.tsx';

const PAGE_SIZE = 12;

export function CatalogView() {
  const {
    data,
    lang,
    currency,
    route,
    navigate,
    compareIds,
    toggleCompare,
    clearCompare,
  } = useStore();
  const copy = UI_COPY[lang];

  const [sort, setSort] = useState<'featured' | 'new' | 'price_asc' | 'price_desc' | 'discount'>('featured');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [onlyNew, setOnlyNew] = useState(route.view === 'catalog' && route.filter === 'new');
  const [onlySale, setOnlySale] = useState(route.view === 'catalog' && route.filter === 'sale');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(150000);
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const routeFilter = route.view === 'catalog' ? route.filter : undefined;
  const routeCatSlug = route.view === 'catalog' ? route.categorySlug : undefined;

  useEffect(() => {
    setOnlyNew(routeFilter === 'new');
    setOnlySale(routeFilter === 'sale');
    setVisibleCount(PAGE_SIZE);
  }, [routeFilter, routeCatSlug]);

  const activeCategory = useMemo(
    () => (data?.categories || []).find((c) => c.slug === routeCatSlug),
    [data?.categories, routeCatSlug]
  );

  const productCountMap = useMemo(() => {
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
        .filter((c) => c.parentId === null && c.active && (productCountMap.main[c.id] || 0) > 0)
        .sort((a, b) => a.order - b.order),
    [data?.categories, productCountMap.main]
  );

  const subCategories = useMemo(() => {
    if (!activeCategory) return [];
    const parentId = activeCategory.parentId === null ? activeCategory.id : activeCategory.parentId;
    return (data?.categories || [])
      .filter((c) => c.active && c.parentId === parentId && (productCountMap.sub[c.id] || 0) > 0)
      .sort((a, b) => a.order - b.order);
  }, [data?.categories, activeCategory, productCountMap.sub]);

  const allSizes = useMemo(() => {
    const s = new Set<string>();
    (data?.products || []).filter((p) => p.active).forEach((p) => p.sizes.forEach((sz) => s.add(sz)));
    return Array.from(s);
  }, [data?.products]);

  const allColors = useMemo(() => {
    const map = new Map<string, string>();
    (data?.products || [])
      .filter((p) => p.active)
      .forEach((p) =>
        p.colors.forEach((c) => {
          if (!map.has(c.hex)) map.set(c.hex, tLoc(c.name, lang));
        })
      );
    return Array.from(map.entries());
  }, [data?.products, lang]);

  const filtered = useMemo(() => {
    const searchQuery = route.view === 'catalog' ? (route.search || '').trim().toLowerCase() : '';
    return (data?.products || [])
      .filter((p) => p.active)
      .filter((p) => {
        if (routeFilter === 'couture' && !p.isCouture) return false;
        if (activeCategory) {
          if (activeCategory.parentId === null) {
            if (p.categoryId !== activeCategory.id) return false;
          } else if (p.subcategoryId !== activeCategory.id) {
            return false;
          }
        }
        if (searchQuery) {
          const hay = [
            p.title.tr,
            p.title.en,
            p.subtitle.tr,
            p.subtitle.en,
            p.description.tr,
            p.sku,
            ...p.tags,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(searchQuery)) return false;
        }
        if (selectedSize && !p.sizes.includes(selectedSize)) return false;
        if (selectedColor && !p.colors.some((c) => c.hex === selectedColor)) return false;
        if (onlyNew && !p.isNew) return false;
        if (
          onlySale &&
          !(p.isOnSale || (p.compareAtPriceTRY && p.compareAtPriceTRY > p.priceTRY))
        ) {
          return false;
        }
        if (onlyInStock) {
          const totalStock = p.variants.reduce((acc, v) => acc + v.stock, 0);
          if (p.variants.length > 0 && totalStock <= 0) return false;
        }
        if (p.priceTRY < minPrice || p.priceTRY > maxPrice) return false;
        return true;
      })
      .sort((a, b) => {
        if (sort === 'price_asc') return a.priceTRY - b.priceTRY;
        if (sort === 'price_desc') return b.priceTRY - a.priceTRY;
        if (sort === 'new') return Number(b.isNew) - Number(a.isNew);
        if (sort === 'discount') {
          const dA = a.compareAtPriceTRY && a.compareAtPriceTRY > a.priceTRY
            ? (a.compareAtPriceTRY - a.priceTRY) / a.compareAtPriceTRY
            : 0;
          const dB = b.compareAtPriceTRY && b.compareAtPriceTRY > b.priceTRY
            ? (b.compareAtPriceTRY - b.priceTRY) / b.compareAtPriceTRY
            : 0;
          return dB - dA;
        }
        return Number(b.isFeatured) - Number(a.isFeatured);
      });
  }, [
    data?.products,
    activeCategory,
    route,
    routeFilter,
    selectedSize,
    selectedColor,
    onlyNew,
    onlySale,
    onlyInStock,
    minPrice,
    maxPrice,
    sort,
  ]);

  if (!data || route.view !== 'catalog') return null;

  const rates = data.settings.exchangeRates;
  const searchQuery = (route.search || '').trim();
  const paginated = filtered.slice(0, visibleCount);
  const remaining = Math.max(0, filtered.length - paginated.length);

  const clearAll = () => {
    setSelectedSize('');
    setSelectedColor('');
    setOnlyNew(false);
    setOnlySale(false);
    setOnlyInStock(false);
    setMinPrice(0);
    setMaxPrice(150000);
    setVisibleCount(PAGE_SIZE);
    navigate({ view: 'catalog' });
  };

  const activeChips: Array<{ label: string; onClear: () => void }> = [];
  if (selectedSize) {
    activeChips.push({
      label: `${copy.catalog.size}: ${selectedSize}`,
      onClear: () => setSelectedSize(''),
    });
  }
  if (selectedColor) {
    const cname = allColors.find(([hx]) => hx === selectedColor)?.[1] || selectedColor;
    activeChips.push({
      label: `${copy.catalog.color}: ${cname}`,
      onClear: () => setSelectedColor(''),
    });
  }
  if (onlyNew) activeChips.push({ label: copy.catalog.onlyNew, onClear: () => setOnlyNew(false) });
  if (onlySale) activeChips.push({ label: copy.catalog.onlySale, onClear: () => setOnlySale(false) });
  if (onlyInStock) {
    activeChips.push({
      label: lang === 'tr' ? 'Stokta Var' : 'In Stock',
      onClear: () => setOnlyInStock(false),
    });
  }
  if (minPrice > 0 || maxPrice < 150000) {
    activeChips.push({
      label: `${formatMoney(minPrice, currency, rates, lang)} – ${formatMoney(maxPrice, currency, rates, lang)}`,
      onClear: () => {
        setMinPrice(0);
        setMaxPrice(150000);
      },
    });
  }

  const comparedProducts = data.products.filter((p) => compareIds.includes(p.id));

  const headingTitle = searchQuery
    ? `"${searchQuery}"`
    : activeCategory
      ? tLoc(activeCategory.name, lang)
      : route.filter === 'new'
        ? lang === 'tr'
          ? 'Yeni Gelenler'
          : 'New Arrivals'
        : route.filter === 'sale'
          ? lang === 'tr'
            ? 'İndirimli Ürünler'
            : 'Sale'
          : route.filter === 'couture'
            ? lang === 'tr'
              ? 'Abiye & Gelinlik'
              : 'Evening & Bridal'
            : copy.catalog.title;

  const filterPanelContent = (
    <div className="space-y-6 text-[13px]">
      {/* Categories */}
      <div>
        <h3 className="text-[12px] font-sans font-semibold uppercase tracking-[0.06em] text-[#1C1917] mb-3">
          {lang === 'tr' ? 'Kategoriler' : 'Categories'}
        </h3>
        <div className="space-y-1">
          <button
            onClick={() => {
              navigate({ view: 'catalog' });
              setMobileFilterOpen(false);
            }}
            className={`flex items-center justify-between w-full text-left py-1.5 px-2 rounded-sm transition-colors ${
              !routeCatSlug
                ? 'bg-[#F5F1EB] text-[#1C1917] font-semibold'
                : 'text-[#574335] hover:bg-[#FAF8F5]'
            }`}
          >
            <span>{copy.catalog.all}</span>
            <span className="text-[11px] text-[#8E8276] tabular-nums">
              {data.products.filter((p) => p.active).length}
            </span>
          </button>
          {mainCategories.map((cat) => {
            const isSel = routeCatSlug === cat.slug || activeCategory?.parentId === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  navigate({ view: 'catalog', categorySlug: cat.slug });
                  setMobileFilterOpen(false);
                }}
                className={`flex items-center justify-between w-full text-left py-1.5 px-2 rounded-sm transition-colors ${
                  isSel
                    ? 'bg-[#F5F1EB] text-[#1C1917] font-semibold'
                    : 'text-[#574335] hover:bg-[#FAF8F5]'
                }`}
              >
                <span className="truncate">{tLoc(cat.name, lang)}</span>
                <span className="text-[11px] text-[#8E8276] tabular-nums ml-2">
                  {productCountMap.main[cat.id] || 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Subcategories */}
      {subCategories.length > 0 && (
        <div className="pt-5 border-t border-[#E6DFD5]">
          <h3 className="text-[12px] font-sans font-semibold uppercase tracking-[0.06em] text-[#1C1917] mb-3">
            {lang === 'tr' ? 'Ürün Türü' : 'Product Type'}
          </h3>
          <div className="space-y-1">
            {subCategories.map((sub) => (
              <button
                key={sub.id}
                onClick={() => {
                  navigate({ view: 'catalog', categorySlug: sub.slug });
                  setMobileFilterOpen(false);
                }}
                className={`flex items-center justify-between w-full text-left py-1.5 px-2 rounded-sm transition-colors ${
                  routeCatSlug === sub.slug
                    ? 'text-[#9C7A3C] font-semibold bg-[#FAF8F5]'
                    : 'text-[#6E6257] hover:text-[#1C1917]'
                }`}
              >
                <span>{tLoc(sub.name, lang)}</span>
                <span className="text-[11px] text-[#8E8276] tabular-nums">
                  {productCountMap.sub[sub.id] || 0}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Price Range */}
      <div className="pt-5 border-t border-[#E6DFD5]">
        <h3 className="text-[12px] font-sans font-semibold uppercase tracking-[0.06em] text-[#1C1917] mb-3">
          {copy.catalog.priceRange}
        </h3>
        <div className="grid grid-cols-2 gap-2 mb-3">
          <input
            type="number"
            min={0}
            value={minPrice}
            onChange={(e) => setMinPrice(Math.max(0, Number(e.target.value) || 0))}
            placeholder="Min"
            aria-label="Minimum fiyat"
            className="h-9 px-2.5 border border-[#E6DFD5] bg-[#FAF8F5] text-[12px] tabular-nums rounded-sm"
          />
          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Math.max(minPrice, Number(e.target.value) || 150000))}
            placeholder="Max"
            aria-label="Maksimum fiyat"
            className="h-9 px-2.5 border border-[#E6DFD5] bg-[#FAF8F5] text-[12px] tabular-nums rounded-sm"
          />
        </div>
        <input
          type="range"
          min={500}
          max={150000}
          step={500}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#1C1917]"
        />
        <div className="flex justify-between text-[11px] text-[#8E8276] mt-1 tabular-nums">
          <span>{formatMoney(minPrice, currency, rates, lang)}</span>
          <span>{formatMoney(maxPrice, currency, rates, lang)}</span>
        </div>
      </div>

      {/* Size */}
      <div className="pt-5 border-t border-[#E6DFD5]">
        <h3 className="text-[12px] font-sans font-semibold uppercase tracking-[0.06em] text-[#1C1917] mb-3">
          {copy.catalog.size}
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {allSizes.map((sz) => (
            <button
              key={sz}
              onClick={() => setSelectedSize(selectedSize === sz ? '' : sz)}
              className={`min-h-[36px] min-w-[40px] px-2.5 text-[12px] border rounded-sm transition-colors ${
                selectedSize === sz
                  ? 'border-[#1C1917] bg-[#1C1917] text-white font-medium'
                  : 'border-[#E6DFD5] bg-[#FFFFFF] text-[#3D332B] hover:border-[#1C1917]'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      {/* Color */}
      <div className="pt-5 border-t border-[#E6DFD5]">
        <h3 className="text-[12px] font-sans font-semibold uppercase tracking-[0.06em] text-[#1C1917] mb-3">
          {copy.catalog.color}
        </h3>
        <div className="flex flex-wrap gap-2">
          {allColors.map(([hex, name]) => (
            <button
              key={hex}
              title={name}
              aria-label={name}
              onClick={() => setSelectedColor(selectedColor === hex ? '' : hex)}
              className={`w-7 h-7 rounded-full border transition-all ${
                selectedColor === hex
                  ? 'border-[#1C1917] ring-2 ring-[#9C7A3C] ring-offset-2'
                  : 'border-[#CFC5B8]'
              }`}
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </div>

      {/* Toggles */}
      <div className="pt-5 border-t border-[#E6DFD5] space-y-2.5">
        <label className="flex items-center gap-2.5 cursor-pointer text-[#3D332B]">
          <input
            type="checkbox"
            checked={onlyNew}
            onChange={(e) => setOnlyNew(e.target.checked)}
            className="w-4 h-4 accent-[#1C1917]"
          />
          <span>{copy.catalog.onlyNew}</span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer text-[#3D332B]">
          <input
            type="checkbox"
            checked={onlySale}
            onChange={(e) => setOnlySale(e.target.checked)}
            className="w-4 h-4 accent-[#A3262A]"
          />
          <span>{copy.catalog.onlySale}</span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer text-[#3D332B]">
          <input
            type="checkbox"
            checked={onlyInStock}
            onChange={(e) => setOnlyInStock(e.target.checked)}
            className="w-4 h-4 accent-[#1C1917]"
          />
          <span>{lang === 'tr' ? 'Sadece Stokta Olanlar' : 'In Stock Only'}</span>
        </label>
      </div>

      <button
        onClick={clearAll}
        className="w-full min-h-[40px] border border-[#E6DFD5] bg-[#FFFFFF] text-[12px] font-medium text-[#574335] hover:border-[#1C1917] hover:text-[#1C1917] transition-colors rounded-sm"
      >
        {copy.catalog.clearFilters}
      </button>
    </div>
  );

  return (
    <div className="bg-[#FAF8F5] min-h-[70vh]">
      {/* Compact Category Header Band */}
      <div className="bg-[#FFFFFF] border-b border-[#E6DFD5]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-6 md:py-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            {activeCategory?.image && (
              <img
                src={activeCategory.image}
                alt={tLoc(activeCategory.name, lang)}
                referrerPolicy="no-referrer"
                className="hidden sm:block w-16 h-20 object-cover object-top border border-[#E6DFD5] shrink-0"
              />
            )}
            <div>
              <nav className="text-[11.5px] text-[#8E8276] mb-1 flex items-center gap-1.5">
                <button onClick={() => navigate({ view: 'home' })} className="hover:text-[#1C1917]">
                  {copy.nav.home}
                </button>
                <ChevronRight className="w-3 h-3" />
                <button onClick={() => navigate({ view: 'catalog' })} className="hover:text-[#1C1917]">
                  {copy.nav.collections}
                </button>
                {activeCategory && (
                  <>
                    <ChevronRight className="w-3 h-3" />
                    <span className="text-[#1C1917]">{tLoc(activeCategory.name, lang)}</span>
                  </>
                )}
              </nav>
              <h1 className="font-display text-[30px] md:text-[42px] font-normal text-[#1C1917] leading-tight">
                {headingTitle}
              </h1>
              {activeCategory && (
                <p className="text-[13px] text-[#6E6257] mt-1 max-w-xl">
                  {tLoc(activeCategory.description, lang)}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
            <span className="text-[12.5px] text-[#6E6257] tabular-nums whitespace-nowrap">
              <strong>{filtered.length}</strong> {copy.catalog.results}
            </span>
            <button
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden min-h-[40px] px-3.5 bg-[#F5F1EB] border border-[#E6DFD5] flex items-center gap-1.5 text-[12.5px] font-medium text-[#1C1917] rounded-sm"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{copy.catalog.filters}</span>
            </button>
            <select
              aria-label={copy.catalog.sortBy}
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              className="min-h-[40px] px-3 bg-[#FFFFFF] border border-[#E6DFD5] text-[12.5px] text-[#1C1917] outline-none rounded-sm"
            >
              <option value="featured">{copy.catalog.sortFeatured}</option>
              <option value="new">{copy.catalog.sortNew}</option>
              <option value="price_asc">{copy.catalog.sortPriceAsc}</option>
              <option value="price_desc">{copy.catalog.sortPriceDesc}</option>
              <option value="discount">{lang === 'tr' ? 'En Yüksek İndirim' : 'Biggest Discount'}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sticky Left Filter Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="bg-[#FFFFFF] border border-[#E6DFD5] p-5 sticky top-[134px] max-h-[calc(100vh-154px)] overflow-y-auto">
            {filterPanelContent}
          </div>
        </aside>

        {/* Product Results Column */}
        <div className="lg:col-span-9">
          {/* Active Filter Chips */}
          {activeChips.length > 0 && (
            <div className="mb-5 flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.label}
                  onClick={chip.onClear}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFFFF] border border-[#D5C9B9] text-[12px] text-[#1C1917] hover:border-[#1C1917] rounded-sm"
                >
                  <span>{chip.label}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
              <button
                onClick={clearAll}
                className="text-[12px] text-[#9C7A3C] underline underline-offset-4 ml-1"
              >
                {copy.catalog.clearFilters}
              </button>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="py-20 text-center border border-[#E6DFD5] bg-[#FFFFFF] p-8">
              <p className="text-[15px] text-[#6E6257]">{copy.catalog.empty}</p>
              <button
                onClick={clearAll}
                className="mt-5 min-h-[44px] px-6 bg-[#1C1917] text-white text-[13px] rounded-sm"
              >
                {copy.catalog.clearFilters}
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4 md:gap-5">
                {paginated.map((product) => (
                  <div key={product.id} className="flex flex-col">
                    <ProductCard product={product} />
                    <button
                      onClick={() => toggleCompare(product.id)}
                      className="mt-1.5 text-left text-[11px] text-[#8E8276] hover:text-[#1C1917] transition-colors w-fit"
                    >
                      {compareIds.includes(product.id)
                        ? lang === 'tr'
                          ? '✓ Karşılaştırmada'
                          : '✓ Comparing'
                        : `+ ${copy.catalog.compare}`}
                    </button>
                  </div>
                ))}
              </div>

              {/* Load More Pagination */}
              {remaining > 0 && (
                <div className="mt-10 text-center space-y-2">
                  <p className="text-[12px] text-[#6E6257] tabular-nums">
                    {lang === 'tr'
                      ? `${filtered.length} üründen ${paginated.length} tanesi gösteriliyor`
                      : `Showing ${paginated.length} of ${filtered.length} products`}
                  </p>
                  <button
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                    className="min-h-[46px] px-8 bg-[#FFFFFF] border border-[#1C1917] text-[13px] font-medium text-[#1C1917] hover:bg-[#1C1917] hover:text-white transition-colors rounded-sm"
                  >
                    {lang === 'tr'
                      ? `Daha Fazla Ürün Göster (+${Math.min(PAGE_SIZE, remaining)})`
                      : `Load More (+${Math.min(PAGE_SIZE, remaining)})`}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Compare Band */}
      {comparedProducts.length > 0 && (
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 pb-12">
          <div className="border border-[#E6DFD5] bg-[#FFFFFF] p-5 md:p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6DFD5]">
              <h3 className="font-display text-[22px] text-[#1C1917]">
                {lang === 'tr' ? 'Ürün Karşılaştırma' : 'Compare Products'} ({comparedProducts.length}/3)
              </h3>
              <button
                onClick={clearCompare}
                className="text-[12px] text-[#6E6257] hover:text-[#1C1917] underline"
              >
                {copy.catalog.compareClear}
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-6">
              {comparedProducts.map((p) => (
                <div key={p.id} className="flex gap-4">
                  <EditorialImage src={p.images[0]} alt={tLoc(p.title, lang)} className="w-20 h-24 shrink-0" />
                  <div className="text-[12px] space-y-1 min-w-0">
                    <div className="font-medium text-[#1C1917] truncate">{tLoc(p.title, lang)}</div>
                    <div className="tabular-nums font-semibold text-[#1C1917]">
                      {formatMoney(p.priceTRY, currency, rates, lang)}
                    </div>
                    <div className="text-[#6E6257] line-clamp-2">{tLoc(p.fabricInfo, lang)}</div>
                    <button
                      onClick={() => navigate({ view: 'product', slug: p.slug })}
                      className="underline text-[#9C7A3C] pt-1"
                    >
                      {lang === 'tr' ? 'Ürüne git' : 'View product'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Sheet Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end">
          <div
            className="absolute inset-0 bg-[#1C1917]/50 backdrop-blur-[2px]"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative bg-[#FFFFFF] rounded-t-2xl max-h-[85svh] flex flex-col shadow-2xl">
            <div className="w-10 h-1 bg-[#D5C9B9] rounded-full mx-auto mt-3" />
            <div className="flex items-center justify-between px-5 py-3 border-b border-[#E6DFD5]">
              <h2 className="font-display text-[22px] text-[#1C1917]">{copy.catalog.filters}</h2>
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-5">{filterPanelContent}</div>
            <div className="p-4 border-t border-[#E6DFD5] bg-[#FFFFFF] pb-safe">
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="w-full min-h-[48px] bg-[#1C1917] text-white text-[13px] font-medium rounded-sm"
              >
                {filtered.length} {copy.catalog.results}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
