'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { OWNER_ID } from '@/lib/owner';
import type { Profile, ProfileSettings } from '@/lib/types';
import { friendlyError } from '@/lib/utils';

interface ProfileCtx {
  configured: boolean;
  loading: boolean;
  /** Lỗi khi đọc hồ sơ chung (thường do chưa chạy supabase-migration-v2.sql) */
  loadError: string | null;
  profile: Profile | null;
  settings: ProfileSettings;
  updateProfile: (patch: { display_name?: string; avatar_url?: string | null }) => Promise<string | null>;
  updateSettings: (patch: ProfileSettings) => Promise<string | null>;
}

const Ctx = createContext<ProfileCtx | null>(null);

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

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Áp dụng giao diện đã lưu ngay khi tải trang (tránh nhấp nháy)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(APPEARANCE_KEY);
      if (raw) applyAppearance({ appearance: JSON.parse(raw) });
    } catch {
      /* bỏ qua */
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase
      .from('profiles')
      .select('*')
      .eq('id', OWNER_ID)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) setLoadError(friendlyError(error));
        else if (!data) setLoadError('Cơ sở dữ liệu chưa được mở truy cập.');
        else {
          setProfile(data as Profile);
          applyAppearance((data as Profile).settings || {});
        }
        setLoading(false);
      });
  }, []);

  const save = async (patch: Record<string, unknown>): Promise<string | null> => {
    if (!supabase) return 'Chưa cấu hình Supabase.';
    const { data, error } = await supabase.from('profiles').update(patch).eq('id', OWNER_ID).select('*').single();
    if (error) return friendlyError(error);
    setProfile(data as Profile);
    return null;
  };

  const updateProfile: ProfileCtx['updateProfile'] = (patch) => save(patch);

  const updateSettings: ProfileCtx['updateSettings'] = async (patch) => {
    const current = profile?.settings || {};
    const next: ProfileSettings = {
      ...current,
      ...patch,
      goals: { ...current.goals, ...patch.goals },
      appearance: { ...current.appearance, ...patch.appearance },
      notifications: { ...current.notifications, ...patch.notifications },
    };
    const err = await save({ settings: next });
    if (!err) applyAppearance(next);
    return err;
  };

  const value = useMemo<ProfileCtx>(
    () => ({
      configured: isSupabaseConfigured,
      loading,
      loadError,
      profile,
      settings: profile?.settings || {},
      updateProfile,
      updateSettings,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [loading, loadError, profile]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useProfile() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useProfile phải nằm trong ProfileProvider');
  return c;
}
