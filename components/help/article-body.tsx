import { Fragment } from 'react';

const LINK = /((?:https?:\/\/)?(?:[a-z]+\.)?homeverb\.co\.uk(?:\/[^\s)]*)?)/gi;

function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split(LINK).map((part, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
        const trail = (part.match(/[.,;:]+$/) || [''])[0];
        const clean = part.slice(0, part.length - trail.length);
        const href = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
        return <Fragment key={i}><a href={href} className="break-words text-teal-800 underline underline-offset-2 hover:text-teal-950">{clean}</a>{trail}</Fragment>;
      })}
    </>
  );
}

/** Renders the small markup used in lib/help/articles-*.ts: ## headings, "- " bullets, "1. " steps, paragraphs. */
export function ArticleBody({ body }: { body: string }) {
  const blocks = body.trim().split(/\n\s*\n/);
  return (
    <div className="space-y-4 text-[16px] leading-relaxed text-slate-800">
      {blocks.map((b, i) => {
        const lines = b.split('\n').map((l) => l.trimEnd());
        if (lines[0].startsWith('## ')) {
          const rest = lines.slice(1).join('\n');
          return (
            <div key={i}>
              <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">{lines[0].slice(3)}</h2>
              {rest && <div className="mt-2"><ArticleBody body={rest} /></div>}
            </div>
          );
        }
        if (lines.every((l) => l.startsWith('- '))) {
          return <ul key={i} className="list-disc space-y-1.5 pl-5">{lines.map((l, j) => <li key={j}><Inline text={l.slice(2)} /></li>)}</ul>;
        }
        if (lines.every((l) => /^\d+\. /.test(l))) {
          return <ol key={i} className="list-decimal space-y-1.5 pl-5">{lines.map((l, j) => <li key={j}><Inline text={l.replace(/^\d+\. /, '')} /></li>)}</ol>;
        }
        return <p key={i}><Inline text={lines.join(' ')} /></p>;
      })}
    </div>
  );
}
