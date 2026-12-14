'use client';

import React, { useRef, useState } from 'react';
import { Bell, Camera, Download, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useUi } from '@/components/providers/UiProvider';
import { useAction } from '@/hooks/useAction';
import { supabase } from '@/lib/supabase';
import { Avatar } from '@/components/layout/AppShell';
import { Card, Field, PageHeader, Segmented, Spinner, Toggle } from '@/components/ui';
import { downloadFile, friendlyError, todayStr } from '@/lib/utils';

const TABLES = ['profiles', 'food_places', 'ideas', 'note_topics', 'notes', 'health_logs', 'finance_categories', 'finance_transactions', 'fixed_costs', 'tasks'];

export default function SettingsPage() {
  const { user, profile, settings, updateProfile, updateSettings, updatePassword, signOut } = useAuth();
  const { toast, confirm } = useUi();
  const { busy, run } = useAction();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(profile?.display_name || '');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [exporting, setExporting] = useState(false);
  const ap = settings.appearance || {};
  const notifOn = settings.notifications?.taskReminders === true;
  const perm = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';

  const saveName = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => { const err = await updateProfile({ display_name: name.trim() || null as unknown as string }); if (err) throw new Error(err); }, 'Đã lưu thông tin.');
  };

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f || !supabase || !user) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)) return toast('Chỉ nhận ảnh PNG, JPG, WEBP hoặc GIF.', 'error');
    if (f.size > 2 * 1024 * 1024) return toast('Ảnh tối đa 2 MB.', 'error');
    await run(async () => {
      const ext = f.type.split('/')[1].replace('jpeg', 'jpg');
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error } = await supabase!.storage.from('avatars').upload(path, f, { upsert: true, contentType: f.type });
      if (error) throw new Error(/bucket/i.test(error.message) ? 'Chưa có kho ảnh “avatars”. Hãy chạy file supabase-migration-v1.sql.' : friendlyError(error));
      const { data } = supabase!.storage.from('avatars').getPublicUrl(path);
      const err = await updateProfile({ avatar_url: data.publicUrl });
      if (err) throw new Error(err);
    }, 'Đã đổi ảnh đại diện.');
  };

  const changePw = (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.length < 6) return toast('Mật khẩu cần tối thiểu 6 ký tự.', 'error');
    if (pw !== pw2) return toast('Hai mật khẩu chưa trùng khớp.', 'error');
    run(async () => { const err = await updatePassword(pw); if (err) throw new Error(err); setPw(''); setPw2(''); }, 'Đã đổi mật khẩu.');
  };

  const setNotif = async (on: boolean) => {
    if (on && typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
      const r = await Notification.requestPermission();
      if (r !== 'granted') return toast('Trình duyệt chưa cấp quyền thông báo.', 'error');
    }
    run(async () => { const err = await updateSettings({ notifications: { taskReminders: on } }); if (err) throw new Error(err); }, on ? 'Đã bật nhắc việc.' : 'Đã tắt nhắc việc.');
  };

  const setAp = (patch: NonNullable<typeof settings.appearance>) =>
    run(async () => { const err = await updateSettings({ appearance: patch }); if (err) throw new Error(err); });

  const exportAll = async () => {
    if (!supabase) return;
    setExporting(true);
    try {
      const out: Record<string, unknown> = { exported_at: new Date().toISOString(), app: 'PERSONAL HUB' };
      for (const t of TABLES) {
        const { data, error } = await supabase.from(t).select('*').limit(50000);
        if (error) throw error;
        out[t] = data;
      }
      downloadFile(`personal-hub-backup-${todayStr()}.json`, JSON.stringify(out, null, 2));
      toast('Đã tải bản sao lưu dữ liệu.');
    } catch (e) {
      toast(friendlyError(e), 'error');
    } finally {
      setExporting(false);
    }
  };

  const logoutAll = async () => {
    if (await confirm({ title: 'Đăng xuất mọi thiết bị?', message: 'Bạn sẽ phải đăng nhập lại trên tất cả thiết bị.', confirmText: 'Đăng xuất' })) signOut(true);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Cài đặt" subtitle="Tài khoản, giao diện, thông báo và dữ liệu" />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4 p-5">
          <h3 className="heading-serif text-lg">Thông tin tài khoản</h3>
          <div className="flex items-center gap-4">
            <Avatar name={profile?.display_name || user?.email} url={profile?.avatar_url} size={72} />
            <div>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={upload} />
              <button className="btn-soft btn-sm" disabled={busy} onClick={() => fileRef.current?.click()}><Camera className="h-3.5 w-3.5" /> Đổi ảnh đại diện</button>
              <p className="mt-1 text-[11px] text-wood/60">PNG/JPG/WEBP, tối đa 2 MB.</p>
            </div>
          </div>
          <form onSubmit={saveName} className="space-y-3">
            <Field label="Email"><input className="field" value={user?.email || ''} disabled /></Field>
            <Field label="Tên hiển thị"><input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></Field>
            <button className="btn-primary" disabled={busy}>{busy && <Spinner />} Lưu thông tin</button>
          </form>
        </Card>

        <Card className="space-y-3 p-5">
          <h3 className="heading-serif text-lg">Giao diện</h3>
          <Toggle label="Hiển thị tranh sơn thủy nền" hint="Tắt nếu muốn nền trơn, nhẹ máy hơn." checked={ap.scenery !== false} onChange={(v) => setAp({ scenery: v })} />
          <Toggle label="Chuyển động của mây, chim" hint="Tự tắt nếu thiết bị đặt chế độ giảm chuyển động." checked={ap.motion !== false} onChange={(v) => setAp({ motion: v })} />
          <div>
            <p className="mb-1 text-sm font-semibold">Cỡ chữ</p>
            <Segmented value={ap.fontSize || 'md'} onChange={(v) => setAp({ fontSize: v })} options={[{ value: 'sm', label: 'Nhỏ' }, { value: 'md', label: 'Vừa' }, { value: 'lg', label: 'Lớn' }]} />
          </div>
        </Card>

        <Card className="space-y-3 p-5">
          <h3 className="flex items-center gap-2 heading-serif text-lg"><Bell className="h-4 w-4" /> Thông báo</h3>
          <Toggle label="Nhắc việc sắp đến hạn" hint="Thông báo trình duyệt cho việc có giờ (trước 30 phút) và việc cả ngày (từ 8 giờ sáng)." checked={notifOn} onChange={setNotif} />
          <p className="rounded-lg bg-parchment/60 p-2.5 text-xs text-wood/75">
            Lưu ý: nhắc việc chỉ hoạt động khi PERSONAL HUB đang mở trong trình duyệt (kể cả tab nền). Muốn nhắc khi đóng trình duyệt cần dịch vụ đẩy thông báo riêng.
            {perm === 'denied' && ' Quyền thông báo đang bị chặn trong trình duyệt — hãy cho phép lại ở cài đặt trang.'}
            {perm === 'unsupported' && ' Trình duyệt này không hỗ trợ thông báo.'}
          </p>
        </Card>

        <Card className="space-y-3 p-5">
          <h3 className="flex items-center gap-2 heading-serif text-lg"><ShieldCheck className="h-4 w-4" /> Bảo mật</h3>
          <form onSubmit={changePw} className="space-y-3">
            <Field label="Mật khẩu mới"><input type="password" autoComplete="new-password" className="field" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
            <Field label="Nhập lại mật khẩu"><input type="password" autoComplete="new-password" className="field" value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field>
            <button className="btn-primary" disabled={busy || !pw}>Đổi mật khẩu</button>
          </form>
          <div className="flex flex-wrap gap-2 border-t border-gold/30 pt-3">
            <button className="btn-soft" onClick={() => signOut()}><LogOut className="h-4 w-4" /> Đăng xuất</button>
            <button className="btn-soft" onClick={logoutAll}>Đăng xuất mọi thiết bị</button>
          </div>
        </Card>
      </div>

      <Card className="space-y-3 p-5">
        <h3 className="heading-serif text-lg">Sao lưu dữ liệu</h3>
        <p className="text-sm text-wood/75">Tải toàn bộ dữ liệu của bạn (10 bảng) về máy dưới dạng JSON để lưu trữ an toàn. Nên sao lưu định kỳ.</p>
        <button className="btn-primary" onClick={exportAll} disabled={exporting}>{exporting ? <Spinner /> : <Download className="h-4 w-4" />} Tải bản sao lưu</button>
      </Card>
    </div>
  );
}
