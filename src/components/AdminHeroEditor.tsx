import { useState } from 'react';
import { ArrowDown, ArrowUp, Film, Image as ImageIcon, Plus, Trash2, Upload, X } from 'lucide-react';
import type { HeroSlide, HomeSection } from '../shared/types.ts';
import { uploadAdminMedia } from '../lib/api.ts';

interface AdminHeroEditorProps {
  section: HomeSection;
  authToken: string;
  onChange: (nextSection: HomeSection) => void;
  onToast: (message: string, tone: 'success' | 'error' | 'info') => void;
}

const ROUTE_PRESETS: Array<{ value: string; label: string }> = [
  { value: 'catalog/hazir-giyim', label: 'Hazır Giyim & Takımlar' },
  { value: 'catalog:new', label: 'Yeni Gelenler' },
  { value: 'catalog/dis-giyim', label: 'Dış Giyim' },
  { value: 'catalog/trenckot', label: 'Trençkot' },
  { value: 'catalog/canta-aksesuar', label: 'Çanta & Aksesuar' },
  { value: 'catalog:sale', label: 'İndirimli Ürünler' },
  { value: 'catalog:featured', label: 'Öne Çıkan Ürünler' },
  { value: 'catalog', label: 'Tüm Ürünler' },
  { value: 'catalog/haute-couture', label: 'Abiye & Gelinlik Kategorisi' },
  { value: 'couture', label: 'Özel Tasarım & Randevu' },
];

const FOCAL_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'object-[68%_22%]', label: 'Sağ Üst (Editoryal)' },
  { value: 'object-[50%_18%]', label: 'Üst Merkez (Portre)' },
  { value: 'object-[50%_20%]', label: 'Orta Üst' },
  { value: 'object-center', label: 'Tam Merkez' },
  { value: 'object-top', label: 'En Üst' },
];

function createEmptySlide(order: number): HeroSlide {
  return {
    id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    eyebrow: { tr: 'Yeni Koleksiyon', en: 'New Collection' },
    title: { tr: 'Yeni Kampanya Sahnesi', en: 'New Campaign Scene' },
    subtitle: {
      tr: 'Bu sahneye ait kısa açıklamayı buraya yazınız.',
      en: 'Add a concise editorial subtitle for this campaign scene.',
    },
    ctaLabel: { tr: 'Koleksiyonu Keşfet', en: 'Explore Collection' },
    ctaHref: 'catalog',
    secondaryCtaLabel: { tr: 'Atölye Randevusu', en: 'Book Atelier' },
    secondaryCtaHref: 'couture',
    desktopImage: '/src/assets/images/hero_couture_campaign_1798200889932.jpg',
    mobileImage: '/src/assets/images/hero_couture_campaign_1798200889932.jpg',
    desktopVideoUrl: '',
    mobileVideoUrl: '',
    focalPoint: 'object-[50%_20%]',
    order,
    active: true,
  };
}

