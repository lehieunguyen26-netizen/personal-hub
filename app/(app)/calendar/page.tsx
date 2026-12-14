'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, ChevronLeft, ChevronRight, Circle, Pencil, Plus, Trash2 } from 'lucide-react';
import { useTable } from '@/hooks/useTable';
import { useAction } from '@/hooks/useAction';
import { useInitialQuery } from '@/hooks/useInitialQuery';
import { useUi } from '@/components/providers/UiProvider';
import { notifyTasksChanged } from '@/hooks/useTaskAlerts';
import { Modal } from '@/components/ui/Modal';
import { Badge, Card, Chip, EmptyState, ErrorBanner, Field, LoadingBlock, PageHeader, SearchBox, Segmented, Spinner } from '@/components/ui';
import { addDays, cn, daysInMonth, formatDateVi, isoToParts, pad2, partsToIso, startOfWeekStr, todayStr, toDateStr, WEEKDAYS_SHORT } from '@/lib/utils';
import { PRIORITY_LABELS, TASK_STATUS_LABELS, type Priority, type Task, type TaskStatus } from '@/lib/types';

type View = 'month' | 'week';
type Filter = 'open' | 'all' | 'done';
const EMPTY = { title: '', description: '', date: '', time: '', priority: 'medium' as Priority, status: 'todo' as TaskStatus };
const dueDate = (t: Task) => (t.due_at ? toDateStr(new Date(t.due_at)) : '');

