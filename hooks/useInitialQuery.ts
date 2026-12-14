'use client';
import { useEffect, useState } from 'react';

/** Đọc ?q=... trên URL một lần để điền sẵn ô tìm kiếm (dùng cho tìm kiếm toàn cục). */
export function useInitialQuery(): string {
  const [q, setQ] = useState('');
  useEffect(() => {
    setQ(new URLSearchParams(window.location.search).get('q') || '');
  }, []);
  return q;
}
