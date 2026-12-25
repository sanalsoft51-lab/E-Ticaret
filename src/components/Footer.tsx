import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { UI_COPY, tLoc } from '../lib/i18n.ts';
import { apiRequest, buildWhatsappUrl } from '../lib/api.ts';

export function Footer() {
  const { data, lang, setLang, currency, setCurrency, navigate, route, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (route.view === 'pay' || route.view === 'admin') {
    return null;
  }

  const copy = UI_COPY[lang];
  const mainCats = (data?.categories || []).filter((c) => c.parentId === null && c.active);
  const legalDocs = data?.legalDocuments || [];

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      await apiRequest('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), language: lang }),
      });
      setEmail('');
      showToast(copy.home.newsletterSuccess, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Hata oluştu.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#231C16] text-[#EFE7DA] mt-0 pb-20 md:pb-0">
      {/* Newsletter Band */}
      <div className="border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-14 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6">
            <h2 className="font-display text-[28px] md:text-[34px] font-normal tracking-[0.02em] text-[#FAF9F7] text-balance">
              {copy.home.newsletterTitle}
            </h2>
            <p className="mt-2 text-[14px] text-[#B8B0A6] max-w-xl leading-relaxed">
              {copy.home.newsletterDesc}
            </p>
          </div>
          <form onSubmit={handleSubscribe} className="lg:col-span-6 flex flex-col sm:flex-row gap-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={copy.home.newsletterPlaceholder}
              className="flex-1 min-h-[48px] px-4 bg-white/5 border border-white/20 text-[14px] text-[#FAF9F7] placeholder:text-[#9A9288] focus:border-[#C6B083] outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[48px] px-7 bg-[#FAF9F7] text-[#141312] text-[13px] font-medium hover:bg-[#EAE3D7] transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <span>{copy.home.newsletterBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Links Grid */}
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-14 grid grid-cols-2 md:grid-cols-4 gap-10">
        <div className="col-span-2 md:col-span-1">
          <div className="font-display text-[24px] tracking-[0.16em] text-[#FAF9F7]">
            HALİME KESKİN
          </div>
          <p className="mt-3 text-[13px] text-[#A8A096] leading-relaxed">
            {data ? tLoc(data.settings.atelierCity, lang) : 'İstanbul Atölye · Uluslararası Gönderim'}
          </p>
          <div className="mt-6 flex items-center gap-4 text-[12px]">
            <button
              onClick={() => setLang(lang === 'tr' ? 'en' : 'tr')}
              className="underline underline-offset-4 text-[#DDD6CC] hover:text-white"
            >
              {lang === 'tr' ? 'English' : 'Türkçe'}
            </button>
            <span className="text-white/20">/</span>
            <select
              aria-label={lang === 'tr' ? 'Para birimi' : 'Currency'}
              value={currency}
              onChange={(e) => setCurrency(e.target.value as 'TRY' | 'USD' | 'EUR')}
              className="bg-transparent text-[#DDD6CC] border-b border-white/25 py-0.5 outline-none text-[12px] tabular-nums"
            >
              <option value="TRY" className="text-[#141312]">TRY (₺)</option>
              <option value="USD" className="text-[#141312]">USD ($)</option>
              <option value="EUR" className="text-[#141312]">EUR (€)</option>
            </select>
          </div>
        </div>

        <div>
          <h3 className="text-[12px] font-sans font-medium tracking-[0.06em] text-[#FAF9F7] mb-4">
            {copy.footer.collections}
          </h3>
          <ul className="space-y-2.5 text-[13px] text-[#C8BAAA]">
            <li>
              <button
                onClick={() => navigate({ view: 'catalog', filter: 'new' })}
                className="hover:text-[#FAF8F5] transition-colors text-left"
              >
                {lang === 'tr' ? 'Yeni Gelenler' : 'New Arrivals'}
              </button>
            </li>
            {mainCats
              .filter((c) => !c.isCoutureGroup)
              .map((cat) => (
                <li key={cat.id}>
                  <button
                    onClick={() => navigate({ view: 'catalog', categorySlug: cat.slug })}
                    className="hover:text-[#FAF8F5] transition-colors text-left"
                  >
                    {tLoc(cat.name, lang)}
                  </button>
                </li>
              ))}
            <li>
              <button
                onClick={() => navigate({ view: 'catalog', filter: 'sale' })}
                className="hover:text-[#FAF8F5] transition-colors text-left"
              >
                {lang === 'tr' ? 'İndirimli Ürünler' : 'Sale'}
              </button>
            </li>
            <li>
              <button
                onClick={() => navigate({ view: 'catalog', categorySlug: 'haute-couture' })}
                className="hover:text-[#FAF8F5] transition-colors text-left"
              >
                {lang === 'tr' ? 'Abiye & Gelinlik' : 'Evening & Bridal'}
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-[12px] font-sans font-medium tracking-[0.06em] text-[#FAF9F7] mb-4">
            {copy.footer.clientCare}
          </h3>
          <ul className="space-y-2.5 text-[13px] text-[#B8B0A6]">
            <li>
              <button onClick={() => navigate({ view: 'account' })} className="hover:text-white transition-colors">
                {copy.footer.trackOrder}
              </button>
            </li>
            <li>
              <button onClick={() => navigate({ view: 'instagram' })} className="hover:text-white transition-colors">
                {lang === 'tr' ? 'Instagram Galerisi' : 'Instagram Gallery'}
              </button>
            </li>
            <li>
              <button onClick={() => navigate({ view: 'couture' })} className="hover:text-white transition-colors">
                {copy.home.bookAtelier}
              </button>
            </li>
            <li>
              <button onClick={() => navigate({ view: 'account' })} className="hover:text-white transition-colors">
                {copy.nav.account}
              </button>
            </li>
            {data && (
              <li>
                <a
                  href={buildWhatsappUrl(
                    data.settings.whatsappNumber,
                    lang === 'tr' ? 'Merhaba HALİME KESKİN,' : 'Hello HALİME KESKİN,'
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition-colors"
                >
                  {copy.footer.contact}
                </a>
              </li>
            )}
            <li>
              <button
                onClick={() => navigate({ view: 'admin' })}
                className="hover:text-white transition-colors text-[#C6B083]"
              >
                {lang === 'tr' ? 'Yönetim Paneli' : 'Admin Console'}
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-[12px] font-sans font-medium tracking-[0.06em] text-[#FAF9F7] mb-4">
            {copy.footer.legal}
          </h3>
          <ul className="space-y-2.5 text-[13px] text-[#B8B0A6]">
            {legalDocs.slice(0, 7).map((doc) => (
              <li key={doc.id}>
                <button
                  onClick={() => navigate({ view: 'legal', slug: doc.slug })}
                  className="hover:text-white transition-colors text-left"
                >
                  {tLoc(doc.title, lang)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Bottom Legal & Official Entity Line */}
      <div className="border-t border-white/10">
        <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-[12px] text-[#9A9288]">
          <div>
            © {new Date().getFullYear()} HALİME KESKİN. {copy.footer.rights}
          </div>
          <div>
            {copy.footer.corporateNote}: {data?.settings.legalCompanyName || 'HK Grup Tekstil İnşaat Limited Şirketi'}
          </div>
        </div>
      </div>
    </footer>
  );
}
