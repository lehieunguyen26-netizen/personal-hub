'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/AuthProvider';
import { AppShell } from '@/components/layout/AppShell';
import { SetupNeeded } from '@/components/layout/SetupNeeded';
import { Spinner } from '@/components/ui';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { configured, loading, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (configured && !loading && !user) router.replace('/login');
  }, [configured, loading, user, router]);

  if (!configured) return <SetupNeeded />;
  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-sm text-wood/70">
        <Spinner /> Đang mở thư phòng…
      </div>
    );
  }
  return <AppShell>{children}</AppShell>;
}
