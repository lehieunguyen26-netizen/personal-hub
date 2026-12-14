import React from 'react';
import { safeUrl } from '@/lib/utils';

/** Bộ hiển thị Markdown rút gọn, KHÔNG dùng dangerouslySetInnerHTML nên an toàn trước chèn mã độc. */

function inline(text: string, keyBase: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    const key = `${keyBase}-${i++}`;
    if (tok.startsWith('`')) out.push(<code key={key} className="rounded bg-parchment px-1 py-0.5 font-mono text-[0.85em]">{tok.slice(1, -1)}</code>);
    else if (tok.startsWith('**')) out.push(<strong key={key}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith('*')) out.push(<em key={key}>{tok.slice(1, -1)}</em>);
    else {
      const lm = /\[([^\]]+)\]\(([^)\s]+)\)/.exec(tok)!;
      const href = safeUrl(lm[2]);
      out.push(href ? <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-mountain-dark underline">{lm[1]}</a> : lm[1]);
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ source }: { source: string }) {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let k = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (/^```/.test(line)) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      blocks.push(<pre key={k++} className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-gold/40 bg-ivory p-3 font-mono text-xs">{buf.join('\n')}</pre>);
      continue;
    }
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) {
      const lvl = h[1].length;
      const cls = lvl === 1 ? 'text-xl' : lvl === 2 ? 'text-lg' : 'text-base';
      blocks.push(<p key={k++} className={`font-serif font-bold ${cls}`}>{inline(h[2], `h${k}`)}</p>);
      i++;
      continue;
    }
    if (/^---+\s*$/.test(line)) { blocks.push(<hr key={k++} className="border-gold/40" />); i++; continue; }
    if (/^>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      blocks.push(<blockquote key={k++} className="border-l-4 border-gold/60 pl-3 italic text-wood/80">{inline(buf.join(' '), `q${k}`)}</blockquote>);
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*]\s+/, ''));
      blocks.push(<ul key={k++} className="list-disc space-y-0.5 pl-5">{items.map((t, j) => <li key={j}>{inline(t, `u${k}-${j}`)}</li>)}</ul>);
      continue;
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+[.)]\s+/, ''));
      blocks.push(<ol key={k++} className="list-decimal space-y-0.5 pl-5">{items.map((t, j) => <li key={j}>{inline(t, `o${k}-${j}`)}</li>)}</ol>);
      continue;
    }
    if (line.trim() === '') { i++; continue; }

    const buf: string[] = [];
    while (i < lines.length && lines[i].trim() !== '' && !/^(```|#{1,3}\s|>\s?|\s*[-*]\s+|\s*\d+[.)]\s+|---+\s*$)/.test(lines[i])) buf.push(lines[i++]);
    blocks.push(
      <p key={k++} className="whitespace-pre-wrap">
        {buf.map((t, j) => <React.Fragment key={j}>{j > 0 && '\n'}{inline(t, `p${k}-${j}`)}</React.Fragment>)}
      </p>
    );
  }

  return <div className="space-y-2 text-sm leading-relaxed text-wood/90 break-words">{blocks}</div>;
}
