'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Profile, ProfileSettings } from '@/lib/types';
import { friendlyError } from '@/lib/utils';

interface AuthCtx {
  configured: boolean;
  loading: boolean;
  user: User | null;
  profile: Profile | null;
  settings: ProfileSettings;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, name: string) => Promise<{ error: string | null; needsConfirm: boolean }>;
  signOut: (everywhere?: boolean) => Promise<void>;
  resetPassword: (email: string) => Promise<string | null>;
  updatePassword: (password: string) => Promise<string | null>;
  updateProfile: (patch: { display_name?: string; avatar_url?: string | null }) => Promise<string | null>;
  updateSettings: (patch: ProfileSettings) => Promise<string | null>;
}

const Ctx = createContext<AuthCtx | null>(null);

const APPEARANCE_KEY = 'personal-hub:appearance';

function applyAppearance(s: ProfileSettings) {
  const a = s.appearance || {};
  const root = document.documentElement;
  root.dataset.motion = a.motion === false ? 'off' : 'on';
  root.dataset.scenery = a.scenery === false ? 'off' : 'on';
  root.dataset.fontsize = a.fontSize || 'md';
  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify(a));
  } catch {
    /* trình duyệt chặn lưu trữ: bỏ qua */
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  // Áp dụng giao diện đã lưu ngay khi tải trang (tránh nhấp nháy)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(APPEARANCE_KEY);
      if (raw) applyAppearance({ appearance: JSON.parse(raw) });
    } catch {
      /* bỏ qua */
    }
  }, []);

  const loadProfile = useCallback(async (u: User) => {
    if (!supabase) return;
    const { data, error } = await supabase.from('profiles').select('*').eq('id', u.id).maybeSingle();
    if (!error && data) {
      setProfile(data as Profile);
      applyAppearance((data as Profile).settings || {});
      return;
    }
    // Chưa có hồ sơ (tài khoản tạo trước khi có trigger): tự tạo
    const display = (u.user_metadata?.display_name as string) || (u.email || '').split('@')[0];
    const { data: created } = await supabase
      .from('profiles')
      .upsert({ id: u.id, display_name: display }, { onConflict: 'id' })
      .select('*')
      .maybeSingle();
    if (created) setProfile(created as Profile);
    else setProfile({ id: u.id, display_name: display, avatar_url: null, settings: {}, created_at: new Date().toISOString() });
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const u = data.session?.user ?? null;
      setUser(u);
      if (u) await loadProfile(u);
      if (active) setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (!u) setProfile(null);
      else setTimeout(() => loadProfile(u), 0); // tránh gọi Supabase trực tiếp trong callback
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn: AuthCtx['signIn'] = async (email, password) => {
    if (!supabase) return 'Chưa cấu hình Supabase.';
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return error ? friendlyError(error) : null;
  };

  const signUp: AuthCtx['signUp'] = async (email, password, name) => {
    if (!supabase) return { error: 'Chưa cấu hình Supabase.', needsConfirm: false };
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { display_name: name.trim() }, emailRedirectTo: window.location.origin },
    });
    if (error) return { error: friendlyError(error), needsConfirm: false };
    return { error: null, needsConfirm: !data.session };
  };

  const signOut: AuthCtx['signOut'] = async (everywhere) => {
    if (!supabase) return;
    await supabase.auth.signOut(everywhere ? { scope: 'global' } : undefined);
  };

  const resetPassword: AuthCtx['resetPassword'] = async (email) => {
    if (!supabase) return 'Chưa cấu hình Supabase.';
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/settings` });
    return error ? friendlyError(error) : null;
  };

  const updatePassword: AuthCtx['updatePassword'] = async (password) => {
    if (!supabase) return 'Chưa cấu hình Supabase.';
    const { error } = await supabase.auth.updateUser({ password });
    return error ? friendlyError(error) : null;
  };

  const updateProfile: AuthCtx['updateProfile'] = async (patch) => {
    if (!supabase || !user) return 'Chưa đăng nhập.';
    const { data, error } = await supabase.from('profiles').update(patch).eq('id', user.id).select('*').maybeSingle();
    if (error) return friendlyError(error);
    if (data) setProfile(data as Profile);
    return null;
  };

  const updateSettings: AuthCtx['updateSettings'] = async (patch) => {
    if (!supabase || !user) return 'Chưa đăng nhập.';
    const current = profile?.settings || {};
    const next: ProfileSettings = {
      ...current,
      ...patch,
      goals: { ...current.goals, ...patch.goals },
      appearance: { ...current.appearance, ...patch.appearance },
      notifications: { ...current.notifications, ...patch.notifications },
    };
    const { data, error } = await supabase.from('profiles').update({ settings: next }).eq('id', user.id).select('*').maybeSingle();
    if (error) return friendlyError(error);
    if (data) {
      setProfile(data as Profile);
      applyAppearance(next);
    }
    return null;
  };

  const value = useMemo<AuthCtx>(
    () => ({
      configured: isSupabaseConfigured,
      loading,
      user,
      profile,
      settings: profile?.settings || {},
      signIn,
      signUp,
      signOut,
      resetPassword,
      updatePassword,
      updateProfile,
      updateSettings,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [loading, user, profile]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth phải nằm trong AuthProvider');
  return c;
}
