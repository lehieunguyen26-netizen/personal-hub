'use client';

import React, { useMemo, useState } from 'react';
import { Flame, HeartPulse, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { useTable } from '@/hooks/useTable';
import { useAction } from '@/hooks/useAction';
import { useProfile } from '@/components/providers/ProfileProvider';
import { useUi } from '@/components/providers/UiProvider';
import { Modal } from '@/components/ui/Modal';
import { BarChart, LineChart } from '@/components/charts/Charts';
import { Card, EmptyState, ErrorBanner, Field, LoadingBlock, PageHeader, ProgressBar, Segmented, Spinner, StatCard } from '@/components/ui';
import { addDays, formatDateVi, formatNumber, numOrNull, startOfWeekStr, todayStr } from '@/lib/utils';
import { DEFAULT_GOALS, type HealthLog } from '@/lib/types';

interface DayAgg { date: string; pushups: number; steps: number; sleep: number; workout: number; weight: number | null; has: boolean }

function aggregate(rows: HealthLog[], date: string): DayAgg {
  const r = rows.filter((x) => x.log_date === date);
  const weights = r.map((x) => x.weight_kg).filter((w): w is number => w !== null && w !== undefined && Number(w) > 0);
  return {
    date, has: r.length > 0,
    pushups: r.reduce((s, x) => s + (x.pushups || 0), 0),
    steps: r.reduce((s, x) => s + (x.steps || 0), 0),
    sleep: r.reduce((s, x) => s + Number(x.sleep_hours || 0), 0),
    workout: r.reduce((s, x) => s + (x.workout_minutes || 0), 0),
    weight: weights.length ? Number(weights[weights.length - 1]) : null,
  };
}

const EMPTY = { log_date: todayStr(), pushups: '', steps: '', sleep_hours: '', weight_kg: '', workout_minutes: '', notes: '' };

export default function HealthPage() {
  const from = addDays(todayStr(), -365);
  const { rows, loading, error, reload, add, update, remove } = useTable<HealthLog>('health_logs', { order: { column: 'log_date' }, filter: (q) => q.gte('log_date', from), key: from });
  const { settings, updateSettings } = useProfile();
  const { confirm, toast } = useUi();
  const { busy, run } = useAction();
  const goals = { ...DEFAULT_GOALS, ...settings.goals };

  const [range, setRange] = useState<'7' | '30' | '90'>('30');
  const [form, setForm] = useState(EMPTY);
  const [goalOpen, setGoalOpen] = useState(false);
  const [goalForm, setGoalForm] = useState({ pushups: '', steps: '', sleep_hours: '', workout_minutes: '', weight_kg: '' });
  const [editId, setEditId] = useState<string | null>(null);

  const today = todayStr();
  const t = useMemo(() => aggregate(rows, today), [rows, today]);

  const days = Number(range);
  const series = useMemo(() => {
    const out: DayAgg[] = [];
    for (let i = days - 1; i >= 0; i--) out.push(aggregate(rows, addDays(today, -i)));
    return out;
  }, [rows, days, today]);
  const labels = series.map((d) => d.date.slice(8) + (days > 30 && d.date.endsWith('-01') ? `/${d.date.slice(5, 7)}` : ''));
  const every = days <= 7 ? 1 : days <= 30 ? 3 : 10;

  const streak = useMemo(() => {
    let n = 0;
    let d = today;
    if (!aggregate(rows, d).has) d = addDays(d, -1);
    while (aggregate(rows, d).has) { n++; d = addDays(d, -1); }
    return n;
  }, [rows, today]);

  const periodStats = useMemo(() => {
    const wk = startOfWeekStr(today);
    const mk = (from: string, to: string) => {
      const ds: DayAgg[] = [];
      for (let d = from; d <= to; d = addDays(d, 1)) ds.push(aggregate(rows, d));
      const active = ds.filter((x) => x.has);
      const avg = (f: (x: DayAgg) => number, pool = active) => (pool.length ? pool.reduce((s, x) => s + f(x), 0) / pool.length : 0);
      return {
        daysLogged: active.length,
        pushups: ds.reduce((s, x) => s + x.pushups, 0),
        steps: ds.reduce((s, x) => s + x.steps, 0),
        workout: ds.reduce((s, x) => s + x.workout, 0),
        sleepAvg: avg((x) => x.sleep, active.filter((x) => x.sleep > 0)),
        weightAvg: avg((x) => x.weight || 0, active.filter((x) => x.weight)),
      };
    };
    const monthStart = today.slice(0, 8) + '01';
    const prevMonthEnd = addDays(monthStart, -1);
    const prevMonthStart = prevMonthEnd.slice(0, 8) + '01';
    return {
      thisWeek: mk(wk, today), lastWeek: mk(addDays(wk, -7), addDays(wk, -1)),
      thisMonth: mk(monthStart, today), lastMonth: mk(prevMonthStart, prevMonthEnd),
    };
  }, [rows, today]);

  const weights = series.map((d) => d.weight);

  const loadDate = (date: string) => {
    const r = rows.filter((x) => x.log_date === date)[0];
    setEditId(r?.id || null);
    setForm(r ? {
      log_date: date, pushups: String(r.pushups ?? ''), steps: r.steps?.toString() ?? '', sleep_hours: r.sleep_hours?.toString() ?? '',
      weight_kg: r.weight_kg?.toString() ?? '', workout_minutes: r.workout_minutes?.toString() ?? '', notes: r.notes || '',
    } : { ...EMPTY, log_date: date });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = (v: string) => numOrNull(v);
    const vals = {
      pushups: num(form.pushups) ?? 0, steps: num(form.steps), sleep_hours: num(form.sleep_hours),
      weight_kg: num(form.weight_kg), workout_minutes: num(form.workout_minutes), notes: form.notes.trim() || null,
    };
    if ([vals.pushups, vals.steps, vals.sleep_hours, vals.workout_minutes].some((v) => v !== null && v < 0)) return toast('Các chỉ số không được âm.', 'error');
    if (vals.weight_kg !== null && vals.weight_kg <= 0) return toast('Cân nặng phải lớn hơn 0.', 'error');
    if (vals.sleep_hours !== null && vals.sleep_hours > 24) return toast('Giờ ngủ không thể vượt quá 24.', 'error');
    const existing = editId ? rows.find((r) => r.id === editId) : rows.find((r) => r.log_date === form.log_date);
    const ok = await run(async () => {
      if (existing) await update(existing.id, { ...vals, log_date: form.log_date } as Partial<HealthLog>);
      else await add({ ...vals, log_date: form.log_date } as Partial<HealthLog>);
      return true;
    }, existing ? 'Đã cập nhật nhật ký ngày này.' : 'Đã lưu nhật ký.');
    if (ok) { setForm({ ...EMPTY, log_date: today }); setEditId(null); }
  };

  const quickPush = (n: number) =>
    run(async () => {
      const row = rows.find((r) => r.log_date === today);
      if (row) await update(row.id, { pushups: (row.pushups || 0) + n } as Partial<HealthLog>);
      else await add({ log_date: today, pushups: n } as Partial<HealthLog>);
    }, `+${n} hít đất`);

  const del = async (r: HealthLog) => {
    if (await confirm({ title: 'Xóa nhật ký?', message: `Nhật ký ngày ${formatDateVi(r.log_date)} sẽ bị xóa.`, danger: true, confirmText: 'Xóa' })) run(() => remove(r.id), 'Đã xóa.');
  };

  const openGoals = () => {
    setGoalForm({
      pushups: String(goals.pushups), steps: String(goals.steps), sleep_hours: String(goals.sleep_hours),
      workout_minutes: String(goals.workout_minutes), weight_kg: goals.weight_kg ? String(goals.weight_kg) : '',
    });
    setGoalOpen(true);
  };

  const saveGoals = async (e: React.FormEvent) => {
    e.preventDefault();
    const g = {
      pushups: numOrNull(goalForm.pushups) ?? DEFAULT_GOALS.pushups, steps: numOrNull(goalForm.steps) ?? DEFAULT_GOALS.steps,
      sleep_hours: numOrNull(goalForm.sleep_hours) ?? DEFAULT_GOALS.sleep_hours, workout_minutes: numOrNull(goalForm.workout_minutes) ?? DEFAULT_GOALS.workout_minutes,
      weight_kg: numOrNull(goalForm.weight_kg) ?? 0,
    };
    const ok = await run(async () => {
      const err = await updateSettings({ goals: g });
      if (err) throw new Error(err);
      return true;
    }, 'Đã lưu mục tiêu.');
    if (ok) setGoalOpen(false);
  };

  const delta = (a: number, b: number) => (b ? `${a >= b ? '▲' : '▼'} ${Math.abs(Math.round(((a - b) / b) * 100))}% so với kỳ trước` : undefined);

  const progress = [
    { label: 'Hít đất', v: t.pushups, g: goals.pushups, u: 'cái' },
    { label: 'Bước chân', v: t.steps, g: goals.steps, u: 'bước' },
    { label: 'Giấc ngủ', v: t.sleep, g: goals.sleep_hours, u: 'giờ' },
    { label: 'Tập luyện', v: t.workout, g: goals.workout_minutes, u: 'phút' },
  ];

  const recent = [...rows].sort((a, b) => b.log_date.localeCompare(a.log_date) || b.created_at.localeCompare(a.created_at)).slice(0, 30);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sức khỏe"
        subtitle="Theo dõi rèn luyện, giấc ngủ và cân nặng theo từng ngày"
        actions={<button className="btn-soft" onClick={openGoals}><Target className="h-4 w-4" /> Mục tiêu cá nhân</button>}
      />
      {error && <ErrorBanner message={error} onRetry={reload} />}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="space-y-3 p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="heading-serif text-lg">Hôm nay</h3>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-gold-dark"><Flame className="h-4 w-4" /> Chuỗi {streak} ngày có ghi nhận</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {progress.map((p) => (
              <div key={p.label}>
                <div className="mb-1 flex justify-between text-xs"><b>{p.label}</b><span className="text-wood/70">{formatNumber(Math.round(p.v * 10) / 10)} / {formatNumber(p.g)} {p.u}</span></div>
                <ProgressBar value={p.v} max={p.g} tone={p.v >= p.g ? 'mountain' : 'gold'} />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-gold/30 pt-3">
            <span className="text-xs font-semibold">Ghi nhanh hít đất:</span>
            {[10, 20, 30, 50].map((n) => (
              <button key={n} className="chip chip-off hover:!bg-mountain hover:!text-ivory" disabled={busy} onClick={() => quickPush(n)}>+{n}</button>
            ))}
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          <StatCard label="Hít đất tuần này" value={formatNumber(periodStats.thisWeek.pushups)} hint={delta(periodStats.thisWeek.pushups, periodStats.lastWeek.pushups)} icon={<HeartPulse className="h-4 w-4" />} />
          <StatCard label="Cân nặng gần nhất" value={(() => { const w = [...rows].filter((r) => r.weight_kg).sort((a, b) => b.log_date.localeCompare(a.log_date))[0]; return w ? `${w.weight_kg} kg` : '—'; })()} hint={goals.weight_kg ? `Mục tiêu ${goals.weight_kg} kg` : 'Đặt mục tiêu cân nặng ở “Mục tiêu cá nhân”'} />
        </div>
      </div>

      <Card className="space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="heading-serif text-lg">{editId || rows.some((r) => r.log_date === form.log_date) ? 'Cập nhật nhật ký' : 'Nhập dữ liệu theo ngày'}</h3>
          {editId && <button className="btn-ghost btn-sm" onClick={() => { setEditId(null); setForm({ ...EMPTY, log_date: today }); }}>Hủy sửa</button>}
        </div>
        <form onSubmit={save} className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Field label="Ngày"><input type="date" max={today} className="field" value={form.log_date} onChange={(e) => loadDate(e.target.value)} required /></Field>
          <Field label="Hít đất (cái)"><input type="number" min={0} inputMode="numeric" className="field" value={form.pushups} onChange={(e) => setForm({ ...form, pushups: e.target.value })} /></Field>
          <Field label="Bước chân"><input type="number" min={0} inputMode="numeric" className="field" value={form.steps} onChange={(e) => setForm({ ...form, steps: e.target.value })} /></Field>
          <Field label="Giờ ngủ"><input type="number" min={0} max={24} step="0.25" inputMode="decimal" className="field" value={form.sleep_hours} onChange={(e) => setForm({ ...form, sleep_hours: e.target.value })} /></Field>
          <Field label="Cân nặng (kg)"><input type="number" min={0} step="0.1" inputMode="decimal" className="field" value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: e.target.value })} /></Field>
          <Field label="Tập (phút)"><input type="number" min={0} inputMode="numeric" className="field" value={form.workout_minutes} onChange={(e) => setForm({ ...form, workout_minutes: e.target.value })} /></Field>
          <Field label="Ghi chú hoạt động" className="sm:col-span-3 lg:col-span-5"><input className="field" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Chạy bộ ven sông, tập tay…" /></Field>
          <div className="flex items-end"><button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : <Plus className="h-4 w-4" />} Lưu</button></div>
        </form>
        <p className="text-xs text-wood/60">Mỗi ngày có một dòng nhật ký: chọn lại một ngày đã có dữ liệu để xem và cập nhật.</p>
      </Card>

      {loading ? <LoadingBlock /> : rows.length === 0 ? (
        <EmptyState icon={<HeartPulse className="h-8 w-8" />} title="Chưa có nhật ký sức khỏe" hint="Nhập dữ liệu hôm nay hoặc dùng nút ghi nhanh hít đất để bắt đầu." />
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h3 className="heading-serif text-xl">Biểu đồ tiến độ</h3>
            <Segmented value={range} onChange={setRange} options={[{ value: '7', label: '7 ngày' }, { value: '30', label: '30 ngày' }, { value: '90', label: '90 ngày' }]} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="space-y-2 p-5"><h4 className="text-sm font-bold">Hít đất mỗi ngày</h4>
              <BarChart labels={labels} labelEvery={every} goal={goals.pushups} series={[{ name: 'Hít đất', color: '#829A91', values: series.map((d) => d.pushups) }]} /></Card>
            <Card className="space-y-2 p-5"><h4 className="text-sm font-bold">Bước chân</h4>
              <BarChart labels={labels} labelEvery={every} goal={goals.steps} format={(n) => (n >= 1000 ? `${Math.round(n / 100) / 10}k` : String(Math.round(n)))} series={[{ name: 'Bước', color: '#C6A66B', values: series.map((d) => d.steps) }]} /></Card>
            <Card className="space-y-2 p-5"><h4 className="text-sm font-bold">Giờ ngủ</h4>
              <LineChart labels={labels} labelEvery={every} goal={goals.sleep_hours} values={series.map((d) => (d.sleep > 0 ? d.sleep : null))} color="#5F7A70" /></Card>
            <Card className="space-y-2 p-5"><h4 className="text-sm font-bold">Cân nặng (kg)</h4>
              <LineChart labels={labels} labelEvery={every} goal={goals.weight_kg || undefined} values={weights} color="#B5523B" /></Card>
          </div>

          <Card className="overflow-x-auto p-5">
            <h3 className="heading-serif mb-3 text-lg">Tổng kết theo kỳ</h3>
            <table className="w-full min-w-[560px] text-sm">
              <thead><tr className="border-b border-gold/40 text-left text-xs text-wood/70">
                <th className="py-2">Kỳ</th><th>Ngày có ghi</th><th>Hít đất</th><th>Bước chân</th><th>Tập (phút)</th><th>Ngủ TB</th><th>Cân TB</th></tr></thead>
              <tbody>
                {([['Tuần này', periodStats.thisWeek], ['Tuần trước', periodStats.lastWeek], ['Tháng này', periodStats.thisMonth], ['Tháng trước', periodStats.lastMonth]] as const).map(([name, s]) => (
                  <tr key={name} className="border-b border-gold/20 last:border-0">
                    <td className="py-2 font-semibold">{name}</td><td>{s.daysLogged}</td><td>{formatNumber(s.pushups)}</td><td>{formatNumber(s.steps)}</td>
                    <td>{formatNumber(s.workout)}</td><td>{s.sleepAvg ? s.sleepAvg.toFixed(1) + ' giờ' : '—'}</td><td>{s.weightAvg ? s.weightAvg.toFixed(1) + ' kg' : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <Card className="p-5">
            <h3 className="heading-serif mb-2 text-lg">Lịch sử hoạt động</h3>
            <ul className="divide-y divide-gold/25">
              {recent.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{formatDateVi(r.log_date)} · {r.pushups} hít đất
                      <span className="font-normal text-wood/75">
                        {r.steps ? ` · ${formatNumber(r.steps)} bước` : ''}{r.sleep_hours ? ` · ngủ ${r.sleep_hours}h` : ''}{r.weight_kg ? ` · ${r.weight_kg} kg` : ''}{r.workout_minutes ? ` · tập ${r.workout_minutes}p` : ''}
                      </span></p>
                    {r.notes && <p className="truncate text-xs text-wood/65">{r.notes}</p>}
                  </div>
                  <div className="flex">
                    <button className="icon-btn" aria-label="Sửa" onClick={() => { loadDate(r.log_date); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Pencil className="h-4 w-4" /></button>
                    <button className="icon-btn" aria-label="Xóa" onClick={() => del(r)}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}

      <Modal open={goalOpen} onClose={() => setGoalOpen(false)} title="Mục tiêu cá nhân" size="sm">
        <form onSubmit={saveGoals} className="grid gap-3">
          <Field label="Hít đất mỗi ngày (cái)"><input type="number" min={0} className="field" value={goalForm.pushups} onChange={(e) => setGoalForm({ ...goalForm, pushups: e.target.value })} /></Field>
          <Field label="Bước chân mỗi ngày"><input type="number" min={0} className="field" value={goalForm.steps} onChange={(e) => setGoalForm({ ...goalForm, steps: e.target.value })} /></Field>
          <Field label="Giờ ngủ mỗi ngày"><input type="number" min={0} max={24} step="0.25" className="field" value={goalForm.sleep_hours} onChange={(e) => setGoalForm({ ...goalForm, sleep_hours: e.target.value })} /></Field>
          <Field label="Phút tập mỗi ngày"><input type="number" min={0} className="field" value={goalForm.workout_minutes} onChange={(e) => setGoalForm({ ...goalForm, workout_minutes: e.target.value })} /></Field>
          <Field label="Cân nặng mục tiêu (kg)" hint="Để trống nếu chưa đặt."><input type="number" min={0} step="0.1" className="field" value={goalForm.weight_kg} onChange={(e) => setGoalForm({ ...goalForm, weight_kg: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><button type="button" className="btn-soft" onClick={() => setGoalOpen(false)}>Hủy</button><button className="btn-primary" disabled={busy}>{busy && <Spinner />} Lưu mục tiêu</button></div>
        </form>
      </Modal>
    </div>
  );
}
