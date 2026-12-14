'use client';

import React from 'react';
import { Loader2, Star } from 'lucide-react';
import { cn } from '@/lib/utils';

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="heading-serif text-2xl sm:text-3xl">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-wood/70">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ className, children, hover, ...rest }: React.HTMLAttributes<HTMLDivElement> & { hover?: boolean }) {
  return (
    <div className={cn('card', hover && 'card-hover', className)} {...rest}>
      {children}
    </div>
  );
}

export function StatCard({
  label, value, hint, tone = 'default', icon,
}: { label: string; value: React.ReactNode; hint?: React.ReactNode; tone?: 'default' | 'good' | 'bad'; icon?: React.ReactNode }) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-wood/70">{label}</p>
        {icon && <span className="text-mountain">{icon}</span>}
      </div>
      <p className={cn('mt-1 font-serif text-2xl font-bold leading-tight', tone === 'good' ? 'text-mountain-dark' : tone === 'bad' ? 'text-cinnabar' : 'text-wood')}>
        {value}
      </p>
      {hint && <p className="mt-1 text-[11px] text-mountain-dark">{hint}</p>}
    </Card>
  );
}

export function Field({ label, children, hint, className }: { label?: string; children: React.ReactNode; hint?: string; className?: string }) {
  return (
    <div className={className}>
      {label && <label className="label">{label}</label>}
      {children}
      {hint && <p className="mt-1 text-[11px] text-wood/55">{hint}</p>}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('h-4 w-4 animate-spin', className)} />;
}

export function LoadingBlock({ text = 'Đang tải dữ liệu…' }: { text?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-wood/60">
      <Spinner /> {text}
    </div>
  );
}

export function EmptyState({ icon, title, hint, action }: { icon?: React.ReactNode; title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gold/60 bg-ivory/50 px-6 py-10 text-center">
      {icon && <div className="mb-3 text-mountain">{icon}</div>}
      <p className="font-serif text-lg font-bold text-wood">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-sm text-wood/65">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cinnabar/40 bg-cinnabar/10 px-4 py-3 text-sm text-cinnabar">
      <span>{message}</span>
      {onRetry && <button className="btn-soft btn-sm" onClick={onRetry}>Thử lại</button>}
    </div>
  );
}

export function Chip({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={cn('chip', active ? 'chip-on' : 'chip-off')} aria-pressed={active}>
      {children}
    </button>
  );
}

export function Badge({ children, tone = 'gold' }: { children: React.ReactNode; tone?: 'gold' | 'jade' | 'red' | 'wood' }) {
  const tones = {
    gold: 'bg-parchment text-wood border-gold/50',
    jade: 'bg-jade/50 text-wood border-mountain/40',
    red: 'bg-cinnabar/10 text-cinnabar border-cinnabar/40',
    wood: 'bg-wood/10 text-wood border-wood/30',
  };
  return <span className={cn('badge', tones[tone])}>{children}</span>;
}

export function Stars({ value, onChange, size = 16 }: { value: number | null; onChange?: (v: number) => void; size?: number }) {
  const v = value || 0;
  return (
    <span className="inline-flex items-center gap-0.5" role={onChange ? 'radiogroup' : undefined} aria-label={`Đánh giá ${v} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const filled = v >= i;
        const el = <Star width={size} height={size} className={filled ? 'fill-gold text-gold' : 'text-gold/50'} />;
        return onChange ? (
          <button key={i} type="button" onClick={() => onChange(v === i ? 0 : i)} aria-label={`${i} sao`} className="rounded p-0.5 hover:scale-110 transition">
            {el}
          </button>
        ) : (
          <span key={i}>{el}</span>
        );
      })}
    </span>
  );
}

export function ProgressBar({ value, max, tone = 'mountain' }: { value: number; max: number; tone?: 'mountain' | 'gold' }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-parchment" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn('h-full rounded-full transition-all', tone === 'gold' ? 'bg-gold' : 'bg-mountain')} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Segmented<T extends string>({
  value, onChange, options,
}: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="inline-flex rounded-xl border border-gold/50 bg-ivory/80 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn('rounded-lg px-3 py-1.5 text-xs font-semibold transition', value === o.value ? 'bg-mountain text-ivory shadow-sm' : 'text-wood hover:bg-parchment/70')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder = 'Tìm kiếm…' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <input type="search" className="field sm:max-w-xs" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
      <span>
        <span className="block text-sm font-semibold text-wood">{label}</span>
        {hint && <span className="block text-xs text-wood/60">{hint}</span>}
      </span>
      <span className="relative inline-flex shrink-0">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-6 w-11 rounded-full bg-parchment ring-1 ring-gold/50 transition peer-checked:bg-mountain peer-focus-visible:ring-2 peer-focus-visible:ring-mountain/60" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-ivory shadow transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
