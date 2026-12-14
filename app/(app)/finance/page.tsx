'use client';

import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Pencil, Plus, Repeat, Tags, Trash2, Wallet } from 'lucide-react';
import { useTable } from '@/hooks/useTable';
import { useAction } from '@/hooks/useAction';
import { useAuth } from '@/components/providers/AuthProvider';
import { useUi } from '@/components/providers/UiProvider';
import { supabase } from '@/lib/supabase';
import { Modal } from '@/components/ui/Modal';
import { BarChart, CHART_COLORS, Donut } from '@/components/charts/Charts';
import { Badge, Card, EmptyState, ErrorBanner, Field, LoadingBlock, PageHeader, Segmented, Spinner, StatCard } from '@/components/ui';
import { DEFAULT_CATEGORIES, dayTotals, fixedApplies, fixedDayOf, monthSummary, rangeSummary } from '@/lib/finance';
import {
  addDays, cn, daysInMonth, downloadFile, formatDateVi, formatVnd, formatVndShort, pad2, startOfWeekStr, todayStr, toCsv, WEEKDAYS_SHORT, friendlyError,
} from '@/lib/utils';
import type { FinanceCategory, FinanceTx, FixedCost, TxKind } from '@/lib/types';

type Tab = 'calendar' | 'report' | 'fixed' | 'categories';
type Period = 'day' | 'week' | 'month' | 'year';

const EMPTY_TX = { kind: 'expense' as TxKind, amount: '', title: '', notes: '', category_id: '', date: todayStr() };
const EMPTY_FIXED = { title: '', amount: '', day_of_month: '1', category_id: '', is_active: true };
const EMPTY_CAT = { name: '', kind: 'expense' as TxKind, color: '#829A91' };

