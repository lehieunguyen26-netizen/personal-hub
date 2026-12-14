export const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export const pad2 = (n: number) => String(n).padStart(2, '0');

/** YYYY-MM-DD theo GIỜ ĐỊA PHƯƠNG (không dùng toISOString vì sẽ lệch múi giờ Việt Nam). */
export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
export const todayStr = () => toDateStr(new Date());

export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(s: string, n: number): string {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

/** m: 1..12 */
export const daysInMonth = (y: number, m: number) => new Date(y, m, 0).getDate();

/** Thứ Hai đầu tuần */
export function startOfWeekStr(s: string): string {
  const d = parseDate(s);
  const dow = (d.getDay() + 6) % 7; // 0 = Thứ Hai
  d.setDate(d.getDate() - dow);
  return toDateStr(d);
}

export const WEEKDAYS_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const WEEKDAYS_LONG = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

export function formatLongDateVi(d: Date = new Date()): string {
  return `${WEEKDAYS_LONG[d.getDay()]}, ${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function formatDateVi(s: string | null | undefined): string {
  if (!s) return '';
  const [y, m, d] = s.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

export function formatDateTimeVi(iso: string): string {
  const d = new Date(iso);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export const formatVnd = (n: number | null | undefined) => `${Math.round(Number(n || 0)).toLocaleString('vi-VN')} đ`;

export function formatVndShort(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1).replace('.', ',')} tỷ`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1).replace('.', ',')} tr`;
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}k`;
  return `${sign}${abs}`;
}

export const formatNumber = (n: number | null | undefined) => Number(n || 0).toLocaleString('vi-VN');

export function greetingByHour(h = new Date().getHours()): string {
  if (h < 5) return 'Khuya rồi';
  if (h < 11) return 'Chào buổi sáng';
  if (h < 14) return 'Chào buổi trưa';
  if (h < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

/** due_at lưu dạng timestamptz. Quy ước: 00:00 giờ địa phương = "cả ngày" (không đặt giờ). */
export function isoToParts(iso: string | null): { date: string; time: string } {
  if (!iso) return { date: '', time: '' };
  const d = new Date(iso);
  const time = d.getHours() === 0 && d.getMinutes() === 0 ? '' : `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  return { date: toDateStr(d), time };
}

export function partsToIso(date: string, time: string): string | null {
  if (!date) return null;
  return new Date(`${date}T${time || '00:00'}:00`).toISOString();
}

export function parseTags(input: string): string[] {
  return Array.from(
    new Set(
      input
        .split(/[,\n#]/)
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
    )
  ).slice(0, 12);
}

export function numOrNull(v: string): number | null {
  const t = v.trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function friendlyError(err: unknown): string {
  const msg = (err as { message?: string })?.message || String(err || '');
  if (/Invalid login credentials/i.test(msg)) return 'Email hoặc mật khẩu chưa đúng.';
  if (/Email not confirmed/i.test(msg)) return 'Email chưa được xác nhận. Hãy mở email xác nhận từ Supabase.';
  if (/User already registered/i.test(msg)) return 'Email này đã được đăng ký.';
  if (/Password should be at least/i.test(msg)) return 'Mật khẩu cần tối thiểu 6 ký tự.';
  if (/rate limit/i.test(msg)) return 'Thao tác quá nhanh, vui lòng thử lại sau ít phút.';
  if (/Failed to fetch|NetworkError|network/i.test(msg)) return 'Không kết nối được máy chủ. Kiểm tra mạng và thử lại.';
  if (/row-level security/i.test(msg)) return 'Bị chặn bởi quyền truy cập (RLS). Hãy chạy file supabase-migration-v1.sql.';
  if (/relation .* does not exist|Could not find the table/i.test(msg)) return 'Bảng dữ liệu chưa tồn tại. Hãy chạy file SQL trong Supabase.';
  if (/column .* does not exist|Could not find the .* column/i.test(msg)) return 'Thiếu cột dữ liệu. Hãy chạy file supabase-migration-v1.sql.';
  return msg || 'Đã có lỗi xảy ra.';
}

export function downloadFile(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : Array.isArray(v) ? v.join('|') : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '﻿' + [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
}

/** Chỉ cho phép liên kết http/https (chặn javascript: và các giao thức nguy hiểm). */
export function safeUrl(s: string | null | undefined): string | null {
  if (!s) return null;
  const t = s.trim();
  if (!t) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}
