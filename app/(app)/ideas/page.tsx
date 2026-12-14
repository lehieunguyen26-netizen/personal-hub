'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Archive, Lightbulb, Pencil, Plus, Trash2 } from 'lucide-react';
import { useTable } from '@/hooks/useTable';
import { useAction } from '@/hooks/useAction';
import { useInitialQuery } from '@/hooks/useInitialQuery';
import { useUi } from '@/components/providers/UiProvider';
import { Modal } from '@/components/ui/Modal';
import { Badge, Card, Chip, EmptyState, ErrorBanner, Field, LoadingBlock, PageHeader, SearchBox, Segmented, Spinner } from '@/components/ui';
import { formatDateTimeVi } from '@/lib/utils';
import { IDEA_STATUS_LABELS, PRIORITY_LABELS, type Idea, type IdeaStatus, type Priority } from '@/lib/types';

const STATUSES: IdeaStatus[] = ['new', 'in_progress', 'completed', 'archived'];
const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
const EMPTY = { title: '', content: '', category: '', priority: 'medium' as Priority, status: 'new' as IdeaStatus };

export default function IdeasPage() {
  const { rows, loading, error, reload, add, update, remove } = useTable<Idea>('ideas', { order: { column: 'updated_at' } });
  const { confirm } = useUi();
  const { busy, run } = useAction();
  const initialQ = useInitialQuery();

  const [view, setView] = useState<'board' | 'list'>('board');
  const [q, setQ] = useState('');
  const [prio, setPrio] = useState<'all' | Priority>('all');
  const [cat, setCat] = useState('all');
  const [showArchived, setShowArchived] = useState(false);
  const [quick, setQuick] = useState('');
  const [editing, setEditing] = useState<Idea | null>(null);
  const [form, setForm] = useState(EMPTY);

  useEffect(() => { if (initialQ) setQ(initialQ); }, [initialQ]);

  const cats = useMemo(() => Array.from(new Set(rows.map((r) => r.category?.trim()).filter(Boolean) as string[])).sort(), [rows]);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows
      .filter((r) =>
        (prio === 'all' || r.priority === prio) &&
        (cat === 'all' || r.category === cat) &&
        (!t || [r.title, r.content, r.category].some((x) => x?.toLowerCase().includes(t)))
      )
      .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || b.updated_at.localeCompare(a.updated_at));
  }, [rows, q, prio, cat]);

  const quickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quick.trim()) return;
    const ok = await run(async () => { await add({ title: quick.trim() } as Partial<Idea>); return true; }, 'Đã ghi lại ý tưởng.');
    if (ok) setQuick('');
  };

  const openEdit = (i: Idea) => {
    setForm({ title: i.title, content: i.content || '', category: i.category || '', priority: i.priority, status: i.status });
    setEditing(i);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !form.title.trim()) return;
    const ok = await run(async () => {
      await update(editing.id, {
        title: form.title.trim(), content: form.content.trim() || null, category: form.category.trim() || null,
        priority: form.priority, status: form.status, updated_at: new Date().toISOString(),
      } as Partial<Idea>);
      return true;
    }, 'Đã cập nhật ý tưởng.');
    if (ok) setEditing(null);
  };

  const setStatus = (i: Idea, status: IdeaStatus) => run(() => update(i.id, { status, updated_at: new Date().toISOString() } as Partial<Idea>));

  const del = async (i: Idea) => {
    if (await confirm({ title: 'Xóa ý tưởng?', message: `“${i.title}” sẽ bị xóa vĩnh viễn. Nếu chỉ muốn cất đi, hãy chuyển sang Lưu trữ.`, danger: true, confirmText: 'Xóa' })) {
      run(() => remove(i.id), 'Đã xóa.');
    }
  };

  const prioTone = (p: Priority) => (p === 'high' ? 'red' : p === 'medium' ? 'gold' : 'jade');

  const IdeaCard = ({ i }: { i: Idea }) => (
    <Card hover className="space-y-2 p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={prioTone(i.priority)}>{PRIORITY_LABELS[i.priority]}</Badge>
          {i.category && <Badge tone="wood">{i.category}</Badge>}
        </div>
        <div className="flex shrink-0">
          <button className="icon-btn" onClick={() => openEdit(i)} aria-label="Sửa"><Pencil className="h-4 w-4" /></button>
          {i.status !== 'archived' && <button className="icon-btn" onClick={() => setStatus(i, 'archived')} aria-label="Lưu trữ" title="Lưu trữ"><Archive className="h-4 w-4" /></button>}
          <button className="icon-btn" onClick={() => del(i)} aria-label="Xóa"><Trash2 className="h-4 w-4" /></button>
        </div>
      </div>
      <h3 className="heading-serif text-lg leading-snug">{i.title}</h3>
      {i.content && <p className="line-clamp-4 whitespace-pre-line text-sm text-wood/80">{i.content}</p>}
      <div className="flex items-center justify-between gap-2 pt-1">
        <select className="field !w-auto !py-1 text-xs" value={i.status} onChange={(e) => setStatus(i, e.target.value as IdeaStatus)} aria-label="Đổi trạng thái">
          {STATUSES.map((s) => <option key={s} value={s}>{IDEA_STATUS_LABELS[s]}</option>)}
        </select>
        <span className="text-[10px] text-wood/55" title={`Tạo: ${formatDateTimeVi(i.created_at)}`}>Cập nhật {formatDateTimeVi(i.updated_at)}</span>
      </div>
    </Card>
  );

  const visibleStatuses = showArchived ? STATUSES : STATUSES.filter((s) => s !== 'archived');

  return (
    <div className="space-y-5">
      <PageHeader
        title="Kho ý tưởng"
        subtitle="Ghi nhanh mọi ý tưởng, nuôi dưỡng và theo dõi đến khi hoàn thành"
        actions={<Segmented value={view} onChange={setView} options={[{ value: 'board', label: 'Bảng' }, { value: 'list', label: 'Danh sách' }]} />}
      />

      <form onSubmit={quickAdd} className="card flex gap-2 p-3">
        <input className="field" value={quick} onChange={(e) => setQuick(e.target.value)} placeholder="Ý tưởng vừa lóe lên… (Enter để lưu)" aria-label="Ghi nhanh ý tưởng" />
        <button className="btn-primary shrink-0" disabled={busy || !quick.trim()}>{busy ? <Spinner /> : <Plus className="h-4 w-4" />} Thêm</button>
      </form>

      {error && <ErrorBanner message={error} onRetry={reload} />}

      <Card className="flex flex-col gap-2 p-4 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchBox value={q} onChange={setQ} placeholder="Tìm ý tưởng…" />
        <select className="field sm:w-44" value={prio} onChange={(e) => setPrio(e.target.value as 'all' | Priority)} aria-label="Lọc theo ưu tiên">
          <option value="all">Mọi mức ưu tiên</option>
          {(Object.keys(PRIORITY_LABELS) as Priority[]).map((p) => <option key={p} value={p}>Ưu tiên {PRIORITY_LABELS[p].toLowerCase()}</option>)}
        </select>
        <select className="field sm:w-44" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Lọc theo phân loại">
          <option value="all">Mọi phân loại</option>
          {cats.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <Chip active={showArchived} onClick={() => setShowArchived((v) => !v)}>Hiện lưu trữ</Chip>
      </Card>

      {loading ? <LoadingBlock /> : rows.length === 0 ? (
        <EmptyState icon={<Lightbulb className="h-8 w-8" />} title="Kho ý tưởng đang trống" hint="Gõ ý tưởng đầu tiên vào ô phía trên — đừng để nó trôi mất." />
      ) : view === 'board' ? (
        <div className={`grid gap-4 ${showArchived ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
          {visibleStatuses.map((s) => {
            const col = list.filter((i) => i.status === s);
            return (
              <section key={s} className="space-y-3" aria-label={IDEA_STATUS_LABELS[s]}>
                <h3 className="flex items-center justify-between rounded-xl border border-gold/40 bg-parchment/70 px-3 py-2 text-sm font-bold">
                  {IDEA_STATUS_LABELS[s]} <span className="rounded-full bg-ivory px-2 text-xs">{col.length}</span>
                </h3>
                {col.length === 0 ? <p className="rounded-xl border border-dashed border-gold/50 p-4 text-center text-xs text-wood/55">Trống</p> : col.map((i) => <IdeaCard key={i.id} i={i} />)}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {list.filter((i) => showArchived || i.status !== 'archived').map((i) => (
            <div key={i.id} className="space-y-1">
              <Badge tone="jade">{IDEA_STATUS_LABELS[i.status]}</Badge>
              <IdeaCard i={i} />
            </div>
          ))}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Sửa ý tưởng" size="lg">
        <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
          <Field label="Tiêu đề *" className="sm:col-span-2"><input className="field" required autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Nội dung chi tiết" className="sm:col-span-2"><textarea rows={6} className="field" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></Field>
          <Field label="Phân loại">
            <input className="field" list="idea-cats" placeholder="Dự án, nội dung, kinh doanh…" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <datalist id="idea-cats">{cats.map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
          <Field label="Ưu tiên">
            <select className="field" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
              {(Object.keys(PRIORITY_LABELS) as Priority[]).map((p) => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
            </select>
          </Field>
          <Field label="Trạng thái">
            <select className="field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as IdeaStatus })}>
              {STATUSES.map((s) => <option key={s} value={s}>{IDEA_STATUS_LABELS[s]}</option>)}
            </select>
          </Field>
          {editing && <p className="self-end text-xs text-wood/60">Tạo lúc {formatDateTimeVi(editing.created_at)}</p>}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-soft" onClick={() => setEditing(null)}>Hủy</button>
            <button type="submit" className="btn-primary" disabled={busy}>{busy && <Spinner />} Lưu</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