export default function FinancePage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [selected, setSelected] = useState(todayStr());
  const [tab, setTab] = useState<Tab>('calendar');
  const [period, setPeriod] = useState<Period>('month');

  const from = `${year - 1}-12-01`;
  const to = `${year}-12-31`;
  const txs = useTable<FinanceTx>('finance_transactions', { filter: (q) => q.gte('transaction_date', from).lte('transaction_date', to), order: { column: 'transaction_date' }, key: `${from}|${to}` });
  const fixedT = useTable<FixedCost>('fixed_costs', { order: { column: 'day_of_month', ascending: true } });
  const catsT = useTable<FinanceCategory>('finance_categories', { order: { column: 'name', ascending: true } });
  const { user } = useAuth();
  const { confirm, toast } = useUi();
  const { busy, run } = useAction();

  const [txModal, setTxModal] = useState<FinanceTx | 'new' | null>(null);
  const [txForm, setTxForm] = useState(EMPTY_TX);
  const [fixedModal, setFixedModal] = useState<FixedCost | 'new' | null>(null);
  const [fixedForm, setFixedForm] = useState(EMPTY_FIXED);
  const [catModal, setCatModal] = useState<FinanceCategory | 'new' | null>(null);
  const [catForm, setCatForm] = useState(EMPTY_CAT);

  const cats = catsT.rows;
  const catName = (id: string | null) => cats.find((c) => c.id === id)?.name || 'Chưa phân loại';
  const catColor = (id: string | null, i = 0) => cats.find((c) => c.id === id)?.color || CHART_COLORS[(i + 3) % CHART_COLORS.length];

  /* ---------- Tổng hợp ---------- */
  const sum = useMemo(() => monthSummary(txs.rows, fixedT.rows, year, month), [txs.rows, fixedT.rows, year, month]);
  const prevSum = useMemo(() => {
    const py = month === 1 ? year - 1 : year, pm = month === 1 ? 12 : month - 1;
    return monthSummary(txs.rows, fixedT.rows, py, pm);
  }, [txs.rows, fixedT.rows, year, month]);

  const yearSeries = useMemo(
    () => Array.from({ length: 12 }, (_, i) => monthSummary(txs.rows, fixedT.rows, year, i + 1)),
    [txs.rows, fixedT.rows, year]
  );
  const yearTotal = useMemo(() => yearSeries.reduce((a, s) => ({ income: a.income + s.income, expense: a.expense + s.expense }), { income: 0, expense: 0 }), [yearSeries]);

  /* ---------- Lịch ---------- */
  const dim = daysInMonth(year, month);
  const firstDow = (new Date(year, month - 1, 1).getDay() + 6) % 7; // Thứ Hai = 0
  const cells = [...Array(firstDow).fill(null), ...Array.from({ length: dim }, (_, i) => i + 1)];
  const selDate = selected.startsWith(`${year}-${pad2(month)}-`) ? selected : `${year}-${pad2(month)}-01`;
  const selDay = dayTotals(txs.rows, fixedT.rows, selDate);

  const gotoMonth = (m: number, y = year) => {
    setMonth(m); setYear(y);
    const today = todayStr();
    setSelected(today.startsWith(`${y}-${pad2(m)}-`) ? today : `${y}-${pad2(m)}-01`);
  };
  const stepMonth = (d: number) => {
    const dt = new Date(year, month - 1 + d, 1);
    gotoMonth(dt.getMonth() + 1, dt.getFullYear());
  };

  /* ---------- Báo cáo theo kỳ ---------- */
  const range = useMemo(() => {
    if (period === 'day') return { from: selDate, to: selDate, label: `Ngày ${formatDateVi(selDate)}` };
    if (period === 'week') { const w = startOfWeekStr(selDate); return { from: w, to: addDays(w, 6), label: `Tuần ${formatDateVi(w)} – ${formatDateVi(addDays(w, 6))}` }; }
    if (period === 'month') return { from: `${year}-${pad2(month)}-01`, to: `${year}-${pad2(month)}-${pad2(dim)}`, label: `Tháng ${month}/${year}` };
    return { from: `${year}-01-01`, to: `${year}-12-31`, label: `Năm ${year}` };
  }, [period, selDate, year, month, dim]);

  const rangeSum = useMemo(() => rangeSummary(txs.rows, fixedT.rows, range.from, range.to), [txs.rows, fixedT.rows, range]);

  const breakdown = useMemo(() => {
    const m = new Map<string, number>();
    txs.rows.filter((t) => t.kind === 'expense' && t.transaction_date >= range.from && t.transaction_date <= range.to)
      .forEach((t) => m.set(t.category_id || '', (m.get(t.category_id || '') || 0) + Number(t.amount)));
    for (let d = range.from; d <= range.to; d = addDays(d, 1)) {
      const [y, mo, dd] = d.split('-').map(Number);
      fixedT.rows.forEach((f) => { if (fixedApplies(f, y, mo) && fixedDayOf(f, y, mo) === dd) m.set(f.category_id || '', (m.get(f.category_id || '') || 0) + Number(f.amount)); });
    }
    return [...m.entries()].map(([id, value], i) => ({ id, label: catName(id || null), value, color: catColor(id || null, i) })).sort((a, b) => b.value - a.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [txs.rows, fixedT.rows, cats, range]);

  /* ---------- Giao dịch ---------- */
  const openTx = (t: FinanceTx | 'new') => {
    setTxForm(t === 'new' ? { ...EMPTY_TX, date: selDate } : { kind: t.kind, amount: String(t.amount), title: t.title, notes: t.notes || '', category_id: t.category_id || '', date: t.transaction_date });
    setTxModal(t);
  };

  const saveTx = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(txForm.amount));
    if (!amt || amt <= 0) return toast('Số tiền phải lớn hơn 0.', 'error');
    if (!txForm.date) return toast('Hãy chọn ngày.', 'error');
    const payload = {
      kind: txForm.kind, amount: amt, title: txForm.title.trim() || (txForm.kind === 'income' ? 'Thu nhập' : 'Chi tiêu'),
      notes: txForm.notes.trim() || null, category_id: txForm.category_id || null, transaction_date: txForm.date,
    };
    const ok = await run(async () => {
      if (txModal === 'new') await txs.add(payload as Partial<FinanceTx>);
      else if (txModal) await txs.update(txModal.id, payload as Partial<FinanceTx>);
      return true;
    }, txModal === 'new' ? 'Đã lưu giao dịch.' : 'Đã cập nhật giao dịch.');
    if (ok) {
      setTxModal(null);
      if (txForm.date.slice(0, 7) !== `${year}-${pad2(month)}`) setSelected(txForm.date);
    }
  };

  const delTx = async (t: FinanceTx) => {
    if (await confirm({ title: 'Xóa giao dịch?', message: `${t.title} · ${formatVnd(t.amount)}`, danger: true, confirmText: 'Xóa' })) run(() => txs.remove(t.id), 'Đã xóa giao dịch.');
  };

  /* ---------- Chi phí cố định ---------- */
  const openFixed = (f: FixedCost | 'new') => {
    setFixedForm(f === 'new' ? EMPTY_FIXED : { title: f.title, amount: String(f.amount), day_of_month: String(f.day_of_month), category_id: f.category_id || '', is_active: f.is_active });
    setFixedModal(f);
  };

  const saveFixed = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(fixedForm.amount));
    const day = Math.round(Number(fixedForm.day_of_month));
    if (!fixedForm.title.trim()) return;
    if (!amt || amt <= 0) return toast('Số tiền phải lớn hơn 0.', 'error');
    if (!day || day < 1 || day > 31) return toast('Ngày thanh toán phải từ 1 đến 31.', 'error');
    const payload = { title: fixedForm.title.trim(), amount: amt, day_of_month: day, category_id: fixedForm.category_id || null, is_active: fixedForm.is_active };
    const ok = await run(async () => {
      if (fixedModal === 'new') await fixedT.add(payload as Partial<FixedCost>);
      else if (fixedModal) await fixedT.update(fixedModal.id, payload as Partial<FixedCost>);
      return true;
    }, 'Đã lưu khoản cố định.');
    if (ok) setFixedModal(null);
  };

  const delFixed = async (f: FixedCost) => {
    if (await confirm({ title: 'Xóa khoản cố định?', message: `“${f.title}” sẽ không còn được tính vào các tháng. Nếu chỉ tạm dừng, hãy tắt trạng thái hoạt động.`, danger: true, confirmText: 'Xóa' })) run(() => fixedT.remove(f.id), 'Đã xóa.');
  };

  /* ---------- Danh mục ---------- */
  const seedCategories = () =>
    run(async () => {
      if (!supabase || !user) throw new Error('Chưa đăng nhập.');
      const { error } = await supabase.from('finance_categories').insert(DEFAULT_CATEGORIES.map((c) => ({ ...c, user_id: user.id })));
      if (error) throw new Error(friendlyError(error));
      await catsT.reload();
    }, 'Đã tạo danh mục mặc định.');

  const openCat = (c: FinanceCategory | 'new') => {
    setCatForm(c === 'new' ? EMPTY_CAT : { name: c.name, kind: c.kind, color: c.color || '#829A91' });
    setCatModal(c);
  };

  const saveCat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catForm.name.trim()) return;
    const payload = { name: catForm.name.trim(), kind: catForm.kind, color: catForm.color };
    const ok = await run(async () => {
      if (catModal === 'new') await catsT.add(payload as Partial<FinanceCategory>);
      else if (catModal) await catsT.update(catModal.id, payload as Partial<FinanceCategory>);
      return true;
    }, 'Đã lưu danh mục.');
    if (ok) setCatModal(null);
  };

  const delCat = async (c: FinanceCategory) => {
    if (await confirm({ title: 'Xóa danh mục?', message: `Các giao dịch thuộc “${c.name}” sẽ trở thành “Chưa phân loại”.`, danger: true, confirmText: 'Xóa' })) {
      await run(async () => { await catsT.remove(c.id); await txs.reload(); await fixedT.reload(); }, 'Đã xóa danh mục.');
    }
  };

  const exportCsv = () => {
    const rows = txs.rows.filter((t) => t.transaction_date.startsWith(`${year}-`)).map((t) => ({
      ngay: t.transaction_date, loai: t.kind === 'income' ? 'Thu' : 'Chi', so_tien: t.amount, noi_dung: t.title, danh_muc: catName(t.category_id), ghi_chu: t.notes || '',
    }));
    if (!rows.length) return toast(`Chưa có giao dịch nào trong năm ${year}.`, 'info');
    downloadFile(`giao-dich-${year}.csv`, toCsv(rows), 'text/csv');
  };

  const delta = (cur: number, prev: number, goodWhenUp: boolean) => {
    if (!prev) return undefined;
    const pct = Math.round(((cur - prev) / Math.abs(prev)) * 100);
    return <span className={(pct >= 0) === goodWhenUp ? '' : 'text-cinnabar'}>{pct >= 0 ? '▲' : '▼'} {Math.abs(pct)}% so với tháng trước</span>;
  };

  const err = txs.error || fixedT.error || catsT.error;
  const loading = txs.loading || fixedT.loading || catsT.loading;
  const txCats = cats.filter((c) => c.kind === txForm.kind);
  const fixedCats = cats.filter((c) => c.kind === 'expense');
  const activeFixedTotal = fixedT.rows.filter((f) => f.is_active).reduce((s, f) => s + Number(f.amount), 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tài chính"
        subtitle="Theo dõi thu chi, chi phí cố định và báo cáo theo ngày, tuần, tháng, năm"
        actions={
          <>
            <button className="btn-soft" onClick={exportCsv}><Download className="h-4 w-4" /> Xuất CSV {year}</button>
            <button className="btn-primary" onClick={() => openTx('new')}><Plus className="h-4 w-4" /> Thêm giao dịch</button>
          </>
        }
      />
      {err && <ErrorBanner message={err} onRetry={() => { txs.reload(); fixedT.reload(); catsT.reload(); }} />}

      {/* Chọn năm / tháng */}
      <Card className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <button className="icon-btn border border-gold/50" onClick={() => stepMonth(-1)} aria-label="Tháng trước"><ChevronLeft className="h-4 w-4" /></button>
          <div className="min-w-[9rem] text-center font-serif text-xl font-bold">Tháng {month} · {year}</div>
          <button className="icon-btn border border-gold/50" onClick={() => stepMonth(1)} aria-label="Tháng sau"><ChevronRight className="h-4 w-4" /></button>
          <button className="btn-soft btn-sm ml-1" onClick={() => gotoMonth(now.getMonth() + 1, now.getFullYear())}>Hôm nay</button>
        </div>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="12 tháng">
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
            <button key={m} role="tab" aria-selected={month === m} onClick={() => gotoMonth(m)}
              className={cn('chip', month === m ? 'chip-on' : 'chip-off')}>T{m}</button>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label={`Thu nhập tháng ${month}`} value={`+${formatVnd(sum.income)}`} tone="good" hint={delta(sum.income, prevSum.income, true)} />
        <StatCard label="Chi tiêu hằng ngày" value={`-${formatVnd(sum.variable)}`} hint={delta(sum.variable, prevSum.variable, false)} />
        <StatCard label="Chi phí cố định" value={`-${formatVnd(sum.fixed)}`} />
        <StatCard label="Số dư tháng" value={formatVnd(sum.balance)} tone={sum.balance < 0 ? 'bad' : 'good'} hint={`Tổng chi ${formatVnd(sum.expense)}`} />
      </div>

      <Segmented<Tab> value={tab} onChange={setTab} options={[
        { value: 'calendar', label: 'Lịch thu chi' }, { value: 'report', label: 'Báo cáo' }, { value: 'fixed', label: 'Chi phí cố định' }, { value: 'categories', label: 'Danh mục' },
      ]} />

      {loading ? <LoadingBlock /> : null}

      {/* ===== LỊCH ===== */}
      {!loading && tab === 'calendar' && (
        <div className="grid gap-4 lg:grid-cols-5">
          <Card className="p-4 sm:p-5 lg:col-span-3">
            <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-wood/60">
              {WEEKDAYS_SHORT.map((d) => <div key={d}>{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {cells.map((day, idx) => {
                if (day === null) return <div key={`b${idx}`} />;
                const ds = `${year}-${pad2(month)}-${pad2(day)}`;
                const t = dayTotals(txs.rows, fixedT.rows, ds);
                const isSel = ds === selDate, isToday = ds === todayStr();
                return (
                  <button key={ds} onClick={() => setSelected(ds)} aria-label={`Ngày ${day}`} aria-pressed={isSel}
                    className={cn('flex min-h-[64px] flex-col justify-between rounded-xl border p-1.5 text-left transition sm:min-h-[78px] sm:p-2',
                      isSel ? 'border-mountain bg-parchment ring-2 ring-mountain/60' : 'border-gold/40 bg-ivory/75 hover:bg-parchment/55')}>
                    <span className={cn('text-xs font-bold', isToday && 'inline-flex h-5 w-5 items-center justify-center rounded-full bg-mountain text-ivory')}>{day}</span>
                    <span className="space-y-0.5 text-[10px] font-semibold leading-tight sm:text-[11px]">
                      {t.income > 0 && <span className="block truncate text-mountain-dark">+{formatVndShort(t.income)}</span>}
                      {t.expense > 0 && <span className="block truncate text-cinnabar">-{formatVndShort(t.expense)}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-wood/60">Tháng {month}/{year} có {dim} ngày. Số hiển thị đã gồm các khoản cố định đến hạn trong ngày.</p>
          </Card>

          <Card className="space-y-3 p-5 lg:col-span-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="heading-serif text-lg">Ngày {formatDateVi(selDate)}</h3>
                <p className="text-xs text-wood/65">Thu {formatVnd(selDay.income)} · Chi {formatVnd(selDay.expense)}</p>
              </div>
              <button className="btn-primary btn-sm" onClick={() => openTx('new')}><Plus className="h-3.5 w-3.5" /> Thêm</button>
            </div>
            {selDay.txs.length === 0 && selDay.fixed.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gold/50 p-5 text-center text-sm text-wood/60">Chưa có giao dịch trong ngày này.</p>
            ) : (
              <ul className="divide-y divide-gold/25">
                {selDay.fixed.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0"><p className="truncate text-sm font-semibold">{f.title}</p><Badge tone="wood">Cố định</Badge></div>
                    <span className="shrink-0 text-sm font-bold text-cinnabar">-{formatVnd(f.amount)}</span>
                  </li>
                ))}
                {selDay.txs.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{t.title}</p>
                      <p className="truncate text-[11px] text-wood/60">{catName(t.category_id)}{t.notes ? ` · ${t.notes}` : ''}</p>
                    </div>
                    <div className="flex shrink-0 items-center">
                      <span className={cn('mr-1 text-sm font-bold', t.kind === 'income' ? 'text-mountain-dark' : 'text-cinnabar')}>{t.kind === 'income' ? '+' : '-'}{formatVnd(t.amount)}</span>
                      <button className="icon-btn" onClick={() => openTx(t)} aria-label="Sửa"><Pencil className="h-4 w-4" /></button>
                      <button className="icon-btn" onClick={() => delTx(t)} aria-label="Xóa"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {/* ===== BÁO CÁO ===== */}
      {!loading && tab === 'report' && (
        <div className="space-y-4">
          <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
            <Segmented<Period> value={period} onChange={setPeriod} options={[{ value: 'day', label: 'Ngày' }, { value: 'week', label: 'Tuần' }, { value: 'month', label: 'Tháng' }, { value: 'year', label: 'Năm' }]} />
            <p className="text-sm font-semibold">{range.label}</p>
          </Card>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard label="Tổng thu nhập" value={formatVnd(rangeSum.income)} tone="good" />
            <StatCard label="Tổng chi tiêu" value={formatVnd(rangeSum.expense)} hint={`Cố định ${formatVnd(rangeSum.fixed)}`} />
            <StatCard label="Số dư" value={formatVnd(rangeSum.balance)} tone={rangeSum.balance < 0 ? 'bad' : 'good'} />
            <StatCard label="Tỷ lệ tiết kiệm" value={rangeSum.income > 0 ? `${Math.round((rangeSum.balance / rangeSum.income) * 100)}%` : '—'} hint="Số dư / thu nhập" />
          </div>

          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="space-y-3 p-5 lg:col-span-3">
              <h3 className="heading-serif text-lg">So sánh 12 tháng · {year}</h3>
              <BarChart labels={yearSeries.map((_, i) => `T${i + 1}`)} format={formatVndShort}
                series={[{ name: 'Thu', color: '#829A91', values: yearSeries.map((s) => s.income) }, { name: 'Chi', color: '#C6A66B', values: yearSeries.map((s) => s.expense) }]} />
              <div className="flex flex-wrap gap-4 text-xs text-wood/70">
                <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-mountain" /> Thu nhập</span>
                <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-gold" /> Chi tiêu</span>
                <span className="ml-auto font-semibold">Cả năm: thu {formatVnd(yearTotal.income)} · chi {formatVnd(yearTotal.expense)}</span>
              </div>
            </Card>

            <Card className="space-y-3 p-5 lg:col-span-2">
              <h3 className="heading-serif text-lg">Cơ cấu chi tiêu</h3>
              {breakdown.length === 0 ? <p className="py-6 text-center text-sm text-wood/60">Chưa có chi tiêu trong kỳ này.</p> : (
                <div className="flex flex-col items-center gap-3">
                  <Donut segments={breakdown} centerValue={formatVndShort(rangeSum.expense)} centerLabel="tổng chi" />
                  <ul className="w-full space-y-1.5">
                    {breakdown.slice(0, 8).map((b) => (
                      <li key={b.id || 'none'} className="flex items-center gap-2 text-xs">
                        <i className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: b.color }} />
                        <span className="min-w-0 flex-1 truncate">{b.label}</span>
                        <span className="font-semibold">{formatVnd(b.value)}</span>
                        <span className="w-9 text-right text-wood/60">{Math.round((b.value / Math.max(1, breakdown.reduce((s, x) => s + x.value, 0))) * 100)}%</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          </div>

          <Card className="overflow-x-auto p-5">
            <h3 className="heading-serif mb-3 text-lg">Bảng so sánh các tháng · {year}</h3>
            <table className="w-full min-w-[560px] text-sm">
              <thead><tr className="border-b border-gold/40 text-left text-xs text-wood/70"><th className="py-2">Tháng</th><th>Thu nhập</th><th>Chi tiêu</th><th>Số dư</th><th>Chi so với tháng trước</th></tr></thead>
              <tbody>
                {yearSeries.map((s, i) => {
                  const prev = i === 0 ? monthSummary(txs.rows, fixedT.rows, year - 1, 12) : yearSeries[i - 1];
                  const pct = prev.expense ? Math.round(((s.expense - prev.expense) / prev.expense) * 100) : null;
                  return (
                    <tr key={i} className={cn('cursor-pointer border-b border-gold/20 last:border-0 hover:bg-parchment/40', month === i + 1 && 'bg-parchment/60 font-semibold')} onClick={() => gotoMonth(i + 1)}>
                      <td className="py-2">Tháng {i + 1}</td><td>{formatVnd(s.income)}</td><td>{formatVnd(s.expense)}</td>
                      <td className={s.balance < 0 ? 'text-cinnabar' : ''}>{formatVnd(s.balance)}</td>
                      <td>{pct === null ? '—' : <span className={pct > 0 ? 'text-cinnabar' : 'text-mountain-dark'}>{pct > 0 ? '▲' : '▼'} {Math.abs(pct)}%</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* ===== CHI PHÍ CỐ ĐỊNH ===== */}
      {!loading && tab === 'fixed' && (
        <div className="space-y-4">
          <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="text-sm">Tổng khoản cố định đang hoạt động: <b>{formatVnd(activeFixedTotal)}</b> / tháng</p>
            <button className="btn-primary" onClick={() => openFixed('new')}><Plus className="h-4 w-4" /> Thêm khoản cố định</button>
          </Card>
          {fixedT.rows.length === 0 ? (
            <EmptyState icon={<Repeat className="h-8 w-8" />} title="Chưa có khoản cố định" hint="Thêm tiền thuê nhà, điện, nước, internet… Chúng sẽ tự động tính vào chi tiêu mỗi tháng từ tháng bạn tạo." />
          ) : (
            <Card className="divide-y divide-gold/25">
              {fixedT.rows.map((f) => (
                <div key={f.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className={cn('min-w-0', !f.is_active && 'opacity-55')}>
                    <p className="text-sm font-semibold">{f.title} {!f.is_active && <Badge tone="wood">Tạm dừng</Badge>}</p>
                    <p className="text-xs text-wood/65">Thanh toán ngày {f.day_of_month} hằng tháng · {catName(f.category_id)}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="mr-2 font-bold">{formatVnd(f.amount)}</span>
                    <button className="btn-soft btn-sm" disabled={busy} onClick={() => run(() => fixedT.update(f.id, { is_active: !f.is_active } as Partial<FixedCost>))}>{f.is_active ? 'Tạm dừng' : 'Bật lại'}</button>
                    <button className="icon-btn" onClick={() => openFixed(f)} aria-label="Sửa"><Pencil className="h-4 w-4" /></button>
                    <button className="icon-btn" onClick={() => delFixed(f)} aria-label="Xóa"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              ))}
            </Card>
          )}
          <p className="text-xs text-wood/60">Khoản cố định được tính từ tháng tạo trở đi. Tháng ngắn hơn ngày thanh toán (ví dụ ngày 31 trong tháng 2) sẽ tính vào ngày cuối tháng.</p>
        </div>
      )}

      {/* ===== DANH MỤC ===== */}
      {!loading && tab === 'categories' && (
        <div className="space-y-4">
          <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="text-sm text-wood/80">Danh mục giúp thống kê cơ cấu thu chi.</p>
            <div className="flex gap-2">
              {cats.length === 0 && <button className="btn-soft" disabled={busy} onClick={seedCategories}>{busy ? <Spinner /> : <Tags className="h-4 w-4" />} Tạo danh mục mặc định</button>}
              <button className="btn-primary" onClick={() => openCat('new')}><Plus className="h-4 w-4" /> Danh mục mới</button>
            </div>
          </Card>
          {cats.length === 0 ? (
            <EmptyState icon={<Wallet className="h-8 w-8" />} title="Chưa có danh mục" hint="Bấm “Tạo danh mục mặc định” để có sẵn Ăn uống, Đi lại, Nhà ở, Lương… hoặc tự tạo theo ý bạn." />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {(['expense', 'income'] as TxKind[]).map((k) => (
                <Card key={k} className="p-4">
                  <h3 className="heading-serif mb-2 text-lg">{k === 'expense' ? 'Chi tiêu' : 'Thu nhập'}</h3>
                  <ul className="divide-y divide-gold/25">
                    {cats.filter((c) => c.kind === k).map((c) => (
                      <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                        <span className="flex items-center gap-2 text-sm font-semibold"><i className="h-3 w-3 rounded-full" style={{ background: c.color || '#829A91' }} />{c.name}</span>
                        <span className="flex"><button className="icon-btn" onClick={() => openCat(c)} aria-label="Sửa"><Pencil className="h-4 w-4" /></button><button className="icon-btn" onClick={() => delCat(c)} aria-label="Xóa"><Trash2 className="h-4 w-4" /></button></span>
                      </li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===== Modal giao dịch ===== */}
      <Modal open={!!txModal} onClose={() => setTxModal(null)} title={txModal === 'new' ? 'Thêm giao dịch' : 'Sửa giao dịch'} size="md">
        <form onSubmit={saveTx} className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Segmented<TxKind> value={txForm.kind} onChange={(k) => setTxForm({ ...txForm, kind: k, category_id: '' })} options={[{ value: 'expense', label: 'Chi tiêu' }, { value: 'income', label: 'Thu nhập' }]} />
          </div>
          <Field label="Số tiền (đ) *"><input type="number" min={1} step={1} inputMode="numeric" required autoFocus className="field" value={txForm.amount} onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })} /></Field>
          <Field label="Ngày *"><input type="date" required className="field" value={txForm.date} onChange={(e) => setTxForm({ ...txForm, date: e.target.value })} /></Field>
          <Field label="Nội dung" className="sm:col-span-2"><input className="field" value={txForm.title} onChange={(e) => setTxForm({ ...txForm, title: e.target.value })} placeholder="Ăn trưa, tiền xăng, lương tháng…" /></Field>
          <Field label="Danh mục" className="sm:col-span-2" hint={txCats.length ? undefined : 'Chưa có danh mục — tạo ở thẻ “Danh mục”.'}>
            <select className="field" value={txForm.category_id} onChange={(e) => setTxForm({ ...txForm, category_id: e.target.value })}>
              <option value="">Chưa phân loại</option>
              {txCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Ghi chú" className="sm:col-span-2"><input className="field" value={txForm.notes} onChange={(e) => setTxForm({ ...txForm, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-soft" onClick={() => setTxModal(null)}>Hủy</button><button className="btn-primary" disabled={busy}>{busy && <Spinner />} Lưu</button></div>
        </form>
      </Modal>

      {/* ===== Modal chi phí cố định ===== */}
      <Modal open={!!fixedModal} onClose={() => setFixedModal(null)} title={fixedModal === 'new' ? 'Thêm khoản cố định' : 'Sửa khoản cố định'} size="sm">
        <form onSubmit={saveFixed} className="space-y-3">
          <Field label="Tên khoản *"><input className="field" required autoFocus placeholder="Tiền thuê nhà, điện, nước, internet…" value={fixedForm.title} onChange={(e) => setFixedForm({ ...fixedForm, title: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Số tiền (đ) *"><input type="number" min={1} inputMode="numeric" required className="field" value={fixedForm.amount} onChange={(e) => setFixedForm({ ...fixedForm, amount: e.target.value })} /></Field>
            <Field label="Ngày thanh toán *"><input type="number" min={1} max={31} required className="field" value={fixedForm.day_of_month} onChange={(e) => setFixedForm({ ...fixedForm, day_of_month: e.target.value })} /></Field>
          </div>
          <Field label="Danh mục">
            <select className="field" value={fixedForm.category_id} onChange={(e) => setFixedForm({ ...fixedForm, category_id: e.target.value })}>
              <option value="">Chưa phân loại</option>
              {fixedCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="accent-mountain" checked={fixedForm.is_active} onChange={(e) => setFixedForm({ ...fixedForm, is_active: e.target.checked })} /> Đang hoạt động</label>
          <div className="flex justify-end gap-2"><button type="button" className="btn-soft" onClick={() => setFixedModal(null)}>Hủy</button><button className="btn-primary" disabled={busy}>{busy && <Spinner />} Lưu</button></div>
        </form>
      </Modal>

      {/* ===== Modal danh mục ===== */}
      <Modal open={!!catModal} onClose={() => setCatModal(null)} title={catModal === 'new' ? 'Danh mục mới' : 'Sửa danh mục'} size="sm">
        <form onSubmit={saveCat} className="space-y-3">
          <Field label="Tên danh mục *"><input className="field" required autoFocus value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} /></Field>
          <Field label="Loại">
            <Segmented<TxKind> value={catForm.kind} onChange={(k) => setCatForm({ ...catForm, kind: k })} options={[{ value: 'expense', label: 'Chi tiêu' }, { value: 'income', label: 'Thu nhập' }]} />
          </Field>
          <Field label="Màu">
            <div className="flex flex-wrap gap-2">
              {CHART_COLORS.map((c) => (
                <button type="button" key={c} aria-label={`Màu ${c}`} aria-pressed={catForm.color === c} onClick={() => setCatForm({ ...catForm, color: c })}
                  className={cn('h-7 w-7 rounded-full border-2', catForm.color === c ? 'scale-110 border-wood' : 'border-transparent')} style={{ background: c }} />
              ))}
            </div>
          </Field>
          <div className="flex justify-end gap-2"><button type="button" className="btn-soft" onClick={() => setCatModal(null)}>Hủy</button><button className="btn-primary" disabled={busy}>{busy && <Spinner />} Lưu</button></div>
        </form>
      </Modal>
    </div>
  );
}