export function AdminHeroEditor({ section, authToken, onChange, onToast }: AdminHeroEditorProps) {
  const [uploadingKey, setUploadingKey] = useState<string>('');
  const slides = section.heroSlides || [];
  const intervalSec = Math.round(((section.autoplayIntervalMs || 9000) / 1000) * 10) / 10;

  const updateSlide = (idx: number, patch: Partial<HeroSlide>) => {
    const next = [...slides];
    next[idx] = { ...next[idx], ...patch };
    onChange({ ...section, heroSlides: next });
  };

  const moveSlide = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChange({
      ...section,
      heroSlides: next.map((s, i) => ({ ...s, order: i + 1 })),
    });
  };

  const removeSlide = (idx: number) => {
    if (slides.length <= 1) {
      onToast('En az bir hero sahnesi aktif kalmalıdır.', 'info');
      return;
    }
    const next = slides.filter((_, i) => i !== idx).map((s, i) => ({ ...s, order: i + 1 }));
    onChange({ ...section, heroSlides: next });
  };

  const addSlide = () => {
    const next = [...slides, createEmptySlide(slides.length + 1)];
    onChange({ ...section, heroSlides: next });
  };

  const handleUpload = async (
    idx: number,
    field: 'desktopImage' | 'mobileImage' | 'desktopVideoUrl' | 'mobileVideoUrl',
    file: File | undefined
  ) => {
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      onToast('Dosya boyutu en fazla 25 MB olabilir.', 'error');
      return;
    }
    const key = `${slides[idx].id}:${field}`;
    setUploadingKey(key);
    try {
      const res = await uploadAdminMedia(file, authToken);
      updateSlide(idx, { [field]: res.url });
      onToast(res.kind === 'video' ? 'Video yüklendi. Yayınlamak için "Değişiklikleri Yayınla" butonuna basın.' : 'Görsel yüklendi. Yayınlamak için kaydedin.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Dosya yüklenemedi.', 'error');
    } finally {
      setUploadingKey('');
    }
  };

  return (
    <div className="pt-4 mt-3 border-t border-[#E5DFD6] space-y-5">
      {/* Global Hero Playback Settings */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FAF9F7] border border-[#E5DFD6] p-4">
        <div className="space-y-1">
          <div className="text-[13px] font-medium text-[#141312]">Sinematik Hero Slider Sahneleri</div>
          <p className="text-[12px] text-[#66605A]">
            Her sahne için ayrı masaüstü/mobil video (MP4/WebM, maks. 25 MB) ve poster görseli yükleyebilirsiniz. Video yüklenmeyen sahnelerde yüksek kaliteli poster görseli yumuşak sinematik geçişle gösterilir.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <label className="text-[12px] text-[#3F3B37] whitespace-nowrap">
            Otomatik Geçiş (sn)
          </label>
          <input
            type="number"
            min={4}
            max={20}
            step={1}
            value={intervalSec}
            onChange={(e) => {
              const sec = Math.min(20, Math.max(4, Number(e.target.value) || 9));
              onChange({ ...section, autoplayIntervalMs: sec * 1000 });
            }}
            className="w-20 min-h-[38px] px-2.5 border border-[#DDD6CA] bg-[#FFFFFF] text-[13px] tabular-nums"
          />
        </div>
      </div>

      {/* Slide Cards */}
      <div className="space-y-4">
        {slides.map((slide, idx) => {
          const hasVideo = Boolean(slide.desktopVideoUrl?.trim() || slide.mobileVideoUrl?.trim());
          return (
            <div key={slide.id} className="border border-[#E5DFD6] bg-[#FAF9F7]/60 p-4 space-y-4">
              {/* Slide Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E5DFD6]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-16 h-10 bg-[#141312] overflow-hidden shrink-0 border border-[#DDD6CA]">
                    {slide.desktopImage && (
                      <img
                        src={slide.desktopImage}
                        alt={slide.title.tr}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#141312] truncate">
                      {String(idx + 1).padStart(2, '0')}. {slide.title.tr || 'Başlıksız Sahne'}
                    </div>
                    <div className="text-[11px] text-[#66605A] flex items-center gap-1.5 mt-0.5">
                      {hasVideo ? (
                        <>
                          <Film className="w-3 h-3 text-[#8A6D3B]" />
                          <span>Video tanımlı · Poster yedekli</span>
                        </>
                      ) : (
                        <>
                          <ImageIcon className="w-3 h-3" />
                          <span>Poster görseli modu</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <label className="text-[12px] flex items-center gap-1.5 text-[#3F3B37]">
                    <input
                      type="checkbox"
                      checked={slide.active}
                      onChange={(e) => updateSlide(idx, { active: e.target.checked })}
                    />
                    Yayında
                  </label>
                  <button
                    type="button"
                    onClick={() => moveSlide(idx, -1)}
                    aria-label="Yukarı taşı"
                    className="p-1.5 border border-[#DDD6CA] bg-[#FFFFFF] hover:border-[#141312]"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSlide(idx, 1)}
                    aria-label="Aşağı taşı"
                    className="p-1.5 border border-[#DDD6CA] bg-[#FFFFFF] hover:border-[#141312]"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSlide(idx)}
                    aria-label="Sahneyi sil"
                    className="p-1.5 border border-[#DDD6CA] bg-[#FFFFFF] text-[#8A837B] hover:text-red-700 hover:border-red-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Copy Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]">
                <input
                  value={slide.eyebrow.tr}
                  onChange={(e) => updateSlide(idx, { eyebrow: { ...slide.eyebrow, tr: e.target.value } })}
                  placeholder="Üst Etiket (TR) — ör. Haute Couture · 2026"
                  className="min-h-[40px] px-3 border border-[#DDD6CA] bg-[#FFFFFF]"
                />
                <input
                  value={slide.eyebrow.en}
                  onChange={(e) => updateSlide(idx, { eyebrow: { ...slide.eyebrow, en: e.target.value } })}
                  placeholder="Eyebrow (EN)"
                  className="min-h-[40px] px-3 border border-[#DDD6CA] bg-[#FFFFFF]"
                />
                <input
                  value={slide.title.tr}
                  onChange={(e) => updateSlide(idx, { title: { ...slide.title, tr: e.target.value } })}
                  placeholder="Sahne Başlığı (TR)"
                  className="min-h-[40px] px-3 border border-[#DDD6CA] bg-[#FFFFFF]"
                />
                <input
                  value={slide.title.en}
                  onChange={(e) => updateSlide(idx, { title: { ...slide.title, en: e.target.value } })}
                  placeholder="Scene Title (EN)"
                  className="min-h-[40px] px-3 border border-[#DDD6CA] bg-[#FFFFFF]"
                />
                <textarea
                  rows={2}
                  value={slide.subtitle.tr}
                  onChange={(e) => updateSlide(idx, { subtitle: { ...slide.subtitle, tr: e.target.value } })}
                  placeholder="Açıklama (TR)"
                  className="p-2.5 border border-[#DDD6CA] bg-[#FFFFFF]"
                />
                <textarea
                  rows={2}
                  value={slide.subtitle.en}
                  onChange={(e) => updateSlide(idx, { subtitle: { ...slide.subtitle, en: e.target.value } })}
                  placeholder="Subtitle (EN)"
                  className="p-2.5 border border-[#DDD6CA] bg-[#FFFFFF]"
                />
              </div>

              {/* CTA Fields */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[13px]">
                <input
                  value={slide.ctaLabel.tr}
                  onChange={(e) => updateSlide(idx, { ctaLabel: { ...slide.ctaLabel, tr: e.target.value } })}
                  placeholder="Ana Buton (TR)"
                  className="min-h-[40px] px-3 border border-[#DDD6CA] bg-[#FFFFFF]"
                />
                <input
                  value={slide.ctaLabel.en}
                  onChange={(e) => updateSlide(idx, { ctaLabel: { ...slide.ctaLabel, en: e.target.value } })}
                  placeholder="Primary Button (EN)"
                  className="min-h-[40px] px-3 border border-[#DDD6CA] bg-[#FFFFFF]"
                />
                <select
                  value={slide.ctaHref}
                  onChange={(e) => updateSlide(idx, { ctaHref: e.target.value })}
                  className="min-h-[40px] px-3 border border-[#DDD6CA] bg-[#FFFFFF]"
                >
                  {ROUTE_PRESETS.map((r) => (
                    <option key={r.value} value={r.value}>
                      Hedef: {r.label}
                    </option>
                  ))}
                </select>
                <input
                  value={slide.secondaryCtaLabel?.tr || ''}
                  onChange={(e) =>
                    updateSlide(idx, {
                      secondaryCtaLabel: {
                        tr: e.target.value,
                        en: slide.secondaryCtaLabel?.en || e.target.value,
                      },
                    })
                  }
                  placeholder="İkincil Buton (TR)"
                  className="min-h-[40px] px-3 border border-[#DDD6CA] bg-[#FFFFFF]"
                />
                <select
                  value={slide.secondaryCtaHref || 'couture'}
                  onChange={(e) => updateSlide(idx, { secondaryCtaHref: e.target.value })}
                  className="min-h-[40px] px-3 border border-[#DDD6CA] bg-[#FFFFFF]"
                >
                  {ROUTE_PRESETS.map((r) => (
                    <option key={r.value} value={r.value}>
                      2. Hedef: {r.label}
                    </option>
                  ))}
                </select>
                <select
                  value={slide.focalPoint || 'object-center'}
                  onChange={(e) => updateSlide(idx, { focalPoint: e.target.value })}
                  className="min-h-[40px] px-3 border border-[#DDD6CA] bg-[#FFFFFF]"
                >
                  {FOCAL_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      Kadraj: {f.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Media Upload Grid: Posters & Optional Videos */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[12px]">
                {(
                  [
                    { field: 'desktopImage', label: 'Masaüstü Poster Görseli (16:9)', accept: 'image/jpeg,image/png,image/webp', isVideo: false },
                    { field: 'mobileImage', label: 'Mobil Dikey Poster Görseli (9:16)', accept: 'image/jpeg,image/png,image/webp', isVideo: false },
                    { field: 'desktopVideoUrl', label: 'Masaüstü Video (MP4/WebM · İsteğe Bağlı)', accept: 'video/mp4,video/webm', isVideo: true },
                    { field: 'mobileVideoUrl', label: 'Mobil Dikey Video (MP4/WebM · İsteğe Bağlı)', accept: 'video/mp4,video/webm', isVideo: true },
                  ] as const
                ).map(({ field, label, accept, isVideo }) => {
                  const val = slide[field] || '';
                  const busy = uploadingKey === `${slide.id}:${field}`;
                  return (
                    <div key={field} className="space-y-1.5">
                      <div className="text-[#3F3B37] font-medium flex items-center justify-between">
                        <span>{label}</span>
                        {val && isVideo && (
                          <button
                            type="button"
                            onClick={() => updateSlide(idx, { [field]: '' })}
                            className="text-[11px] text-[#8A837B] hover:text-red-700 flex items-center gap-1"
                          >
                            <X className="w-3 h-3" />
                            <span>Kaldır</span>
                          </button>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <input
                          value={val}
                          onChange={(e) => updateSlide(idx, { [field]: e.target.value })}
                          placeholder={isVideo ? '/uploads/... veya https://...mp4' : '/src/assets/... veya https://...'}
                          className="flex-1 min-w-0 min-h-[38px] px-2.5 border border-[#DDD6CA] bg-[#FFFFFF] text-[12px]"
                        />
                        <label className="min-h-[38px] px-3 border border-[#141312] bg-[#FFFFFF] text-[#141312] hover:bg-[#141312] hover:text-[#FAF9F7] transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{busy ? 'Yükleniyor...' : isVideo ? 'Video Yükle' : 'Görsel Yükle'}</span>
                          <input
                            type="file"
                            accept={accept}
                            disabled={busy}
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              handleUpload(idx, field, file);
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={addSlide}
        className="min-h-[42px] px-5 border border-[#141312] text-[#141312] text-[13px] hover:bg-[#141312] hover:text-[#FAF9F7] transition-colors inline-flex items-center gap-2"
      >
        <Plus className="w-4 h-4" />
        <span>Yeni Sahne Ekle</span>
      </button>
    </div>
  );
}
