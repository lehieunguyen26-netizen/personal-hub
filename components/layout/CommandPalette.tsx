'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, CalendarCheck, CornerDownLeft, Lightbulb, Search, StickyNote, Utensils } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useDebounce } from '@/hooks/useDebounce';
import { NAV_ITEMS } from '@/lib/nav';

interface Hit { key: string; label: string; sub: string; href: string; icon: React.ReactNode }

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const dq = useDebounce(q.trim(), 250);
  const [hits, setHits] = useState<Hit[]>([]);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setHits([]);
      setActive(0);
      setTimeout(() => input.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !supabase || dq.length < 2) {
      setHits([]);
      return;
    }
    let stale = false;
    const like = `%${dq.replace(/[%,]/g, ' ')}%`;
    (async () => {
      const sb = supabase!;
      const [foods, ideas, notes, tasks] = await Promise.all([
        sb.from('food_places').select('id,name,address').or(`name.ilike.${like},address.ilike.${like},cuisine.ilike.${like}`).limit(5),
        sb.from('ideas').select('id,title,category').or(`title.ilike.${like},content.ilike.${like}`).limit(5),
        sb.from('notes').select('id,title,topic_id').or(`title.ilike.${like},content.ilike.${like}`).limit(6),
        sb.from('tasks').select('id,title,description').or(`title.ilike.${like},description.ilike.${like}`).limit(5),
      ]);
      if (stale) return;
      const out: Hit[] = [];
      const enc = encodeURIComponent(dq);
      (foods.data || []).forEach((r) => out.push({ key: `f${r.id}`, label: r.name, sub: `Quán ăn · ${r.address || ''}`, href: `/food?q=${enc}`, icon: <Utensils className="h-4 w-4" /> }));
      (ideas.data || []).forEach((r) => out.push({ key: `i${r.id}`, label: r.title, sub: `Ý tưởng${r.category ? ' · ' + r.category : ''}`, href: `/ideas?q=${enc}`, icon: <Lightbulb className="h-4 w-4" /> }));
      (notes.data || []).forEach((r) => out.push({ key: `n${r.id}`, label: r.title, sub: 'Ghi chú kiến thức', href: `/knowledge?q=${enc}`, icon: <StickyNote className="h-4 w-4" /> }));
      (tasks.data || []).forEach((r) => out.push({ key: `t${r.id}`, label: r.title, sub: 'Công việc', href: `/calendar?q=${enc}`, icon: <CalendarCheck className="h-4 w-4" /> }));
      setHits(out);
      setActive(0);
    })();
    return () => { stale = true; };
  }, [dq, open]);

  const navHits = useMemo<Hit[]>(() => {
    const t = q.trim().toLowerCase();
    return NAV_ITEMS.filter((n) => !t || n.label.toLowerCase().includes(t) || n.sub.toLowerCase().includes(t)).map((n) => ({
      key: `nav${n.href}`, label: n.label, sub: 'Chuyển đến module', href: n.href, icon: <n.icon className="h-4 w-4" />,
    }));
  }, [q]);

  const all = [...hits, ...navHits];

  const go = (h: Hit) => {
    onClose();
    router.push(h.href);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, all.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
      else if (e.key === 'Enter' && all[active]) go(all[active]);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, all, active]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[75] flex items-start justify-center p-4 pt-[10vh]" role="dialog" aria-modal="true" aria-label="Tìm kiếm toàn cục">
      <div className="absolute inset-0 bg-wood-dark/35 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-gold/60 bg-ivory shadow-2xl page-enter">
        <div className="flex items-center gap-2 border-b border-gold/35 px-4">
          <Search className="h-4 w-4 text-mountain" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm quán ăn, ý tưởng, ghi chú, công việc… hoặc gõ tên module"
            className="w-full bg-transparent py-3.5 text-sm text-wood outline-none placeholder:text-wood/45"
          />
          <kbd className="hidden rounded border border-gold/50 px-1.5 py-0.5 text-[10px] text-wood/60 sm:block">Esc</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2">
          {all.length === 0 && <li className="px-3 py-6 text-center text-sm text-wood/60">Không tìm thấy kết quả.</li>}
          {all.map((h, i) => (
            <li key={h.key}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => go(h)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left ${i === active ? 'bg-parchment' : ''}`}
              >
                <span className="text-mountain">{h.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-wood">{h.label}</span>
                  <span className="block truncate text-xs text-wood/60">{h.sub}</span>
                </span>
                {i === active && <CornerDownLeft className="h-3.5 w-3.5 text-wood/50" />}
              </button>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-1.5 border-t border-gold/30 px-4 py-2 text-[11px] text-wood/55">
          <BookOpen className="h-3 w-3" /> Mẹo: nhấn Ctrl + K (hoặc ⌘ + K) ở bất kỳ đâu để mở nhanh.
        </div>
      </div>
    </div>
  );
}
