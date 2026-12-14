'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, CalendarCheck, CheckCircle2, Dumbbell, Lightbulb, Quote, Utensils, Wallet } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useUi } from '@/components/providers/UiProvider';
import { useTable } from '@/hooks/useTable';
import { useCount } from '@/hooks/useCount';
import { BarChart } from '@/components/charts/Charts';
import { Badge, Card, ErrorBanner, ProgressBar, StatCard } from '@/components/ui';
import { monthSummary, fixedApplies, fixedDayOf } from '@/lib/finance';
import { quoteOfTheDay } from '@/lib/quotes';
import {
  addDays, cn, daysInMonth, formatDateVi, formatLongDateVi, formatVnd, formatVndShort, greetingByHour,
  isoToParts, pad2, startOfWeekStr, todayStr, toDateStr, WEEKDAYS_SHORT,
} from '@/lib/utils';
import { DEFAULT_GOALS, type FinanceTx, type FixedCost, type HealthLog, type Task } from '@/lib/types';
import { notifyTasksChanged } from '@/hooks/useTaskAlerts';

export default function OverviewPage() {
  const { profile, user, settings } = useAuth();
  const { toast } = useUi();
  const today = todayStr();
  const now = new Date();
  const y = now.getFullYear(), m = now.getMonth() + 1;
  const from6 = toDateStr(new Date(y, m - 6, 1));
  const from14 = addDays(today, -13);

  const tx = useTable<FinanceTx>('finance_transactions', { filter: (q) => q.gte('transaction_date', from6), key: from6 });
  const fixed = useTable<FixedCost>('fixed_costs');
  const health = useTable<HealthLog>('health_logs', { filter: (q) => q.gte('log_date', from14), order: { column: 'log_date' }, key: from14 });
  const tasks = useTable<Task>('tasks', { filter: (q) => q.in('status', ['todo', 'in_progress']), order: { column: 'due_at', ascending: true }, limit: 300 });
  const foods = useCount('food_places');
  const ideas = useCount('ideas');
  const notes = useCount('notes');
  const topics = useCount('note_topics');

  const name = profile?.display_name || user?.email?.split('@')[0] || 'bạn';
  const goals = { ...DEFAULT_GOALS, ...settings.goals };
  const quote = quoteOfTheDay();

  const sum = useMemo(() => monthSummary(tx.rows, fixed.rows, y, m), [tx.rows, fixed.rows, y, m]);

  const six = useMemo(() => {
    const labels: string[] = [], inc: number[] = [], exp: number[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(y, m - 1 - i, 1);
      const s = monthSummary(tx.rows, fixed.rows, d.getFullYear(), d.getMonth() + 1);
      labels.push(`T${d.getMonth() + 1}`); inc.push(s.income); exp.push(s.expense);
    }
    return { labels, inc, exp };
  }, [tx.rows, fixed.rows, y, m]);

  const todayHealth = useMemo(() => {
    const rows = health.rows.filter((h) => h.log_date === today);
    return {
      pushups: rows.reduce((s, r) => s + (r.pushups || 0), 0),
      steps: rows.reduce((s, r) => s + (r.steps || 0), 0),
      sleep: rows.reduce((s, r) => s + Number(r.sleep_hours || 0), 0),
      workout: rows.reduce((s, r) => s + (r.workout_minutes || 0), 0),
    };
  }, [health.rows, today]);

  const pushups14 = useMemo(() => {
    const labels: string[] = [], values: number[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = addDays(today, -i);
      labels.push(d.slice(8));
      values.push(health.rows.filter((h) => h.log_date === d).reduce((s, r) => s + (r.pushups || 0), 0));
    }
    return { labels, values };
  }, [health.rows, today]);

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const overdue = tasks.rows.filter((t) => t.due_at && new Date(t.due_at).getTime() < todayStart);
  const dueToday = tasks.rows.filter((t) => t.due_at && toDateStr(new Date(t.due_at)) === today);
  const upcoming = tasks.rows.filter((t) => !t.due_at || new Date(t.due_at).getTime() >= todayStart).slice(0, 6);

  const weekStart = startOfWeekStr(today);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(weekStart, i);
    return { d, n: tasks.rows.filter((t) => t.due_at && toDateStr(new Date(t.due_at)) === d).length };
  });

  const upcomingFixed = useMemo(() => {
    const out: { fc: FixedCost; date: string }[] = [];
    for (let i = 0; i < 10; i++) {
      const d = addDays(today, i);
      const [yy, mm, dd] = d.split('-').map(Number);
      fixed.rows.forEach((fc) => { if (fixedApplies(fc, yy, mm) && fixedDayOf(fc, yy, mm) === dd) out.push({ fc, date: d }); });
    }
    return out;
  }, [fixed.rows, today]);

  const completeTask = async (t: Task) => {
    try {
      await tasks.update(t.id, { status: 'done' });
      notifyTasksChanged();
      toast('Đã hoàn thành công việc.');
      tasks.setRows((r) => r.filter((x) => x.id !== t.id));
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  const err = tx.error || fixed.error || health.error || tasks.error;
  void daysInMonth; void pad2;

  return (
    <div className="space-y-6">
      <Card className="flex flex-col gap-4 p-5 sm:p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-mountain-dark">{formatLongDateVi(now)}</p>
          <h2 className="heading-serif mt-1 text-2xl sm:text-3xl">{greetingByHour()}, {name}</h2>
          <p className="mt-1 text-sm text-wood/75">
            {overdue.length + dueToday.length > 0
              ? `Hôm nay bạn có ${dueToday.length} việc đến hạn${overdue.length ? ` và ${overdue.length} việc quá hạn` : ''}.`
              : 'Hôm nay chưa có việc nào đến hạn — một ngày thong dong.'}
          </p>
        </div>
        <figure className="max-w-sm rounded-xl border border-gold/40 bg-parchment/50 p-3.5">
          <Quote className="mb-1 h-4 w-4 text-gold-dark" />
          <blockquote className="font-serif text-lg italic leading-snug text-wood">{quote.text}</blockquote>
          <figcaption className="mt-1 text-[11px] text-wood/60">— {quote.by}</figcaption>
        </figure>
      </Card>

      {err && <ErrorBanner message={err} onRetry={() => { tx.reload(); fixed.reload(); health.reload(); tasks.reload(); }} />}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label={`Thu nhập tháng ${m}`} value={formatVnd(sum.income)} tone="good" icon={<Wallet className="h-4 w-4" />} />
        <StatCard label={`Chi tiêu tháng ${m}`} value={formatVnd(sum.expense)} hint={`Cố định: ${formatVnd(sum.fixed)}`} />
        <StatCard label="Số dư tháng này" value={formatVnd(sum.balance)} tone={sum.balance < 0 ? 'bad' : 'good'} />
        <StatCard
          label="Việc cần chú ý"
          value={`${dueToday.length + overdue.length}`}
          tone={overdue.length ? 'bad' : 'default'}
          hint={`${dueToday.length} hôm nay · ${overdue.length} quá hạn`}
          icon={<CalendarCheck className="h-4 w-4" />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="space-y-3 p-5 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h3 className="heading-serif text-lg">Thu chi 6 tháng gần nhất</h3>
            <Link href="/finance" className="inline-flex items-center gap-1 text-xs font-semibold text-mountain-dark hover:underline">Chi tiết <ArrowRight className="h-3 w-3" /></Link>
          </div>
          <BarChart
            labels={six.labels}
            series={[{ name: 'Thu', color: '#829A91', values: six.inc }, { name: 'Chi', color: '#C6A66B', values: six.exp }]}
            format={formatVndShort}
          />
          <div className="flex gap-4 text-xs text-wood/70">
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-mountain" /> Thu nhập</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-gold" /> Chi tiêu (gồm cố định)</span>
          </div>
        </Card>

        <Card className="space-y-3 p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="heading-serif text-lg">Rèn luyện hôm nay</h3>
            <Link href="/health" className="inline-flex items-center gap-1 text-xs font-semibold text-mountain-dark hover:underline">Ghi nhật ký <ArrowRight className="h-3 w-3" /></Link>
          </div>
          {([
            ['Hít đất', todayHealth.pushups, goals.pushups, 'cái'],
            ['Bước chân', todayHealth.steps, goals.steps, 'bước'],
            ['Giấc ngủ', todayHealth.sleep, goals.sleep_hours, 'giờ'],
            ['Tập luyện', todayHealth.workout, goals.workout_minutes, 'phút'],
          ] as const).map(([label, v, g, unit]) => (
            <div key={label}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-semibold">{label}</span>
                <span className="text-wood/70">{Math.round(v * 10) / 10} / {g} {unit}</span>
              </div>
              <ProgressBar value={v} max={g} tone={v >= g ? 'mountain' : 'gold'} />
            </div>
          ))}
          <div className="pt-1">
            <p className="mb-1 text-xs font-semibold text-wood/70">Hít đất 14 ngày qua</p>
            <BarChart labels={pushups14.labels} series={[{ name: 'Hít đất', color: '#829A91', values: pushups14.values }]} height={120} labelEvery={2} />
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="space-y-3 p-5 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h3 className="heading-serif text-lg">Công việc sắp tới</h3>
            <Link href="/calendar" className="inline-flex items-center gap-1 text-xs font-semibold text-mountain-dark hover:underline">Xem lịch <ArrowRight className="h-3 w-3" /></Link>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {week.map(({ d, n }, i) => (
              <Link key={d} href="/calendar" className={cn('rounded-xl border px-1 py-2 text-center transition', d === today ? 'border-mountain bg-mountain text-ivory' : 'border-gold/40 bg-ivory/70 hover:bg-parchment/70')}>
                <span className="block text-[10px] font-semibold opacity-80">{WEEKDAYS_SHORT[i]}</span>
                <span className="block font-serif text-lg font-bold leading-none">{d.slice(8)}</span>
                <span className={cn('mt-1 block text-[10px]', n ? 'font-bold' : 'opacity-40')}>{n ? `${n} việc` : '·'}</span>
              </Link>
            ))}
          </div>

          {overdue.length > 0 && (
            <div className="rounded-xl border border-cinnabar/30 bg-cinnabar/10 px-3 py-2 text-xs text-cinnabar">
              Có {overdue.length} việc đã quá hạn — <Link href="/calendar" className="font-bold underline">xử lý ngay</Link>
            </div>
          )}

          {tasks.loading ? (
            <p className="py-4 text-center text-sm text-wood/60">Đang tải…</p>
          ) : upcoming.length === 0 ? (
            <p className="py-4 text-center text-sm text-wood/60">Không có việc nào đang chờ. Dùng nút “Ghi nhanh” để thêm.</p>
          ) : (
            <ul className="divide-y divide-gold/25">
              {upcoming.map((t) => {
                const p = isoToParts(t.due_at);
                return (
                  <li key={t.id} className="flex items-center gap-3 py-2">
                    <button className="text-mountain hover:text-mountain-dark" onClick={() => completeTask(t)} aria-label={`Hoàn thành: ${t.title}`}>
                      <CheckCircle2 className="h-5 w-5" />
                    </button>
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{t.title}</span>
                    {t.priority === 'high' && <Badge tone="red">Cao</Badge>}
                    <span className="shrink-0 text-xs text-wood/60">{p.date ? `${formatDateVi(p.date)}${p.time ? ' ' + p.time : ''}` : 'Không hạn'}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <Card className="space-y-2 p-5">
            <h3 className="heading-serif text-lg">Khoản cố định sắp đến hạn</h3>
            {upcomingFixed.length === 0 ? (
              <p className="text-sm text-wood/60">Không có khoản nào trong 10 ngày tới.</p>
            ) : (
              <ul className="divide-y divide-gold/25">
                {upcomingFixed.map(({ fc, date }) => (
                  <li key={fc.id + date} className="flex items-center justify-between gap-2 py-1.5 text-sm">
                    <span className="truncate">{fc.title}</span>
                    <span className="shrink-0 text-xs text-wood/70">{formatDateVi(date)} · <b className="text-wood">{formatVnd(fc.amount)}</b></span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <div className="grid grid-cols-2 gap-3">
            {([
              ['/food', 'Quán ăn', foods, 'địa điểm', Utensils],
              ['/ideas', 'Ý tưởng', ideas, 'ý tưởng', Lightbulb],
              ['/knowledge', 'Ghi chú', notes, `ghi chú · ${topics ?? 0} chủ đề`, BookOpen],
              ['/health', 'Rèn luyện', health.rows.length, 'ngày có nhật ký (14 ngày)', Dumbbell],
            ] as const).map(([href, label, n, unit, Icon]) => (
              <Link key={href} href={href}>
                <Card hover className="h-full p-4">
                  <Icon className="h-4 w-4 text-mountain" />
                  <p className="mt-2 font-serif text-2xl font-bold leading-none">{n ?? '…'}</p>
                  <p className="mt-1 text-[11px] text-wood/65">{label} · {unit}</p>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
