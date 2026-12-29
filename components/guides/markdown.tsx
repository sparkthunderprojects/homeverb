import Link from 'next/link';
import type { ReactNode } from 'react';
import { slugify } from '@/lib/guides/types';

/**
 * A small, safe markdown renderer (no raw HTML is ever injected).
 * Supports: ## and ### headings, paragraphs, - and 1. lists, | tables |, > callouts,
 * ![alt](url) images, ---, **bold**, *italic*, [text](link).
 * A callout is a block of lines starting ">"; its first **bold** phrase becomes its title.
 */

function safeHref(href: string): string | null {
  const h = href.trim();
  if (h.startsWith('/') && !h.startsWith('//')) return h;
  if (/^https?:\/\//i.test(h) || /^mailto:/i.test(h)) return h;
  return null;
}

const INLINE = /(!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g;

export function Inline({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const m of Array.from(text.matchAll(INLINE))) {
    const idx = m.index ?? 0;
    if (idx > last) out.push(text.slice(last, idx));
    const tok = m[0];
    if (tok.startsWith('![')) {
      const mm = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(tok)!;
      const src = safeHref(mm[2]);
      // eslint-disable-next-line @next/next/no-img-element
      if (src) out.push(<img key={i++} src={src} alt={mm[1]} loading="lazy" className="my-2 inline-block max-w-full rounded-[3px]" />);
    } else if (tok.startsWith('[')) {
      const mm = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(tok)!;
      const href = safeHref(mm[2]);
      if (!href) out.push(mm[1]);
      else if (href.startsWith('/')) out.push(<Link key={i++} href={href} className="font-medium text-teal-700 underline underline-offset-2 hover:text-teal-900">{mm[1]}</Link>);
      else out.push(<a key={i++} href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-teal-700 underline underline-offset-2 hover:text-teal-900">{mm[1]}</a>);
    } else if (tok.startsWith('**')) {
      out.push(<strong key={i++} className="font-semibold text-slate-900">{tok.slice(2, -2)}</strong>);
    } else {
      out.push(<em key={i++}>{tok.slice(1, -1)}</em>);
    }
    last = idx + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

export type Heading = { id: string; text: string };

export function headingsOf(md: string): Heading[] {
  const seen = new Map<string, number>();
  const list: Heading[] = [];
  for (const line of md.split('\n')) {
    const m = /^##\s+(.+)$/.exec(line);
    if (!m) continue;
    const text = m[1].replace(/\*\*/g, '').trim();
    let id = slugify(text) || 'section';
    const n = seen.get(id) || 0;
    seen.set(id, n + 1);
    if (n) id = `${id}-${n + 1}`;
    list.push({ id, text });
  }
  return list;
}

const isTableRow = (l: string) => l.trim().startsWith('|') && l.trim().endsWith('|');
const cells = (l: string) => l.trim().slice(1, -1).split('|').map((c) => c.trim());

export function Markdown({ source }: { source: string }) {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const heads = headingsOf(source);
  let h = 0;
  const nodes: ReactNode[] = [];
  let i = 0;
  let k = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    if (/^##\s+/.test(line)) {
      const id = heads[h++]?.id;
      nodes.push(<h2 key={k++} id={id} className="mt-12 scroll-mt-24 text-[28px] font-extrabold tracking-tight text-slate-900">{line.replace(/^##\s+/, '').replace(/\*\*/g, '')}</h2>);
      i++; continue;
    }
    if (/^###\s+/.test(line)) {
      nodes.push(<h3 key={k++} className="mt-6 text-lg font-semibold text-slate-900">{line.replace(/^###\s+/, '').replace(/\*\*/g, '')}</h3>);
      i++; continue;
    }
    if (/^---+\s*$/.test(line)) { nodes.push(<hr key={k++} className="my-8 border-slate-200" />); i++; continue; }

    if (line.startsWith('>')) {
      const block: string[] = [];
      while (i < lines.length && lines[i].startsWith('>')) { block.push(lines[i].replace(/^>\s?/, '')); i++; }
      const text = block.join(' ').trim();
      const t = /^\*\*([^*]+)\*\*\s*(.*)$/.exec(text);
      nodes.push(
        <aside key={k++} className="my-6 rounded-[3px] border border-teal-200 bg-teal-50 p-5 text-base leading-relaxed text-slate-700">
          {t ? <><p className="font-semibold text-teal-900">{t[1]}</p>{t[2] && <p className="mt-1"><Inline text={t[2]} /></p>}</> : <p><Inline text={text} /></p>}
        </aside>,
      );
      continue;
    }

    if (isTableRow(line) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const head = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && isTableRow(lines[i])) { rows.push(cells(lines[i])); i++; }
      nodes.push(
        <div key={k++} className="my-6 overflow-x-auto rounded-[3px] border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#124E50] text-white">
              <tr>{head.map((c, j) => <th key={j} className="px-4 py-3 font-semibold"><Inline text={c} /></th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r, ri) => <tr key={ri}>{r.map((c, j) => <td key={j} className="px-4 py-3 align-top text-slate-800"><Inline text={c} /></td>)}</tr>)}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*]\s+/, '')); i++; }
      nodes.push(<ul key={k++} className="my-4 list-disc space-y-1.5 pl-6 text-slate-700 marker:text-teal-600">{items.map((t, j) => <li key={j}><Inline text={t} /></li>)}</ul>);
      continue;
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '')); i++; }
      nodes.push(<ol key={k++} className="my-4 list-decimal space-y-1.5 pl-6 text-slate-700 marker:font-semibold marker:text-teal-700">{items.map((t, j) => <li key={j}><Inline text={t} /></li>)}</ol>);
      continue;
    }

    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{2,3}\s|>|---+\s*$|\s*[-*]\s+|\s*\d+[.)]\s+)/.test(lines[i]) && !isTableRow(lines[i])) { para.push(lines[i].trim()); i++; }
    if (!para.length) { i++; continue; }
    nodes.push(<p key={k++} className="my-4 text-[17.5px] leading-[1.7] text-slate-800"><Inline text={para.join(' ')} /></p>);
  }
  return <>{nodes}</>;
}
