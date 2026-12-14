'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/providers/AuthProvider';
import { friendlyError } from '@/lib/utils';

export type TableName =
  | 'food_places' | 'ideas' | 'note_topics' | 'notes' | 'health_logs'
  | 'finance_categories' | 'finance_transactions' | 'fixed_costs' | 'tasks';

interface Options {
  order?: { column: string; ascending?: boolean };
  /** Hàm thêm điều kiện lọc vào truy vấn, ví dụ (q) => q.gte('log_date', '2026-01-01') */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  filter?: (q: any) => any;
  /** Khóa để tải lại khi bộ lọc đổi (ví dụ năm đang xem) */
  key?: string;
  limit?: number;
  enabled?: boolean;
}

/**
 * Đọc / thêm / sửa / xóa dữ liệu THẬT trên Supabase.
 * RLS ở máy chủ đảm bảo mỗi tài khoản chỉ thấy dữ liệu của chính mình;
 * user_id được gắn tự động khi thêm mới.
 */
export function useTable<T extends { id: string }>(table: TableName, opts: Options = {}) {
  const { user } = useAuth();
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const enabled = opts.enabled !== false;

  const reload = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true);
    const o = optsRef.current;
    let q = supabase.from(table).select('*');
    if (o.filter) q = o.filter(q);
    if (o.order) q = q.order(o.order.column, { ascending: o.order.ascending ?? false });
    q = q.limit(o.limit ?? 5000);
    const { data, error: err } = await q;
    if (err) setError(friendlyError(err));
    else {
      setError(null);
      setRows((data || []) as T[]);
    }
    setLoading(false);
  }, [table, user]);

  useEffect(() => {
    if (enabled) reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload, opts.key, enabled]);

  useEffect(() => {
    if (!enabled) return;
    const h = () => reload();
    window.addEventListener('ph:data-changed', h);
    return () => window.removeEventListener('ph:data-changed', h);
  }, [reload, enabled]);

  const add = useCallback(
    async (values: Partial<T> & Record<string, unknown>): Promise<T> => {
      if (!supabase || !user) throw new Error('Chưa đăng nhập.');
      const { data, error: err } = await supabase.from(table).insert({ ...values, user_id: user.id }).select('*').single();
      if (err) throw new Error(friendlyError(err));
      setRows((r) => [data as T, ...r]);
      return data as T;
    },
    [table, user]
  );

  const update = useCallback(
    async (id: string, patch: Partial<T> & Record<string, unknown>): Promise<T> => {
      if (!supabase || !user) throw new Error('Chưa đăng nhập.');
      const { data, error: err } = await supabase.from(table).update(patch as never).eq("id", id).select('*').single();
      if (err) throw new Error(friendlyError(err));
      setRows((r) => r.map((x) => (x.id === id ? (data as T) : x)));
      return data as T;
    },
    [table, user]
  );

  const remove = useCallback(
    async (id: string) => {
      if (!supabase || !user) throw new Error('Chưa đăng nhập.');
      const { error: err } = await supabase.from(table).delete().eq('id', id);
      if (err) throw new Error(friendlyError(err));
      setRows((r) => r.filter((x) => x.id !== id));
    },
    [table, user]
  );

  return { rows, loading, error, reload, add, update, remove, setRows };
}
