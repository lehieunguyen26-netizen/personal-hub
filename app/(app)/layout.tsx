'use client';

import React from 'react';
import { useProfile } from '@/components/providers/ProfileProvider';
import { AppShell } from '@/components/layout/AppShell';
import { SetupNeeded } from '@/components/layout/SetupNeeded';
import { Spinner } from '@/components/ui';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { configured, loading, loadError } = useProfile();

  if (!configured) return <SetupNeeded />;
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-sm text-wood/70">
        <Spinner /> Đang mở thư phòng…
      </div>
    );
  }
  if (loadError) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <div className="card max-w-md space-y-3 p-6 text-sm">
          <h1 className="heading-serif text-2xl">Chưa đọc được dữ liệu</h1>
          <p>{loadError}</p>
          <p>Hãy chạy file <b>supabase-migration-v2.sql</b> trong Supabase → SQL Editor, rồi tải lại trang. Dữ liệu cũ của bạn không bị mất.</p>
        </div>
      </main>
    );
  }
  return <AppShell>{children}</AppShell>;
}