export default function CalendarPage() {
  const { rows, loading, error, reload, add, update, remove } = useTable<Task>('tasks', { order: { column: 'due_at', ascending: true }, limit: 2000 });
  const { confirm } = useUi();
  const { busy, run } = useAction();
  const initialQ = useInitialQuery();
  const today = todayStr();

  const [view, setView] = useState<View>('month');
  const [cursor, setCursor] = useState(today);
  const [selected, setSelected] = useState(today);
  const [filter, setFilter] = useState<Filter>('open');
  const [q, setQ] = useState('');
  const [modal, setModal] = useState<Task | 'new' | null>(null);
  const [form, setForm] = useState(EMPTY);

  useEffect(() => { if (initialQ) { setQ(initialQ); setFilter('all'); } }, [initialQ]);

  const [cy, cm] = cursor.split('-').map(Number);
  const byDate = useMemo(() => {
    const m: Record<string, Task[]> = {};
    rows.forEach((t) => { const d = dueDate(t); if (d) (m[d] ||= []).push(t); });
    return m;
  }, [rows]);

  const matchesFilter = (t: Task) =>
    (filter === 'all' || (filter === 'open' ? t.status === 'todo' || t.status === 'in_progress' : t.status === 'done')) &&
    (!q.trim() || [t.title, t.description].some((x) => x?.toLowerCase().includes(q.trim().toLowerCase())));

  const dayTasks = (byDate[selected] || []).filter((t) => t.status !== 'cancelled');
  const overdue = rows.filter((t) => (t.status === 'todo' || t.status === 'in_progress') && t.due_at && dueDate(t) < today);
  const undated = rows.filter((t) => !t.due_at && (t.status === 'todo' || t.status === 'in_progress'));
  const searchList = rows.filter((t) => q.trim() && matchesFilter(t));

  const cells = useMemo(() => {
    if (view === 'week') {
      const s = startOfWeekStr(cursor);
      return Array.from({ length: 7 }, (_, i) => addDays(s, i));
    }
    const first = (new Date(cy, cm - 1, 1).getDay() + 6) % 7;
    return [...Array(first).fill(null), ...Array.from({ length: daysInMonth(cy, cm) }, (_, i) => `${cy}-${pad2(cm)}-${pad2(i + 1)}`)] as (string | null)[];
  }, [view, cursor, cy, cm]);

  const step = (n: number) => {
    if (view === 'week') setCursor(addDays(cursor, n * 7));
    else setCursor(toDateStr(new Date(cy, cm - 1 + n, 1)));
  };

  const openModal = (t: Task | 'new') => {
    if (t === 'new') setForm({ ...EMPTY, date: selected });
    else { const p = isoToParts(t.due_at); setForm({ title: t.title, description: t.description || '', date: p.date, time: p.time, priority: t.priority, status: t.status }); }
    setModal(t);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const payload = { title: form.title.trim(), description: form.description.trim() || null, due_at: partsToIso(form.date, form.time), priority: form.priority, status: form.status };
    const ok = await run(async () => {
      if (modal === 'new') await add(payload as Partial<Task>);
      else if (modal) await update(modal.id, payload as Partial<Task>);
      return true;
    }, 'Đã lưu công việc.');
    if (ok) { setModal(null); notifyTasksChanged(); }
  };

  const toggle = (t: Task) => run(async () => { await update(t.id, { status: t.status === 'done' ? 'todo' : 'done' } as Partial<Task>); notifyTasksChanged(); });
  const setStatus = (t: Task, status: TaskStatus) => run(async () => { await update(t.id, { status } as Partial<Task>); notifyTasksChanged(); });
  const del = async (t: Task) => {
    if (await confirm({ title: 'Xóa công việc?', message: `“${t.title}” sẽ bị xóa vĩnh viễn.`, danger: true, confirmText: 'Xóa' })) run(async () => { await remove(t.id); notifyTasksChanged(); }, 'Đã xóa.');
  };

  const TaskRow = ({ t }: { t: Task }) => {
    const p = isoToParts(t.due_at);
    const late = (t.status === 'todo' || t.status === 'in_progress') && t.due_at && dueDate(t) < today;
    return (
      <li className="flex items-start gap-3 py-2.5">
        <button className="mt-0.5 text-mountain hover:text-mountain-dark" onClick={() => toggle(t)} aria-label={t.status === 'done' ? 'Đánh dấu chưa xong' : 'Đánh dấu hoàn thành'}>
          {t.status === 'done' ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className={cn('text-sm font-semibold', t.status === 'done' && 'line-through opacity-55', t.status === 'cancelled' && 'line-through opacity-40')}>{t.title}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-wood/65">
            {p.date ? <span className={late ? 'font-bold text-cinnabar' : ''}>{formatDateVi(p.date)}{p.time && ` · ${p.time}`}{late && ' · quá hạn'}</span> : <span>Không hạn</span>}
            <Badge tone={t.priority === 'high' ? 'red' : t.priority === 'medium' ? 'gold' : 'jade'}>{PRIORITY_LABELS[t.priority]}</Badge>
            {t.status !== 'todo' && t.status !== 'done' && <Badge tone="wood">{TASK_STATUS_LABELS[t.status]}</Badge>}
          </div>
          {t.description && <p className="mt-1 line-clamp-2 text-xs text-wood/75">{t.description}</p>}
        </div>
        <div className="flex shrink-0 items-center">
          {t.status === 'todo' && <button className="btn-ghost btn-sm" onClick={() => setStatus(t, 'in_progress')}>Bắt đầu</button>}
          <button className="icon-btn" onClick={() => openModal(t)} aria-label="Sửa"><Pencil className="h-4 w-4" /></button>
          <button className="icon-btn" onClick={() => del(t)} aria-label="Xóa"><Trash2 className="h-4 w-4" /></button>
        </div>
      </li>
    );
  };

  const title = view === 'month' ? `Tháng ${cm}/${cy}` : `Tuần ${formatDateVi(startOfWeekStr(cursor))} – ${formatDateVi(addDays(startOfWeekStr(cursor), 6))}`;

  return (
    <div className="space-y-5">
      <PageHeader title="Lịch & Công việc" subtitle="Lên kế hoạch, đặt hạn và theo dõi tiến độ" actions={<button className="btn-primary" onClick={() => openModal('new')}><Plus className="h-4 w-4" /> Công việc mới</button>} />
      {error && <ErrorBanner message={error} onRetry={reload} />}
      {overdue.length > 0 && <div className="rounded-xl border border-cinnabar/30 bg-cinnabar/10 px-4 py-2.5 text-sm text-cinnabar">Có {overdue.length} công việc đã quá hạn. Hãy hoàn thành hoặc dời hạn.</div>}

      <Card className="flex flex-wrap items-center gap-2 p-3">
        <button className="icon-btn border border-gold/50" onClick={() => step(-1)} aria-label="Trước"><ChevronLeft className="h-4 w-4" /></button>
        <span className="min-w-[10rem] text-center font-serif text-lg font-bold">{title}</span>
        <button className="icon-btn border border-gold/50" onClick={() => step(1)} aria-label="Sau"><ChevronRight className="h-4 w-4" /></button>
        <button className="btn-soft btn-sm" onClick={() => { setCursor(today); setSelected(today); }}>Hôm nay</button>
        <div className="ml-auto"><Segmented<View> value={view} onChange={setView} options={[{ value: 'month', label: 'Tháng' }, { value: 'week', label: 'Tuần' }]} /></div>
      </Card>

      {loading ? <LoadingBlock /> : (
        <div className="grid gap-4 lg:grid-cols-5">
          <Card className="p-4 lg:col-span-3">
            <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-wood/60">{WEEKDAYS_SHORT.map((d) => <div key={d}>{d}</div>)}</div>
            <div className="grid grid-cols-7 gap-1.5">
              {cells.map((d, i) => {
                if (!d) return <div key={`b${i}`} />;
                const list = (byDate[d] || []).filter((t) => t.status !== 'cancelled');
                const open = list.filter((t) => t.status !== 'done').length;
                return (
                  <button key={d} onClick={() => setSelected(d)} aria-pressed={d === selected}
                    className={cn('flex flex-col rounded-xl border p-1.5 text-left transition', view === 'week' ? 'min-h-[140px]' : 'min-h-[66px] sm:min-h-[84px]',
                      d === selected ? 'border-mountain bg-parchment ring-2 ring-mountain/60' : 'border-gold/40 bg-ivory/75 hover:bg-parchment/55')}>
                    <span className={cn('text-xs font-bold', d === today && 'inline-flex h-5 w-5 items-center justify-center rounded-full bg-mountain text-ivory')}>{Number(d.slice(8))}</span>
                    {view === 'week' ? (
                      <span className="mt-1 space-y-0.5">{list.slice(0, 5).map((t) => <span key={t.id} className={cn('block truncate rounded bg-mountain/15 px-1 text-[10px]', t.status === 'done' && 'line-through opacity-50')}>{t.title}</span>)}</span>
                    ) : list.length > 0 && (
                      <span className="mt-auto flex gap-0.5 pt-1">{Array.from({ length: Math.min(open, 4) }).map((_, k) => <i key={k} className="h-1.5 w-1.5 rounded-full bg-gold-dark" />)}{list.length - open > 0 && <i className="h-1.5 w-1.5 rounded-full bg-mountain" />}</span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-wood/55">Chấm vàng: việc chưa xong · chấm xanh: đã hoàn thành.</p>
          </Card>

          <Card className="space-y-2 p-5 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h3 className="heading-serif text-lg">Việc ngày {formatDateVi(selected)}</h3>
              <button className="btn-soft btn-sm" onClick={() => openModal('new')}><Plus className="h-3.5 w-3.5" /> Thêm</button>
            </div>
            {dayTasks.length === 0 ? <p className="rounded-xl border border-dashed border-gold/50 p-5 text-center text-sm text-wood/60">Không có công việc trong ngày này.</p> : <ul className="divide-y divide-gold/25">{dayTasks.map((t) => <TaskRow key={t.id} t={t} />)}</ul>}
          </Card>
        </div>
      )}

      <Card className="space-y-3 p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <h3 className="heading-serif text-lg sm:mr-3">Tất cả công việc</h3>
          <SearchBox value={q} onChange={setQ} placeholder="Tìm công việc…" />
          <div className="flex gap-2">
            <Chip active={filter === 'open'} onClick={() => setFilter('open')}>Chưa xong</Chip>
            <Chip active={filter === 'done'} onClick={() => setFilter('done')}>Đã xong</Chip>
            <Chip active={filter === 'all'} onClick={() => setFilter('all')}>Tất cả</Chip>
          </div>
        </div>
        {(() => {
          const list = (q.trim() ? searchList : rows.filter(matchesFilter)).sort((a, b) => (a.due_at || '9').localeCompare(b.due_at || '9'));
          if (rows.length === 0) return <EmptyState icon={<CalendarCheck className="h-8 w-8" />} title="Chưa có công việc nào" hint="Thêm việc đầu tiên và đặt hạn để được nhắc nhở." />;
          if (list.length === 0) return <p className="py-6 text-center text-sm text-wood/60">Không có công việc phù hợp.</p>;
          return <ul className="divide-y divide-gold/25">{list.slice(0, 100).map((t) => <TaskRow key={t.id} t={t} />)}</ul>;
        })()}
        {undated.length > 0 && filter === 'open' && !q && <p className="text-xs text-wood/55">Gồm {undated.length} việc chưa đặt hạn.</p>}
      </Card>

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal === 'new' ? 'Công việc mới' : 'Sửa công việc'} size="md">
        <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
          <Field label="Tên công việc *" className="sm:col-span-2"><input className="field" required autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Mô tả" className="sm:col-span-2"><textarea rows={3} className="field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <Field label="Hạn (ngày)"><input type="date" className="field" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
          <Field label="Giờ (tùy chọn)" hint="Để trống = cả ngày"><input type="time" className="field" value={form.time} disabled={!form.date} onChange={(e) => setForm({ ...form, time: e.target.value })} /></Field>
          <Field label="Mức ưu tiên">
            <select className="field" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
              {(Object.keys(PRIORITY_LABELS) as Priority[]).map((p) => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
            </select>
          </Field>
          <Field label="Trạng thái">
            <select className="field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}>
              {(Object.keys(TASK_STATUS_LABELS) as TaskStatus[]).map((s) => <option key={s} value={s}>{TASK_STATUS_LABELS[s]}</option>)}
            </select>
          </Field>
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-soft" onClick={() => setModal(null)}>Hủy</button><button className="btn-primary" disabled={busy}>{busy && <Spinner />} Lưu</button></div>
        </form>
      </Modal>
    </div>
  );
}
