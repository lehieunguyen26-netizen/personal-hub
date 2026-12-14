import type { FinanceTx, FixedCost } from './types';
import { daysInMonth, pad2, toDateStr } from './utils';

/** Chỉ số tháng tuyệt đối để so sánh (y * 12 + m - 1), m: 1..12 */
export const monthIndex = (y: number, m: number) => y * 12 + (m - 1);

function createdMonthIndex(fc: FixedCost): number {
  const d = new Date(fc.created_at);
  return monthIndex(d.getFullYear(), d.getMonth() + 1);
}

/** Chi phí cố định được tính từ tháng tạo trở đi, khi đang bật. */
export function fixedApplies(fc: FixedCost, y: number, m: number): boolean {
  return fc.is_active && createdMonthIndex(fc) <= monthIndex(y, m);
}

export const fixedDayOf = (fc: FixedCost, y: number, m: number) => Math.min(fc.day_of_month, daysInMonth(y, m));

export interface Summary { income: number; variable: number; fixed: number; expense: number; balance: number }

const sum = (xs: { amount: number }[]) => xs.reduce((s, x) => s + Number(x.amount || 0), 0);

export function monthSummary(txs: FinanceTx[], fixed: FixedCost[], y: number, m: number): Summary {
  const prefix = `${y}-${pad2(m)}-`;
  const inMonth = txs.filter((t) => t.transaction_date.startsWith(prefix));
  const income = sum(inMonth.filter((t) => t.kind === 'income'));
  const variable = sum(inMonth.filter((t) => t.kind === 'expense'));
  const fx = sum(fixed.filter((f) => fixedApplies(f, y, m)));
  return { income, variable, fixed: fx, expense: variable + fx, balance: income - variable - fx };
}

export interface DayTotals { income: number; expense: number; txs: FinanceTx[]; fixed: FixedCost[] }

export function dayTotals(txs: FinanceTx[], fixed: FixedCost[], dateStr: string): DayTotals {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dayTx = txs.filter((t) => t.transaction_date === dateStr);
  const dayFixed = fixed.filter((f) => fixedApplies(f, y, m) && fixedDayOf(f, y, m) === d);
  return {
    income: sum(dayTx.filter((t) => t.kind === 'income')),
    expense: sum(dayTx.filter((t) => t.kind === 'expense')) + sum(dayFixed),
    txs: dayTx,
    fixed: dayFixed,
  };
}

/** Tổng hợp một khoảng ngày [from, to] (gồm cả hai đầu), tính cả chi phí cố định đến hạn trong khoảng. */
export function rangeSummary(txs: FinanceTx[], fixed: FixedCost[], from: string, to: string): Summary {
  let income = 0, variable = 0, fx = 0;
  for (const t of txs) {
    if (t.transaction_date < from || t.transaction_date > to) continue;
    if (t.kind === 'income') income += Number(t.amount);
    else variable += Number(t.amount);
  }
  const a = new Date(from + 'T00:00:00');
  const b = new Date(to + 'T00:00:00');
  for (let d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) {
    const y = d.getFullYear(), m = d.getMonth() + 1;
    for (const f of fixed) if (fixedApplies(f, y, m) && fixedDayOf(f, y, m) === d.getDate()) fx += Number(f.amount);
  }
  return { income, variable, fixed: fx, expense: variable + fx, balance: income - variable - fx };
}

export const DEFAULT_CATEGORIES: { name: string; kind: 'income' | 'expense'; color: string }[] = [
  { name: 'Ăn uống', kind: 'expense', color: '#B5523B' },
  { name: 'Đi lại', kind: 'expense', color: '#C6A66B' },
  { name: 'Nhà ở', kind: 'expense', color: '#78634B' },
  { name: 'Hóa đơn', kind: 'expense', color: '#5F7A70' },
  { name: 'Mua sắm', kind: 'expense', color: '#A98C52' },
  { name: 'Giải trí', kind: 'expense', color: '#829A91' },
  { name: 'Sức khỏe', kind: 'expense', color: '#B8CCC2' },
  { name: 'Học tập', kind: 'expense', color: '#8C7B64' },
  { name: 'Khác', kind: 'expense', color: '#9A8F7E' },
  { name: 'Lương', kind: 'income', color: '#5F7A70' },
  { name: 'Thưởng', kind: 'income', color: '#C6A66B' },
  { name: 'Thu nhập khác', kind: 'income', color: '#829A91' },
];

export { toDateStr };
