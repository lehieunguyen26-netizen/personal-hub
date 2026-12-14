'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Bold, BookOpen, Check, ChevronDown, ChevronUp, Code, Copy, Heading2, Italic, Link2, List, Pencil, Pin, PinOff, Plus, Trash2 } from 'lucide-react';
import { useTable } from '@/hooks/useTable';
import { useAction } from '@/hooks/useAction';
import { useInitialQuery } from '@/hooks/useInitialQuery';
import { useUi } from '@/components/providers/UiProvider';
import { Modal } from '@/components/ui/Modal';
import { Markdown } from '@/components/ui/Markdown';
import { Badge, Card, Chip, EmptyState, ErrorBanner, Field, LoadingBlock, PageHeader, SearchBox, Spinner } from '@/components/ui';
import { formatDateTimeVi, parseTags } from '@/lib/utils';
import type { Note, NoteTopic } from '@/lib/types';

const COLORS: { key: string; hex: string; label: string }[] = [
  { key: 'mountain', hex: '#829A91', label: 'Xanh núi' },
  { key: 'gold', hex: '#C6A66B', label: 'Vàng kim' },
  { key: 'wood', hex: '#78634B', label: 'Nâu gỗ' },
  { key: 'jade', hex: '#B8CCC2', label: 'Ngọc nhạt' },
  { key: 'cinnabar', hex: '#B5523B', label: 'Son' },
];
const colorHex = (k: string | null) => COLORS.find((c) => c.key === k)?.hex || COLORS[0].hex;

const EMPTY_TOPIC = { title: '', description: '', color: 'mountain' };
const EMPTY_NOTE = { title: '', content: '', tags: '', is_pinned: false, topic_id: '' };

