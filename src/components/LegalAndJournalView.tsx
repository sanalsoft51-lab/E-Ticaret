import { ArrowLeft } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { tLoc } from '../lib/i18n.ts';
import { EditorialImage } from './IconsAndMedia.tsx';

export function LegalView() {
  const { data, lang, route, navigate } = useStore();
  if (!data || route.view !== 'legal') return null;

  const docs = data.legalDocuments;
  const activeDoc = docs.find((d) => d.slug === route.slug) || docs[0];

  return (
    <div className="max-w-[1200px] mx-auto px-5 md:px-10 py-10 md:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <aside className="lg:col-span-3 space-y-1.5 text-[13px]">
          <div className="text-[12px] font-medium text-[#141312] mb-3">
            {lang === 'tr' ? 'Yasal Belgeler' : 'Legal Documents'}
          </div>
          {docs.map((doc) => (
            <button
              key={doc.id}
              onClick={() => navigate({ view: 'legal', slug: doc.slug })}
              className={`block w-full text-left py-2 border-b border-[#EAE5DC] transition-colors ${
                doc.slug === activeDoc.slug ? 'text-[#8A6D3B] font-medium' : 'text-[#66605A] hover:text-[#141312]'
              }`}
            >
              {tLoc(doc.title, lang)}
            </button>
          ))}
        </aside>

        <article className="lg:col-span-9 bg-[#FFFFFF] border border-[#E5DFD6] p-6 md:p-12 space-y-6">
          <div>
            <p className="text-[12px] text-[#66605A]">
              {data.settings.legalCompanyName} · {activeDoc.updatedAt}
            </p>
            <h1 className="mt-2 font-display text-[32px] md:text-[42px] text-[#141312]">
              {tLoc(activeDoc.title, lang)}
            </h1>
          </div>

          {activeDoc.requiresApprovalNote && (
            <div className="bg-[#F2EFEA] p-4 text-[12px] text-[#4E4943]">
              {lang === 'tr'
                ? 'Bilgilendirme: Bu metin şablon niteliğindedir. Gerçek satış öncesinde HK Grup Tekstil İnşaat Limited Şirketi hukuk danışmanı tarafından onaylanıp güncellenmelidir.'
                : 'Notice: This document is a draft template and must be approved by corporate legal counsel prior to live sales.'}
            </div>
          )}

          <div className="text-[14px] md:text-[15px] text-[#3F3B37] leading-relaxed whitespace-pre-line">
            {tLoc(activeDoc.content, lang)}
          </div>
        </article>
      </div>
    </div>
  );
}

export function JournalView() {
  const { data, lang, route, navigate } = useStore();
  if (!data || route.view !== 'journal') return null;

  const post = data.blogPosts.find((p) => p.slug === route.slug);
  if (!post) {
    return (
      <div className="max-w-xl mx-auto px-5 py-20 text-center">
        <button
          onClick={() => navigate({ view: 'home' })}
          className="min-h-[44px] px-6 border border-[#141312] text-[13px]"
        >
          {lang === 'tr' ? 'Ana Sayfaya Dön' : 'Back Home'}
        </button>
      </div>
    );
  }

  return (
    <article className="max-w-3xl mx-auto px-5 md:px-10 py-10 md:py-16 space-y-8">
      <button
        onClick={() => navigate({ view: 'home' })}
        className="flex items-center gap-2 text-[13px] text-[#66605A] hover:text-[#141312]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{lang === 'tr' ? 'Ana Sayfa' : 'Home'}</span>
      </button>

      <div>
        <div className="text-[12px] text-[#66605A] mb-2">
          {tLoc(post.category, lang)} · <span className="tabular-nums">{post.publishedAt}</span>
        </div>
        <h1 className="font-display text-[34px] md:text-[48px] text-[#141312] leading-[1.1]">
          {tLoc(post.title, lang)}
        </h1>
      </div>

      <EditorialImage src={post.image} alt={tLoc(post.title, lang)} aspectClass="aspect-[16/10]" />

      <p className="text-[16px] text-[#3F3B37] leading-relaxed">{tLoc(post.content, lang)}</p>
    </article>
  );
}
