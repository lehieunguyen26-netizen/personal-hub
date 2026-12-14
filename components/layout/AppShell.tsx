'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, Menu, Plus, Search, X } from 'lucide-react';
import { NAV_ITEMS } from '@/lib/nav';
import { useAuth } from '@/components/providers/AuthProvider';
import { CommandPalette } from './CommandPalette';
import { QuickAdd } from './QuickAdd';
import { useTaskAlerts } from '@/hooks/useTaskAlerts';
import { cn } from '@/lib/utils';

export function Avatar({ name, url, size = 36 }: { name?: string | null; url?: string | null; size?: number }) {
  const initial = (name || '?').trim().charAt(0).toUpperCase();
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" width={size} height={size} className="rounded-full border border-gold/60 object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="inline-flex items-center justify-center rounded-full border border-gold/60 bg-jade font-serif font-bold text-wood-dark" style={{ width: size, height: size, fontSize: size * 0.45 }}>
      {initial}
    </span>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { profile, user, signOut } = useAuth();
  const [menu, setMenu] = useState(false);
  const [palette, setPalette] = useState(false);
  const [quick, setQuick] = useState(false);
  const alerts = useTaskAlerts();

  useEffect(() => setMenu(false), [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((p) => !p);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const name = profile?.display_name || user?.email?.split('@')[0] || 'Bạn';
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
  const badge = alerts.overdue + alerts.today;

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="mb-4 border-b border-gold/40 pb-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-gold/45 bg-parchment/70 px-2.5 py-1 text-[11px] font-medium text-wood">
          <span className="h-2 w-2 rounded-full bg-mountain" /> Sơn Thủy Thư Phòng
        </div>
        <h1 className="heading-serif mt-2 text-2xl tracking-wide">PERSONAL HUB</h1>
        <p className="mt-0.5 text-xs text-wood/70">An nhiên giữa núi non · Quản lý trọn vẹn</p>
      </div>

      <nav className="space-y-1" aria-label="Điều hướng chính">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition',
                active ? 'border-wood/15 bg-mountain text-ivory shadow-sm' : 'border-transparent text-wood hover:border-gold/35 hover:bg-parchment/65'
              )}
            >
              <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-ivory' : 'text-mountain')} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{item.label}</span>
                <span className={cn('block truncate text-[11px]', active ? 'text-ivory/85' : 'text-wood/60')}>{item.sub}</span>
              </span>
              {item.href === '/calendar' && badge > 0 && (
                <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-bold', alerts.overdue > 0 ? 'bg-cinnabar text-ivory' : 'bg-gold text-wood-dark')} title={`${alerts.overdue} quá hạn · ${alerts.today} hôm nay`}>
                  {badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto pt-5">
        <div className="flex items-center gap-3 rounded-xl border border-gold/45 bg-parchment/55 p-3">
          <Avatar name={name} url={profile?.avatar_url} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-wood">{name}</p>
            <p className="truncate text-[11px] text-wood/65">{user?.email}</p>
          </div>
          <button className="icon-btn" onClick={() => signOut()} aria-label="Đăng xuất" title="Đăng xuất">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:flex">
      {/* Sidebar cố định (máy tính) */}
      <aside className="glass no-print sticky top-0 hidden h-screen w-72 shrink-0 overflow-y-auto border-y-0 border-l-0 p-5 lg:block">{sidebar}</aside>

      {/* Thanh trên (điện thoại / máy tính bảng) */}
      <header className="glass no-print sticky top-0 z-30 flex items-center justify-between gap-2 border-x-0 border-t-0 px-4 py-2.5 lg:hidden">
        <div>
          <p className="heading-serif text-lg leading-none tracking-wide">PERSONAL HUB</p>
          <p className="text-[11px] text-mountain-dark">Sơn Thủy Thư Phòng</p>
        </div>
        <div className="flex items-center gap-1">
          <button className="icon-btn" onClick={() => setPalette(true)} aria-label="Tìm kiếm"><Search className="h-5 w-5" /></button>
          <button className="icon-btn" onClick={() => setMenu((v) => !v)} aria-label={menu ? 'Đóng menu' : 'Mở menu'}>
            {menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {menu && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-wood-dark/35" onClick={() => setMenu(false)} />
          <aside className="absolute inset-y-0 left-0 w-[19rem] max-w-[85vw] overflow-y-auto border-r border-gold/50 bg-ivory p-5 page-enter">{sidebar}</aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        {/* Thanh công cụ máy tính */}
        <div className="no-print hidden items-center justify-between gap-3 px-8 pt-6 lg:flex">
          <button
            onClick={() => setPalette(true)}
            className="glass flex w-full max-w-md items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-sm text-wood/60 transition hover:border-gold"
          >
            <Search className="h-4 w-4 text-mountain" />
            <span className="flex-1">Tìm kiếm toàn bộ dữ liệu…</span>
            <kbd className="rounded border border-gold/50 px-1.5 py-0.5 text-[10px]">Ctrl K</kbd>
          </button>
          <button className="btn-primary" onClick={() => setQuick(true)}><Plus className="h-4 w-4" /> Ghi nhanh</button>
        </div>

        <main className="page-enter mx-auto w-full max-w-6xl p-4 pb-24 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* Nút ghi nhanh (điện thoại) */}
      <button
        onClick={() => setQuick(true)}
        className="no-print fixed bottom-5 right-5 z-30 inline-flex h-14 w-14 items-center justify-center rounded-full bg-mountain text-ivory shadow-xl ring-4 ring-ivory/70 transition hover:bg-mountain-dark lg:hidden"
        aria-label="Ghi nhanh"
      >
        <Plus className="h-6 w-6" />
      </button>

      <CommandPalette open={palette} onClose={() => setPalette(false)} />
      <QuickAdd open={quick} onClose={() => setQuick(false)} />
    </div>
  );
}