export default function KnowledgePage() {
  const topics = useTable<NoteTopic>('note_topics', { order: { column: 'sort_order', ascending: true } });
  const notes = useTable<Note>('notes', { order: { column: 'updated_at' } });
  const { confirm, toast } = useUi();
  const { busy, run } = useAction();
  const initialQ = useInitialQuery();

  const [topicId, setTopicId] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [tag, setTag] = useState<string | null>(null);
  const [topicModal, setTopicModal] = useState<NoteTopic | 'new' | null>(null);
  const [topicForm, setTopicForm] = useState(EMPTY_TOPIC);
  const [noteModal, setNoteModal] = useState<Note | 'new' | null>(null);
  const [noteForm, setNoteForm] = useState(EMPTY_NOTE);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { if (initialQ) setQ(initialQ); }, [initialQ]);

  const topic = topics.rows.find((t) => t.id === topicId) || null;
  const sortedTopics = useMemo(() => [...topics.rows].sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at)), [topics.rows]);

  const noteCount = useMemo(() => {
    const m: Record<string, number> = {};
    notes.rows.forEach((n) => { m[n.topic_id] = (m[n.topic_id] || 0) + 1; });
    return m;
  }, [notes.rows]);

  const matches = (n: Note, t: string) => [n.title, n.content, n.tags.join(' ')].some((x) => x?.toLowerCase().includes(t));
  const term = q.trim().toLowerCase();

  const topicNotes = useMemo(() => {
    if (!topicId) return [];
    return notes.rows
      .filter((n) => n.topic_id === topicId && (!term || matches(n, term)) && (!tag || n.tags.includes(tag)))
      .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned) || b.updated_at.localeCompare(a.updated_at));
  }, [notes.rows, topicId, term, tag]);

  const topicTags = useMemo(() => {
    const s = new Set<string>();
    notes.rows.filter((n) => n.topic_id === topicId).forEach((n) => n.tags.forEach((t) => s.add(t)));
    return Array.from(s).sort();
  }, [notes.rows, topicId]);

  const globalHits = useMemo(() => (!topicId && term ? notes.rows.filter((n) => matches(n, term)) : []), [notes.rows, topicId, term]);

  /* ---- Chủ đề ---- */
  const openTopic = (t: NoteTopic | 'new') => {
    setTopicForm(t === 'new' ? EMPTY_TOPIC : { title: t.title, description: t.description || '', color: t.color || 'mountain' });
    setTopicModal(t);
  };

  const saveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicForm.title.trim()) return;
    const payload = { title: topicForm.title.trim(), description: topicForm.description.trim() || null, color: topicForm.color };
    const ok = await run(async () => {
      if (topicModal === 'new') await topics.add({ ...payload, sort_order: topics.rows.length } as Partial<NoteTopic>);
      else if (topicModal) await topics.update(topicModal.id, payload as Partial<NoteTopic>);
      return true;
    }, topicModal === 'new' ? 'Đã tạo chủ đề.' : 'Đã cập nhật chủ đề.');
    if (ok) setTopicModal(null);
  };

  const delTopic = async (t: NoteTopic) => {
    const n = noteCount[t.id] || 0;
    const okc = await confirm({
      title: 'Xóa chủ đề?',
      message: n ? `Chủ đề “${t.title}” và toàn bộ ${n} ghi chú bên trong sẽ bị xóa vĩnh viễn.` : `Chủ đề “${t.title}” sẽ bị xóa.`,
      danger: true, confirmText: 'Xóa chủ đề',
    });
    if (!okc) return;
    await run(async () => {
      await topics.remove(t.id);
      notes.setRows((r) => r.filter((x) => x.topic_id !== t.id)); // ghi chú đã bị xóa theo (ON DELETE CASCADE)
    }, 'Đã xóa chủ đề.');
    if (topicId === t.id) setTopicId(null);
  };

  /* ---- Ghi chú ---- */
  const openNote = (n: Note | 'new') => {
    setNoteForm(n === 'new' ? { ...EMPTY_NOTE, topic_id: topicId || '' } : { title: n.title, content: n.content || '', tags: n.tags.join(', '), is_pinned: n.is_pinned, topic_id: n.topic_id });
    setNoteModal(n);
  };

  const saveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteForm.title.trim() || !noteForm.topic_id) return;
    const payload = { title: noteForm.title.trim(), content: noteForm.content, tags: parseTags(noteForm.tags), is_pinned: noteForm.is_pinned, topic_id: noteForm.topic_id };
    const ok = await run(async () => {
      if (noteModal === 'new') await notes.add(payload as Partial<Note>);
      else if (noteModal) await notes.update(noteModal.id, { ...payload, updated_at: new Date().toISOString() } as Partial<Note>);
      return true;
    }, noteModal === 'new' ? 'Đã lưu ghi chú.' : 'Đã cập nhật ghi chú.');
    if (ok) setNoteModal(null);
  };

  const delNote = async (n: Note) => {
    if (await confirm({ title: 'Xóa ghi chú?', message: `“${n.title}” sẽ bị xóa vĩnh viễn.`, danger: true, confirmText: 'Xóa' })) run(() => notes.remove(n.id), 'Đã xóa ghi chú.');
  };

  const togglePin = (n: Note) => run(() => notes.update(n.id, { is_pinned: !n.is_pinned } as Partial<Note>));

  const copy = async (n: Note) => {
    try {
      await navigator.clipboard.writeText(n.content || '');
      setCopied(n.id);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      toast('Trình duyệt không cho phép sao chép tự động.', 'error');
    }
  };

  /* ---- Thanh định dạng ---- */
  const wrap = (before: string, after = before, placeholder = 'văn bản') => {
    const el = area.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e2, value } = el;
    const sel = value.slice(s, e2) || placeholder;
    const next = value.slice(0, s) + before + sel + after + value.slice(e2);
    setNoteForm((f) => ({ ...f, content: next }));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + before.length, s + before.length + sel.length); });
  };
  const linePrefix = (prefix: string) => {
    const el = area.current;
    if (!el) return;
    const s = el.selectionStart;
    const start = el.value.lastIndexOf('\n', s - 1) + 1;
    setNoteForm((f) => ({ ...f, content: f.content.slice(0, start) + prefix + f.content.slice(start) }));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + prefix.length, s + prefix.length); });
  };

  const loading = topics.loading || notes.loading;
  const err = topics.error || notes.error;

  /* ================= TẦNG 2: GHI CHÚ TRONG CHỦ ĐỀ ================= */
  if (topic) {
    return (
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          <button className="icon-btn mt-1 !h-10 !w-10 border border-gold/50 bg-ivory/80" onClick={() => { setTopicId(null); setTag(null); setQ(''); }} aria-label="Quay lại danh sách chủ đề"><ArrowLeft className="h-4 w-4" /></button>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-mountain-dark">Chủ đề</p>
            <h2 className="heading-serif text-2xl sm:text-3xl" style={{ textDecoration: 'underline', textDecorationColor: colorHex(topic.color), textUnderlineOffset: 6, textDecorationThickness: 3 }}>{topic.title}</h2>
            {topic.description && <p className="mt-1 text-sm text-wood/70">{topic.description}</p>}
          </div>
          <button className="btn-primary shrink-0" onClick={() => openNote('new')}><Plus className="h-4 w-4" /> Ghi chú mới</button>
        </div>

        {err && <ErrorBanner message={err} onRetry={() => { topics.reload(); notes.reload(); }} />}

        <Card className="space-y-2 p-4">
          <SearchBox value={q} onChange={setQ} placeholder="Tìm trong chủ đề này…" />
          {topicTags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <Chip active={!tag} onClick={() => setTag(null)}>Tất cả thẻ</Chip>
              {topicTags.map((t) => <Chip key={t} active={tag === t} onClick={() => setTag(tag === t ? null : t)}>#{t}</Chip>)}
            </div>
          )}
        </Card>

        {loading ? <LoadingBlock /> : topicNotes.length === 0 ? (
          <EmptyState icon={<BookOpen className="h-8 w-8" />} title={noteCount[topic.id] ? 'Không có ghi chú phù hợp' : 'Chủ đề chưa có ghi chú'} hint="Bấm “Ghi chú mới” để viết kiến thức đầu tiên. Hỗ trợ Markdown cơ bản." />
        ) : (
          <div className="space-y-3">
            {topicNotes.map((n) => {
              const expanded = open[n.id] ?? false;
              const long = (n.content || '').length > 280 || (n.content || '').split('\n').length > 6;
              return (
                <Card key={n.id} className="space-y-2 p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="heading-serif flex items-center gap-1.5 text-lg">{n.is_pinned && <Pin className="h-4 w-4 shrink-0 fill-gold text-gold-dark" />}{n.title}</h3>
                      <p className="text-[11px] text-wood/55">Cập nhật {formatDateTimeVi(n.updated_at)}</p>
                    </div>
                    <div className="flex shrink-0">
                      <button className="icon-btn" onClick={() => copy(n)} aria-label="Sao chép nội dung" title="Sao chép">{copied === n.id ? <Check className="h-4 w-4 text-mountain-dark" /> : <Copy className="h-4 w-4" />}</button>
                      <button className="icon-btn" onClick={() => togglePin(n)} aria-label={n.is_pinned ? 'Bỏ ghim' : 'Ghim quan trọng'} title={n.is_pinned ? 'Bỏ ghim' : 'Đánh dấu quan trọng'}>{n.is_pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}</button>
                      <button className="icon-btn" onClick={() => openNote(n)} aria-label="Sửa"><Pencil className="h-4 w-4" /></button>
                      <button className="icon-btn" onClick={() => delNote(n)} aria-label="Xóa"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                  {n.tags.length > 0 && <div className="flex flex-wrap gap-1.5">{n.tags.map((t) => <button key={t} onClick={() => setTag(t)}><Badge tone="jade">#{t}</Badge></button>)}</div>}
                  <div className={!expanded && long ? 'max-h-36 overflow-hidden [mask-image:linear-gradient(#000_60%,transparent)]' : ''}><Markdown source={n.content || '_(Chưa có nội dung)_'} /></div>
                  {long && (
                    <button className="inline-flex items-center gap-1 text-xs font-semibold text-mountain-dark hover:underline" onClick={() => setOpen({ ...open, [n.id]: !expanded })}>
                      {expanded ? <>Thu gọn <ChevronUp className="h-3 w-3" /></> : <>Xem đầy đủ <ChevronDown className="h-3 w-3" /></>}
                    </button>
                  )}
                </Card>
              );
            })}
          </div>
        )}

        {renderNoteModal()}
      </div>
    );
  }

  /* ================= TẦNG 1: DANH SÁCH CHỦ ĐỀ ================= */
  function renderNoteModal() {
    return (
      <Modal open={!!noteModal} onClose={() => setNoteModal(null)} title={noteModal === 'new' ? 'Ghi chú mới' : 'Sửa ghi chú'} size="xl">
        <form onSubmit={saveNote} className="grid gap-3 md:grid-cols-2">
          <Field label="Tiêu đề *" className="md:col-span-2"><input className="field" required autoFocus value={noteForm.title} onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })} /></Field>
          <Field label="Chủ đề">
            <select className="field" required value={noteForm.topic_id} onChange={(e) => setNoteForm({ ...noteForm, topic_id: e.target.value })}>
              <option value="" disabled>Chọn chủ đề…</option>
              {sortedTopics.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
          </Field>
          <Field label="Thẻ (cách nhau bằng dấu phẩy)"><input className="field" placeholder="prompt, mẹo, tham khảo" value={noteForm.tags} onChange={(e) => setNoteForm({ ...noteForm, tags: e.target.value })} /></Field>
          <div className="md:col-span-2">
            <label className="label">Nội dung</label>
            <div className="mb-1.5 flex flex-wrap gap-1 rounded-xl border border-gold/50 bg-parchment/50 p-1">
              <button type="button" className="icon-btn" title="In đậm" onClick={() => wrap('**')}><Bold className="h-4 w-4" /></button>
              <button type="button" className="icon-btn" title="In nghiêng" onClick={() => wrap('*')}><Italic className="h-4 w-4" /></button>
              <button type="button" className="icon-btn" title="Tiêu đề" onClick={() => linePrefix('## ')}><Heading2 className="h-4 w-4" /></button>
              <button type="button" className="icon-btn" title="Danh sách" onClick={() => linePrefix('- ')}><List className="h-4 w-4" /></button>
              <button type="button" className="icon-btn" title="Mã / câu lệnh" onClick={() => wrap('`')}><Code className="h-4 w-4" /></button>
              <button type="button" className="icon-btn" title="Liên kết" onClick={() => wrap('[', '](https://)', 'tên liên kết')}><Link2 className="h-4 w-4" /></button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <textarea ref={area} rows={14} className="field font-mono !text-[13px]" value={noteForm.content} onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })} placeholder="Viết nội dung… hỗ trợ **đậm**, *nghiêng*, # tiêu đề, - danh sách, `mã`" />
              <div className="max-h-[22rem] overflow-y-auto rounded-xl border border-gold/40 bg-ivory/70 p-3">
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-wood/50">Xem trước</p>
                <Markdown source={noteForm.content || '_Nội dung sẽ hiện ở đây_'} />
              </div>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold md:col-span-2"><input type="checkbox" className="accent-mountain" checked={noteForm.is_pinned} onChange={(e) => setNoteForm({ ...noteForm, is_pinned: e.target.checked })} /> Đánh dấu ghi chú quan trọng (ghim lên đầu)</label>
          <div className="flex justify-end gap-2 md:col-span-2">
            <button type="button" className="btn-soft" onClick={() => setNoteModal(null)}>Hủy</button>
            <button className="btn-primary" disabled={busy}>{busy && <Spinner />} Lưu ghi chú</button>
          </div>
        </form>
      </Modal>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Kho kiến thức"
        subtitle="Thư viện cá nhân: chủ đề bên ngoài, ghi chú chi tiết bên trong"
        actions={<button className="btn-primary" onClick={() => openTopic('new')}><Plus className="h-4 w-4" /> Chủ đề mới</button>}
      />
      {err && <ErrorBanner message={err} onRetry={() => { topics.reload(); notes.reload(); }} />}

      <Card className="p-4"><SearchBox value={q} onChange={setQ} placeholder="Tìm trong toàn bộ ghi chú…" /></Card>

      {term && (
        <Card className="space-y-2 p-4">
          <h3 className="heading-serif text-lg">Kết quả cho “{q}” ({globalHits.length})</h3>
          {globalHits.length === 0 ? <p className="text-sm text-wood/60">Không có ghi chú nào khớp.</p> : (
            <ul className="divide-y divide-gold/25">
              {globalHits.map((n) => (
                <li key={n.id}>
                  <button className="w-full py-2 text-left" onClick={() => { setTopicId(n.topic_id); setOpen({ [n.id]: true }); }}>
                    <span className="block text-sm font-semibold">{n.title}</span>
                    <span className="block text-xs text-wood/60">trong {topics.rows.find((t) => t.id === n.topic_id)?.title || 'chủ đề'} · {(n.content || '').slice(0, 90)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {loading ? <LoadingBlock /> : sortedTopics.length === 0 ? (
        <EmptyState icon={<BookOpen className="h-8 w-8" />} title="Thư viện còn trống" hint="Tạo chủ đề đầu tiên, ví dụ “Câu lệnh AI”, “Tiếng Anh”, “Tài chính cá nhân”." action={<button className="btn-primary" onClick={() => openTopic('new')}><Plus className="h-4 w-4" /> Tạo chủ đề</button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sortedTopics.map((t) => (
            <Card key={t.id} hover className="flex flex-col justify-between gap-3 p-5" style={{ borderTop: `4px solid ${colorHex(t.color)}` }}>
              <button className="text-left" onClick={() => { setTopicId(t.id); setQ(''); }}>
                <p className="text-xs font-semibold text-mountain-dark">{noteCount[t.id] || 0} ghi chú</p>
                <h3 className="heading-serif mt-1 text-xl">{t.title}</h3>
                {t.description && <p className="mt-1 line-clamp-2 text-sm text-wood/70">{t.description}</p>}
              </button>
              <div className="flex items-center justify-between">
                <button className="text-xs font-semibold text-mountain-dark hover:underline" onClick={() => { setTopicId(t.id); setQ(''); }}>Mở chủ đề →</button>
                <div className="flex">
                  <button className="icon-btn" onClick={() => openTopic(t)} aria-label="Sửa chủ đề"><Pencil className="h-4 w-4" /></button>
                  <button className="icon-btn" onClick={() => delTopic(t)} aria-label="Xóa chủ đề"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!topicModal} onClose={() => setTopicModal(null)} title={topicModal === 'new' ? 'Chủ đề mới' : 'Sửa chủ đề'} size="sm">
        <form onSubmit={saveTopic} className="space-y-3">
          <Field label="Tên chủ đề *"><input className="field" required autoFocus value={topicForm.title} onChange={(e) => setTopicForm({ ...topicForm, title: e.target.value })} /></Field>
          <Field label="Mô tả"><textarea rows={3} className="field" value={topicForm.description} onChange={(e) => setTopicForm({ ...topicForm, description: e.target.value })} /></Field>
          <Field label="Màu nhận diện">
            <div className="flex gap-2">
              {COLORS.map((c) => (
                <button type="button" key={c.key} title={c.label} aria-label={c.label} aria-pressed={topicForm.color === c.key} onClick={() => setTopicForm({ ...topicForm, color: c.key })}
                  className={`h-8 w-8 rounded-full border-2 transition ${topicForm.color === c.key ? 'scale-110 border-wood' : 'border-transparent'}`} style={{ background: c.hex }} />
              ))}
            </div>
          </Field>
          <div className="flex justify-end gap-2"><button type="button" className="btn-soft" onClick={() => setTopicModal(null)}>Hủy</button><button className="btn-primary" disabled={busy}>{busy && <Spinner />} Lưu</button></div>
        </form>
      </Modal>

      {renderNoteModal()}
    </div>
  );
}
