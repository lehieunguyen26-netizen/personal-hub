'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { TableName } from './useTable';

/** Đếm số dòng của một bảng (không tải nội dung). */
export function useCount(table: TableName) {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    if (!supabase) return;
    const load = () => supabase!.from(table).select('id', { count: 'exact', head: true }).then(({ count: c }) => setCount(c ?? 0));
    load();
    window.addEventListener('ph:data-changed', load);
    return () => window.removeEventListener('ph:data-changed', load);
  }, [table]);
  return count;
}
