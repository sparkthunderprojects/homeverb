'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ImagePlus, Loader2, Plus, Trash2 } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { uploadImage } from '@/lib/upload';
import { bumpPublicData } from '@/lib/revalidate';
import { Inline, Markdown } from '@/components/guides/markdown';
import { DEFAULT_CATEGORIES, slugify, type Article } from '@/lib/guides/types';

type Faq = { q: string; a: string };
type Source = { title: string; url: string };

const today = () => new Date().toISOString().slice(0, 10);
const input = 'mt-1 w-full rounded-[3px] border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600';
const label = 'block text-sm font-medium text-slate-700';

export function ArticleEditor({ article, others, authorName }: { article: Article | null; others: { slug: string; title: string }[]; authorName: string }) {
  const router = useRouter();
  const supabase = createSupabaseBrowserClient();
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const [title, setTitle] = useState(article?.title || '');
  const [slug, setSlug] = useState(article?.slug || '');
  const [slugTouched, setSlugTouched] = useState(!!article);
  const [description, setDescription] = useState(article?.description || '');
  const [category, setCategory] = useState(article?.category || 'Buying');
  const [topic, setTopic] = useState(article?.topic || '');
  const [sortOrder, setSortOrder] = useState<number>(article?.sort_order ?? 100);
  const [scope, setScope] = useState(article?.scope || 'England');
  const [intro, setIntro] = useState(article?.intro || '');
  const [summary, setSummary] = useState((article?.summary || []).join('\n'));
  const [body, setBody] = useState(article?.body || '');
  const [faqs, setFaqs] = useState<Faq[]>(article?.faqs || []);
  const [sources, setSources] = useState<Source[]>(article?.sources || []);
  const [related, setRelated] = useState<string[]>(article?.related || []);
  const [cover, setCover] = useState(article?.cover_url || '');
  const [checked, setChecked] = useState(article?.checked_on || today());
  const [status, setStatus] = useState<'draft' | 'published'>(article?.status || 'draft');
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [busy, setBusy] = useState<'' | 'save' | 'cover' | 'image' | 'delete'>('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const onTitle = (v: string) => {
    setTitle(v);
    if (!slugTouched) setSlug(slugify(v));
  };

  async function pickImage(file: File | undefined, kind: 'cover' | 'image') {
    if (!file) return;
    setBusy(kind);
    setMsg(null);
    try {
      const url = await uploadImage(file, 'articles');
      if (kind === 'cover') setCover(url);
      else {
        const el = bodyRef.current;
        const at = el ? el.selectionStart : body.length;
        const md = `\n\n![Describe the image](${url})\n\n`;
        setBody(body.slice(0, at) + md + body.slice(at));
      }
    } catch (e: any) {
      setMsg({ ok: false, text: e?.message || 'Upload failed.' });
    }
    setBusy('');
  }

  async function save(nextStatus?: 'draft' | 'published') {
    setMsg(null);
    const st = nextStatus || status;
    if (!title.trim()) return setMsg({ ok: false, text: 'Add a title.' });
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return setMsg({ ok: false, text: 'The web address can only use lower-case letters, numbers and hyphens.' });
    if (st === 'published' && (!description.trim() || !body.trim())) return setMsg({ ok: false, text: 'Add a description and the article text before publishing.' });
    setBusy('save');
    const row = {
      slug, title: title.trim(), description: description.trim(), category: category.trim() || 'Buying', topic: topic.trim(), sort_order: Number.isFinite(sortOrder) ? sortOrder : 100, scope: scope.trim(), intro: intro.trim(),
      summary: summary.split('\n').map((s) => s.trim()).filter(Boolean),
      body,
      faqs: faqs.filter((f) => f.q.trim() && f.a.trim()),
      sources: sources.filter((s) => s.title.trim() && /^https?:\/\//i.test(s.url.trim())).map((s) => ({ title: s.title.trim(), url: s.url.trim() })),
      related, cover_url: cover || null, status: st, checked_on: checked || today(),
      author: article?.author || authorName || null,
    };
    const q = article ? supabase.from('articles').update(row).eq('id', article.id).select('id').single() : supabase.from('articles').insert(row).select('id').single();
    const { data, error } = await q;
    setBusy('');
    if (error) {
      return setMsg({ ok: false, text: error.code === '23505' ? 'Another article already uses that web address. Change it and save again.' : error.message });
    }
    setStatus(st);
    bumpPublicData();
    setMsg({ ok: true, text: st === 'published' ? 'Saved and live.' : 'Saved as a draft.' });
    if (!article && data) router.replace(`/admin/articles/${data.id}`);
    else router.refresh();
  }

  async function remove() {
    if (!article) return;
    if (!window.confirm('Delete this article for good? This cannot be undone.')) return;
    setBusy('delete');
    const { error } = await supabase.from('articles').delete().eq('id', article.id);
    if (error) { setBusy(''); return setMsg({ ok: false, text: error.message }); }
    bumpPublicData();
    router.replace('/admin/articles');
  }

  const sectionBox = 'rounded-[3px] border border-slate-200 bg-white p-5';

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <div className={sectionBox}>
          <label className={label}>Title
            <input value={title} onChange={(e) => onTitle(e.target.value)} className={input} placeholder="e.g. How stamp duty works in England" />
          </label>
          <label className={`${label} mt-4`}>Web address
            <div className="mt-1 flex items-center rounded-[3px] border border-slate-300 bg-white focus-within:border-teal-600">
              <span className="pl-3 text-sm text-slate-500">/guides/</span>
              <input value={slug} onChange={(e) => { setSlugTouched(true); setSlug(slugify(e.target.value)); }} className="w-full rounded-r-lg px-1 py-2 text-sm outline-none" />
            </div>
          </label>
          <label className={`${label} mt-4`}>Search description <span className="font-normal text-slate-500">({description.length}/160)</span>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className={input} placeholder="One or two sentences shown in Google results." />
          </label>
          <label className={`${label} mt-4`}>Opening paragraph
            <textarea value={intro} onChange={(e) => setIntro(e.target.value)} rows={3} className={input} />
          </label>
          <label className={`${label} mt-4`}>In short <span className="font-normal text-slate-500">(one bullet per line)</span>
            <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={4} className={input} />
          </label>
        </div>

        <div className={sectionBox}>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex gap-1 rounded-[3px] bg-slate-100 p-1 text-sm font-medium">
              {(['write', 'preview'] as const).map((t) => (
                <button key={t} type="button" onClick={() => setTab(t)} className={`rounded-[3px] px-3 py-1 ${tab === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>{t === 'write' ? 'Write' : 'Preview'}</button>
              ))}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline">
              {busy === 'image' ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}Add image
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={(e) => { pickImage(e.target.files?.[0], 'image'); e.target.value = ''; }} />
            </label>
          </div>
          {tab === 'write' ? (
            <>
              <textarea ref={bodyRef} value={body} onChange={(e) => setBody(e.target.value)} rows={26} className="w-full rounded-[3px] border border-slate-300 px-3 py-2 font-mono text-sm leading-relaxed outline-none focus:border-teal-600" placeholder={'## A heading\n\nA paragraph with a [link](/stamp-duty-calculator) and **bold** text.\n\n- A bullet\n- Another bullet\n\n| Band | Rate |\n|---|---|\n| Up to £125,000 | 0% |\n\n> **A tip box** Text inside the box.'} />
              <p className="mt-2 text-xs text-slate-500">Use <code>##</code> for section headings (they become the contents list), <code>###</code> for sub-headings, <code>-</code> for bullets, <code>1.</code> for steps, <code>| tables |</code>, and <code>&gt;</code> for a highlighted box. Raw HTML is ignored.</p>
            </>
          ) : (
            <div className="min-h-[300px] rounded-[3px] border border-slate-200 p-4">
              {intro && <p className="text-lg leading-relaxed text-slate-700"><Inline text={intro} /></p>}
              <Markdown source={body || '*Nothing to preview yet.*'} />
            </div>
          )}
        </div>

        <div className={sectionBox}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Common questions</h2>
            <button type="button" onClick={() => setFaqs([...faqs, { q: '', a: '' }])} className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline"><Plus className="h-4 w-4" />Add</button>
          </div>
          {faqs.length === 0 && <p className="mt-2 text-sm text-slate-500">Optional. Shown at the bottom of the article and added to its search data.</p>}
          <div className="mt-3 space-y-4">
            {faqs.map((f, i) => (
              <div key={i} className="rounded-[3px] border border-slate-200 p-3">
                <input value={f.q} onChange={(e) => setFaqs(faqs.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} className={input} placeholder="Question" />
                <textarea value={f.a} onChange={(e) => setFaqs(faqs.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} rows={3} className={input} placeholder="Answer" />
                <button type="button" onClick={() => setFaqs(faqs.filter((_, j) => j !== i))} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"><Trash2 className="h-3.5 w-3.5" />Remove</button>
              </div>
            ))}
          </div>
        </div>

        <div className={sectionBox}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Sources</h2>
            <button type="button" onClick={() => setSources([...sources, { title: '', url: '' }])} className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline"><Plus className="h-4 w-4" />Add</button>
          </div>
          {sources.length === 0 && <p className="mt-2 text-sm text-slate-500">Where the figures came from. Links must start with https://.</p>}
          <div className="mt-3 space-y-3">
            {sources.map((s, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <input value={s.title} onChange={(e) => setSources(sources.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} className={input + ' mt-0'} placeholder="Name, e.g. GOV.UK: Stamp Duty Land Tax" />
                <input value={s.url} onChange={(e) => setSources(sources.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} className={input + ' mt-0'} placeholder="https://…" />
                <button type="button" onClick={() => setSources(sources.filter((_, j) => j !== i))} aria-label="Remove source" className="rounded-[3px] p-2 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
        <div className={sectionBox}>
          <p className="text-sm font-medium text-slate-700">Status: <span className={status === 'published' ? 'font-semibold text-emerald-700' : 'font-semibold text-slate-600'}>{status === 'published' ? 'Published' : 'Draft'}</span></p>
          <div className="mt-3 flex flex-col gap-2">
            <button type="button" disabled={!!busy} onClick={() => save('published')} className="inline-flex items-center justify-center gap-2 rounded-[3px] bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60">
              {busy === 'save' && <Loader2 className="h-4 w-4 animate-spin" />}{status === 'published' ? 'Save changes' : 'Publish'}
            </button>
            {status === 'published' ? (
              <button type="button" disabled={!!busy} onClick={() => save('draft')} className="rounded-[3px] border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">Unpublish (back to draft)</button>
            ) : (
              <button type="button" disabled={!!busy} onClick={() => save('draft')} className="rounded-[3px] border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">Save draft</button>
            )}
            {article && status === 'published' && <Link href={`/guides/${article.slug}`} target="_blank" className="text-center text-sm font-medium text-teal-700 hover:underline">View live article</Link>}
          </div>
          {msg && <p role="status" className={`mt-3 text-sm ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.text}</p>}
        </div>

        <div className={sectionBox}>
          <label className={label}>Category
            <input list="cats" value={category} onChange={(e) => setCategory(e.target.value)} className={input} />
            <datalist id="cats">{DEFAULT_CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
          </label>
          <label className={`${label} mt-4`}>Topic (the group on the guides page)
            <input value={topic} onChange={(e) => setTopic(e.target.value)} className={input} placeholder="The buying process" />
          </label>
          <label className={`${label} mt-4`}>Order within the topic (lower comes first)
            <input type="number" value={sortOrder} onChange={(e) => setSortOrder(parseInt(e.target.value, 10))} className={input} />
          </label>
          <label className={`${label} mt-4`}>Applies to
            <input value={scope} onChange={(e) => setScope(e.target.value)} className={input} placeholder="England" />
          </label>
          <label className={`${label} mt-4`}>Figures last checked
            <input type="date" value={checked} onChange={(e) => setChecked(e.target.value)} className={input} />
          </label>
        </div>

        <div className={sectionBox}>
          <p className={label}>Cover image</p>
          <p className="mt-1 text-xs text-slate-500">Shown on the guides page card, on the home page and at the top of the article. A wide image, about 1200 by 630, works best. JPG, PNG or WebP, up to 8 MB.</p>
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="mt-2 h-32 w-full rounded-[3px] object-cover" />
          )}
          <div className="mt-2 flex items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[3px] border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
              {busy === 'cover' ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}{cover ? 'Replace' : 'Upload'}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={(e) => { pickImage(e.target.files?.[0], 'cover'); e.target.value = ''; }} />
            </label>
            {cover && <button type="button" onClick={() => setCover('')} className="text-sm font-medium text-red-600 hover:underline">Remove</button>}
          </div>
        </div>

        <div className={sectionBox}>
          <p className={label}>Related articles</p>
          {others.length === 0 ? <p className="mt-2 text-sm text-slate-500">Other articles will be listed here.</p> : (
            <div className="mt-2 max-h-56 space-y-1.5 overflow-y-auto">
              {others.map((o) => (
                <label key={o.slug} className="flex items-start gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={related.includes(o.slug)} onChange={(e) => setRelated(e.target.checked ? [...related, o.slug] : related.filter((s) => s !== o.slug))} className="mt-0.5" />
                  <span>{o.title}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {article && (
          <button type="button" disabled={!!busy} onClick={remove} className="w-full rounded-[3px] border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">Delete article</button>
        )}
      </aside>
    </div>
  );
}
