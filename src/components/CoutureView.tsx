import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Calendar, CheckCircle2, MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { APPOINTMENT_SERVICE_LABELS, tLoc } from '../lib/i18n.ts';
import { apiRequest, buildWhatsappUrl } from '../lib/api.ts';
import { EditorialImage } from './IconsAndMedia.tsx';
import { ProductCard } from './ProductCard.tsx';
import type { Appointment } from '../shared/types.ts';

function inferServiceType(collectionSlug?: string): Appointment['serviceType'] {
  if (!collectionSlug) return 'bridal';
  if (collectionSlug.includes('nisan')) return 'engagement';
  if (collectionSlug.includes('gelin')) return 'bridal';
  if (collectionSlug.includes('abiye')) return 'evening';
  return 'bespoke';
}

export function CoutureView() {
  const { data, lang, route, navigate, showToast } = useStore();
  const activeSlug = route.view === 'couture' ? route.collectionSlug : undefined;

  const [form, setForm] = useState({
    customerName: '',
    email: '',
    phone: '',
    cityCountry: 'İstanbul, Türkiye',
    serviceType: inferServiceType(activeSlug),
    collectionSlug: activeSlug || 'haute-couture-gelinlik',
    preferredDate: new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10),
    preferredTime: '14:00',
    sizeEstimate: '38',
    designPreferences: '',
    referenceImageUrl: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<Appointment | null>(null);

  useEffect(() => {
    if (activeSlug) {
      setForm((prev) => ({
        ...prev,
        collectionSlug: activeSlug,
        serviceType: inferServiceType(activeSlug),
      }));
    }
  }, [activeSlug]);

  if (!data) return null;

  const collections = data.collections.filter((c) => c.active).sort((a, b) => a.order - b.order);
  const activeCollection = activeSlug ? collections.find((c) => c.slug === activeSlug) : undefined;
  const coutureProducts = data.products.filter((p) => p.isCouture && p.active);

  const collectionProducts = activeCollection
    ? data.products.filter(
        (p) =>
          p.active &&
          (activeCollection.featuredProductIds.includes(p.id) || p.isCouture)
      )
    : coutureProducts;

  const handleScrollToForm = (slug?: string) => {
    if (slug) {
      setForm((f) => ({
        ...f,
        collectionSlug: slug,
        serviceType: inferServiceType(slug),
      }));
    }
    const el = document.getElementById('randevu-formu');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest<{ appointment: Appointment }>('/api/appointments', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setConfirmed(res.appointment);
      showToast(
        lang === 'tr'
          ? 'Atölye randevu talebiniz oluşturuldu.'
          : 'Your atelier appointment request has been received.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Hata oluştu.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FAF6F0]">
      {activeCollection ? (
        /* Dedicated Individual Collection Page */
        <>
          <section className="max-w-[1440px] mx-auto px-5 md:px-10 pt-8 md:pt-12 pb-14 border-b border-[#E0D5C5]">
            <button
              type="button"
              onClick={() => navigate({ view: 'couture' })}
              className="inline-flex items-center gap-2 text-[13px] text-[#5B4636] hover:text-[#231C16] mb-8 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.6} />
              <span>{lang === 'tr' ? 'Tüm Koleksiyonlara Dön' : 'Back to All Collections'}</span>
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
              <div className="lg:col-span-6">
                <EditorialImage
                  src={activeCollection.heroImage}
                  alt={tLoc(activeCollection.title, lang)}
                  aspectClass="aspect-[3/4]"
                  objectPosition="object-[50%_18%]"
                />
              </div>

              <div className="lg:col-span-6 space-y-6">
                <p className="text-[12px] tracking-[0.16em] text-[#9C7A3C]">
                  {activeCollection.season}
                </p>
                <h1 className="font-display text-[38px] md:text-[56px] font-normal text-[#231C16] leading-[1.06] text-balance">
                  {tLoc(activeCollection.title, lang)}
                </h1>
                <p className="text-[17px] text-[#5B4636] leading-relaxed">
                  {tLoc(activeCollection.subtitle, lang)}
                </p>
                <p className="text-[15px] text-[#6B5D50] leading-relaxed">
                  {tLoc(activeCollection.story, lang)}
                </p>
                <div className="py-5 border-y border-[#E0D5C5] text-[14px] text-[#5B4636] leading-relaxed">
                  <strong className="font-medium text-[#231C16]">
                    {lang === 'tr' ? 'Atölye Notu: ' : 'Atelier Craft: '}
                  </strong>
                  {tLoc(activeCollection.craftNotes, lang)}
                </div>

                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => handleScrollToForm(activeCollection.slug)}
                    className="min-h-[48px] px-7 bg-[#231C16] text-[#FAF6F0] text-[13px] tracking-[0.04em] inline-flex items-center justify-center gap-2 hover:bg-[#5B4636] transition-colors"
                  >
                    <Calendar className="w-4 h-4" strokeWidth={1.6} />
                    <span>{lang === 'tr' ? 'Bu Koleksiyon İçin Randevu' : 'Reserve Private Fitting'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate({ view: 'catalog', filter: 'couture' })}
                    className="min-h-[48px] px-7 border border-[#5B4636] text-[13px] text-[#231C16] hover:bg-[#231C16]/5 transition-colors"
                  >
                    {lang === 'tr' ? 'Mağaza Seçkisini Gör' : 'Browse Ready Pieces'}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Individual High-Resolution Collection Gallery (separate editorial frames, no collage) */}
          {activeCollection.gallery && activeCollection.gallery.length > 1 && (
            <section className="bg-[#EFE7DA] border-b border-[#E0D5C5] py-14 md:py-20">
              <div className="max-w-[1440px] mx-auto px-5 md:px-10">
                <h2 className="font-display text-[28px] md:text-[38px] text-[#231C16] mb-8">
                  {lang === 'tr' ? 'Koleksiyon Lookbook' : 'Collection Lookbook'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                  {activeCollection.gallery.map((imgUrl, i) => (
                    <div key={`${activeCollection.id}-gal-${i}`} className="flex flex-col">
                      <EditorialImage
                        src={imgUrl}
                        alt={`${tLoc(activeCollection.title, lang)} ${i + 1}`}
                        aspectClass="aspect-[3/4]"
                        objectPosition="object-[50%_18%]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Other Collections Cross-Navigation */}
          <section className="bg-[#FAF6F0] border-b border-[#E0D5C5] py-14 md:py-16">
            <div className="max-w-[1440px] mx-auto px-5 md:px-10">
              <h2 className="font-display text-[26px] md:text-[32px] text-[#231C16] mb-7">
                {lang === 'tr' ? 'Diğer Koleksiyonlarımız' : 'Explore Other Collections'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {collections
                  .filter((c) => c.slug !== activeCollection.slug)
                  .map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => navigate({ view: 'couture', collectionSlug: col.slug })}
                      className="group text-left flex flex-col"
                    >
                      <EditorialImage
                        src={col.heroImage}
                        alt={tLoc(col.title, lang)}
                        aspectClass="aspect-[3/4]"
                        objectPosition="object-[50%_18%]"
                        className="group-hover:[&_img]:scale-[1.03]"
                      />
                      <div className="pt-3.5 flex items-baseline justify-between gap-2">
                        <span className="font-display text-[22px] text-[#231C16] group-hover:text-[#9C7A3C] transition-colors">
                          {tLoc(col.title, lang)}
                        </span>
                        <ArrowRight className="w-4 h-4 text-[#9C7A3C] shrink-0" />
                      </div>
                    </button>
                  ))}
              </div>
            </div>
          </section>
        </>
      ) : (
        /* All Collections & Atelier Overview */
        <>
          <section className="max-w-[1440px] mx-auto px-5 md:px-10 pt-12 pb-16 border-b border-[#E0D5C5]">
            <p className="text-[12px] tracking-[0.16em] text-[#9C7A3C] mb-3">
              {lang === 'tr' ? 'Haute Couture & Kişiye Özel Tasarım' : 'Haute Couture & Bespoke Atelier'}
            </p>
            <h1 className="font-display text-[38px] md:text-[58px] font-normal text-[#231C16] leading-[1.08] max-w-3xl text-balance">
              {lang === 'tr'
                ? 'Size Özel Tasarlanan Zamansız Miras Parçalar'
                : 'Heirloom Silhouettes Crafted Exclusively for You'}
            </h1>
            <p className="mt-5 text-[15px] md:text-[16px] text-[#5B4636] max-w-2xl leading-relaxed">
              {lang === 'tr'
                ? 'Nişanlık, gelinlik, abiye ve kişiye özel tasarım koleksiyonlarımızda ilk eskiz görüşmesinden son prova teslimine kadar birebir atölye deneyimi sunuyoruz. Yurt dışındaki müşterilerimiz için çevrimiçi ölçü danışmanlığı ve uluslararası sigortalı gönderim sağlıyoruz.'
                : 'From bridal and engagement couture to gala and bespoke creations, every piece undergoes private consultations and multi-step atelier fittings. Virtual measurement consultations and insured international delivery are available worldwide.'}
            </p>
          </section>

          <div className="divide-y divide-[#E0D5C5]">
            {collections.map((col, idx) => (
              <section key={col.id} className={idx % 2 === 1 ? 'bg-[#EFE7DA]' : 'bg-[#FAF6F0]'}>
                <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-14 md:py-20">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
                    <button
                      type="button"
                      onClick={() => navigate({ view: 'couture', collectionSlug: col.slug })}
                      aria-label={tLoc(col.title, lang)}
                      className={`group lg:col-span-6 text-left overflow-hidden ${idx % 2 === 1 ? 'lg:order-2' : ''}`}
                    >
                      <EditorialImage
                        src={col.heroImage}
                        alt={tLoc(col.title, lang)}
                        aspectClass="aspect-[3/4]"
                        objectPosition="object-[50%_18%]"
                        className="group-hover:[&_img]:scale-[1.03]"
                      />
                    </button>
                    <div className={`lg:col-span-6 space-y-5 ${idx % 2 === 1 ? 'lg:order-1' : ''}`}>
                      <div className="text-[12px] tracking-[0.14em] text-[#9C7A3C]">{col.season}</div>
                      <h2 className="font-display text-[32px] md:text-[46px] font-normal text-[#231C16] leading-tight">
                        {tLoc(col.title, lang)}
                      </h2>
                      <p className="text-[16px] text-[#5B4636]">{tLoc(col.subtitle, lang)}</p>
                      <p className="text-[14px] text-[#6B5D50] leading-relaxed">{tLoc(col.story, lang)}</p>
                      <div className="py-4 border-y border-[#E0D5C5] text-[13px] text-[#5B4636]">
                        <strong className="font-medium text-[#231C16]">
                          {lang === 'tr' ? 'Atölye Notu: ' : 'Craftsmanship: '}
                        </strong>
                        {tLoc(col.craftNotes, lang)}
                      </div>
                      <div className="pt-2 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => navigate({ view: 'couture', collectionSlug: col.slug })}
                          className="min-h-[46px] px-6 bg-[#231C16] text-[#FAF6F0] text-[13px] inline-flex items-center gap-2 hover:bg-[#5B4636] transition-colors"
                        >
                          <span>{lang === 'tr' ? 'Koleksiyon Sayfasını Aç' : 'Open Collection'}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleScrollToForm(col.slug)}
                          className="min-h-[46px] px-6 border border-[#5B4636] text-[13px] text-[#231C16] inline-flex items-center gap-2 hover:bg-[#231C16]/5 transition-colors"
                        >
                          <Calendar className="w-4 h-4" />
                          <span>{lang === 'tr' ? 'Randevu Al' : 'Request Fitting'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            ))}
          </div>
        </>
      )}

      {/* Curated Couture Pieces Grid */}
      {collectionProducts.length > 0 && (
        <section className="bg-[#F3ECE1] border-y border-[#E0D5C5] py-16 md:py-20">
          <div className="max-w-[1440px] mx-auto px-5 md:px-10">
            <h2 className="font-display text-[30px] md:text-[40px] text-[#231C16] mb-8">
              {lang === 'tr' ? 'Özel Tasarım Seçkisi' : 'Signature Couture Pieces'}
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 md:gap-7">
              {collectionProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Bespoke Appointment Booking Section */}
      <section id="randevu-formu" className="max-w-4xl mx-auto px-5 md:px-10 py-16 md:py-24">
        <div className="text-center mb-10">
          <p className="text-[12px] tracking-[0.14em] text-[#9C7A3C] mb-2">
            {lang === 'tr' ? 'İstanbul Atölye & Çevrimiçi Görüşme' : 'Istanbul Atelier & Virtual Consultation'}
          </p>
          <h2 className="font-display text-[34px] md:text-[46px] font-normal text-[#231C16]">
            {lang === 'tr' ? 'Özel Tasarım Randevusu Oluşturun' : 'Reserve a Private Fitting'}
          </h2>
          <p className="mt-2 text-[14px] text-[#6B5D50] max-w-xl mx-auto">
            {lang === 'tr'
              ? 'Tercih ettiğiniz tarih, saat ve tasarım detaylarını iletin; stil danışmanımız onay için sizinle en kısa sürede iletişime geçsin.'
              : 'Share your preferred date, service, and inspirations; our concierge team will confirm your session promptly.'}
          </p>
        </div>

        {confirmed ? (
          <div className="border border-[#E0D5C5] bg-[#FFFFFF] p-8 md:p-10 text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-[#9C7A3C] mx-auto" strokeWidth={1.4} />
            <h3 className="font-display text-[30px] text-[#231C16]">
              {lang === 'tr' ? 'Randevu Talebiniz Alındı' : 'Appointment Request Received'}
            </h3>
            <p className="text-[14px] text-[#5B4636]">
              {lang === 'tr' ? 'Takip Kodunuz: ' : 'Reference Code: '}
              <strong className="font-mono text-[#231C16]">{confirmed.code}</strong>
            </p>
            <p className="text-[13px] text-[#6B5D50] tabular-nums">
              {confirmed.preferredDate} · {confirmed.preferredTime} ·{' '}
              {tLoc(APPOINTMENT_SERVICE_LABELS[confirmed.serviceType], lang)}
            </p>
            <div className="pt-4 flex flex-col sm:flex-row justify-center gap-3">
              <a
                href={buildWhatsappUrl(
                  data.settings.whatsappNumber,
                  `Merhaba HALİME KESKİN, randevu talebim (${confirmed.code}) hakkında bilgi paylaşmak istiyorum.`
                )}
                target="_blank"
                rel="noreferrer"
                className="min-h-[48px] px-6 bg-[#231C16] text-[#FAF6F0] text-[13px] inline-flex items-center justify-center gap-2 hover:bg-[#5B4636]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{lang === 'tr' ? 'WhatsApp ile Hızlandır' : 'Confirm via WhatsApp'}</span>
              </a>
              <button
                type="button"
                onClick={() => setConfirmed(null)}
                className="min-h-[48px] px-6 border border-[#E0D5C5] text-[13px] text-[#231C16] hover:border-[#231C16]"
              >
                {lang === 'tr' ? 'Yeni Talep Oluştur' : 'Book Another'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="border border-[#E0D5C5] bg-[#FFFFFF] p-6 md:p-10 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-[12px] text-[#6B5D50] mb-1.5">
                  {lang === 'tr' ? 'Ad Soyad *' : 'Full Name *'}
                </label>
                <input
                  required
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  className="w-full min-h-[46px] px-3.5 border border-[#E0D5C5] bg-[#FAF6F0] text-[14px] outline-none focus:border-[#231C16]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#6B5D50] mb-1.5">
                  {lang === 'tr' ? 'E-posta *' : 'Email *'}
                </label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full min-h-[46px] px-3.5 border border-[#E0D5C5] bg-[#FAF6F0] text-[14px] outline-none focus:border-[#231C16]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#6B5D50] mb-1.5">
                  {lang === 'tr' ? 'Telefon / WhatsApp *' : 'Phone / WhatsApp *'}
                </label>
                <input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+90 5XX XXX XX XX"
                  className="w-full min-h-[46px] px-3.5 border border-[#E0D5C5] bg-[#FAF6F0] text-[14px] outline-none focus:border-[#231C16]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#6B5D50] mb-1.5">
                  {lang === 'tr' ? 'Şehir / Ülke' : 'City / Country'}
                </label>
                <input
                  value={form.cityCountry}
                  onChange={(e) => setForm({ ...form, cityCountry: e.target.value })}
                  className="w-full min-h-[46px] px-3.5 border border-[#E0D5C5] bg-[#FAF6F0] text-[14px] outline-none focus:border-[#231C16]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#6B5D50] mb-1.5">
                  {lang === 'tr' ? 'Hizmet Türü *' : 'Service Type *'}
                </label>
                <select
                  value={form.serviceType}
                  onChange={(e) => setForm({ ...form, serviceType: e.target.value as Appointment['serviceType'] })}
                  className="w-full min-h-[46px] px-3.5 border border-[#E0D5C5] bg-[#FAF6F0] text-[14px] outline-none focus:border-[#231C16]"
                >
                  {Object.entries(APPOINTMENT_SERVICE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {tLoc(v, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] text-[#6B5D50] mb-1.5">
                  {lang === 'tr' ? 'Koleksiyon Seçimi' : 'Collection Interest'}
                </label>
                <select
                  value={form.collectionSlug}
                  onChange={(e) => setForm({ ...form, collectionSlug: e.target.value })}
                  className="w-full min-h-[46px] px-3.5 border border-[#E0D5C5] bg-[#FAF6F0] text-[14px] outline-none focus:border-[#231C16]"
                >
                  {collections.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {tLoc(c.title, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] text-[#6B5D50] mb-1.5">
                  {lang === 'tr' ? 'Tercih Edilen Tarih *' : 'Preferred Date *'}
                </label>
                <input
                  required
                  type="date"
                  value={form.preferredDate}
                  onChange={(e) => setForm({ ...form, preferredDate: e.target.value })}
                  className="w-full min-h-[46px] px-3.5 border border-[#E0D5C5] bg-[#FAF6F0] text-[14px] outline-none focus:border-[#231C16] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#6B5D50] mb-1.5">
                  {lang === 'tr' ? 'Saat Aralığı' : 'Preferred Time'}
                </label>
                <select
                  value={form.preferredTime}
                  onChange={(e) => setForm({ ...form, preferredTime: e.target.value })}
                  className="w-full min-h-[46px] px-3.5 border border-[#E0D5C5] bg-[#FAF6F0] text-[14px] outline-none focus:border-[#231C16] tabular-nums"
                >
                  {['10:30', '12:00', '14:00', '15:30', '17:00'].map((tm) => (
                    <option key={tm} value={tm}>
                      {tm}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[12px] text-[#6B5D50] mb-1.5">
                {lang === 'tr'
                  ? 'Tasarım Tercihleri, Kumaş / Renk Notları'
                  : 'Design Preferences, Fabric & Silhouette Notes'}
              </label>
              <textarea
                rows={4}
                value={form.designPreferences}
                onChange={(e) => setForm({ ...form, designPreferences: e.target.value })}
                placeholder={
                  lang === 'tr'
                    ? 'Örn: Düğün tarihim, hayal ettiğim yaka/kol detayları, tercih ettiğim renk tonları (zümrüt, bordo, pudra, lila, fildişi)...'
                    : 'e.g., Wedding date, preferred neckline or sleeve details, color palette (emerald, burgundy, blush, lilac, ivory)...'
                }
                className="w-full p-3.5 border border-[#E0D5C5] bg-[#FAF6F0] text-[14px] outline-none focus:border-[#231C16]"
              />
            </div>

            <div>
              <label className="block text-[12px] text-[#6B5D50] mb-1.5">
                {lang === 'tr' ? 'Referans Görsel Bağlantısı (Opsiyonel)' : 'Reference Image URL (Optional)'}
              </label>
              <input
                type="url"
                value={form.referenceImageUrl}
                onChange={(e) => setForm({ ...form, referenceImageUrl: e.target.value })}
                placeholder="https://..."
                className="w-full min-h-[46px] px-3.5 border border-[#E0D5C5] bg-[#FAF6F0] text-[14px] outline-none focus:border-[#231C16]"
              />
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 min-h-[50px] bg-[#231C16] text-[#FAF6F0] text-[13px] font-medium tracking-[0.04em] hover:bg-[#5B4636] disabled:opacity-60 transition-colors"
              >
                {submitting
                  ? lang === 'tr'
                    ? 'Gönderiliyor...'
                    : 'Submitting...'
                  : lang === 'tr'
                    ? 'Randevu Talebini Gönder'
                    : 'Submit Appointment Request'}
              </button>
              <a
                href={buildWhatsappUrl(
                  data.settings.whatsappNumber,
                  lang === 'tr'
                    ? 'Merhaba HALİME KESKİN, özel tasarım ve prova randevusu hakkında görüşmek istiyorum.'
                    : 'Hello HALİME KESKİN, I would like to schedule a bespoke consultation.'
                )}
                target="_blank"
                rel="noreferrer"
                className="min-h-[50px] px-6 border border-[#E0D5C5] text-[13px] text-[#231C16] flex items-center justify-center gap-2 hover:border-[#231C16]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
