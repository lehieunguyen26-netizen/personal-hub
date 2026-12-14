'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogIn, UserPlus, KeyRound } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { SetupNeeded } from '@/components/layout/SetupNeeded';
import { Field, Spinner } from '@/components/ui';
import { quoteOfTheDay } from '@/lib/quotes';

type Mode = 'login' | 'signup' | 'reset';

export default function LoginPage() {
  const { configured, loading, user, signIn, signUp, resetPassword } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const quote = quoteOfTheDay();

  useEffect(() => {
    if (!loading && user) router.replace('/');
  }, [loading, user, router]);

  if (!configured) return <SetupNeeded />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setInfo('');
    if (!email.trim()) return setError('Vui lòng nhập email.');
    if (mode !== 'reset' && password.length < 6) return setError('Mật khẩu cần tối thiểu 6 ký tự.');
    setBusy(true);
    if (mode === 'login') {
      const err = await signIn(email, password);
      if (err) setError(err);
    } else if (mode === 'signup') {
      const r = await signUp(email, password, name || email.split('@')[0]);
      if (r.error) setError(r.error);
      else if (r.needsConfirm) setInfo('Đăng ký thành công. Hãy mở email để xác nhận tài khoản rồi quay lại đăng nhập.');
    } else {
      const err = await resetPassword(email);
      if (err) setError(err);
      else setInfo('Đã gửi email đặt lại mật khẩu (nếu email tồn tại). Hãy kiểm tra hộp thư.');
    }
    setBusy(false);
  };

  const titles: Record<Mode, string> = { login: 'Đăng nhập', signup: 'Tạo tài khoản', reset: 'Quên mật khẩu' };

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-mountain-dark">Sơn Thủy Thư Phòng</p>
          <h1 className="heading-serif mt-1 text-4xl tracking-wide">PERSONAL HUB</h1>
          <p className="mt-1 text-sm text-wood/70">Không gian riêng để quản lý cuộc sống của bạn</p>
        </div>

        <form onSubmit={submit} className="card space-y-4 p-6">
          <h2 className="heading-serif text-2xl">{titles[mode]}</h2>

          {mode === 'signup' && (
            <Field label="Tên hiển thị">
              <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Bạn muốn được gọi là gì?" autoComplete="name" />
            </Field>
          )}
          <Field label="Email">
            <input type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ten@email.com" autoComplete="email" required />
          </Field>
          {mode !== 'reset' && (
            <Field label="Mật khẩu" hint={mode === 'signup' ? 'Tối thiểu 6 ký tự.' : undefined}>
              <input type="password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required />
            </Field>
          )}

          {error && <p role="alert" className="rounded-lg border border-cinnabar/40 bg-cinnabar/10 px-3 py-2 text-xs text-cinnabar">{error}</p>}
          {info && <p role="status" className="rounded-lg border border-mountain/40 bg-jade/40 px-3 py-2 text-xs text-wood">{info}</p>}

          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? <Spinner /> : mode === 'login' ? <LogIn className="h-4 w-4" /> : mode === 'signup' ? <UserPlus className="h-4 w-4" /> : <KeyRound className="h-4 w-4" />}
            {titles[mode]}
          </button>

          <div className="flex flex-wrap justify-between gap-2 text-xs">
            {mode !== 'login' && <button type="button" className="font-semibold text-mountain-dark hover:underline" onClick={() => { setMode('login'); setError(''); setInfo(''); }}>← Đăng nhập</button>}
            {mode === 'login' && <button type="button" className="font-semibold text-mountain-dark hover:underline" onClick={() => { setMode('signup'); setError(''); setInfo(''); }}>Tạo tài khoản mới</button>}
            {mode === 'login' && <button type="button" className="font-semibold text-wood/70 hover:underline" onClick={() => { setMode('reset'); setError(''); setInfo(''); }}>Quên mật khẩu?</button>}
          </div>
        </form>

        <p className="px-4 text-center font-serif text-lg italic text-wood/80">“{quote.text}”<span className="mt-1 block text-xs not-italic text-wood/55">— {quote.by}</span></p>
      </div>
    </main>
  );
}
