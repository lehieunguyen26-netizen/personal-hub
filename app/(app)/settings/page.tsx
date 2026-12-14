'use client';

import React, { useRef, useState } from 'react';
import { Bell, Camera, Download } from 'lucide-react';
import { useProfile } from '@/components/providers/ProfileProvider'
import { OWNER_ID } from '@/lib/owner';
import { useUi } from '@/components/providers/UiProvider';
import { useAction } from '@/hooks/useAction';
import { supabase } from '@/lib/supabase';
import { Avatar } from '@/components/layout/AppShell';
import { Card, Field, PageHeader, Segmented, Spinner, Toggle } from '@/components/ui';
import { downloadFile, friendlyError, todayStr } from '@/lib/utils';

const TABLES = ['profiles', 'food_places', 'ideas', 'note_topics', 'notes', 'health_logs', 'finance_categories', 'finance_transactions', 'fixed_costs', 'tasks'];

export default function SettingsPage() {
  const { profile, settings, updateProfile, updateSettings } = useProfile();
  const { toast } = useUi();
  const { busy, run } = useAction();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(profile?.display_name || '');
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
    if (!f || !supabase) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)) return toast('Chỉ nhận ảnh PNG, JPG, WEBP hoặc GIF.', 'error');
    if (f.size > 2 * 1024 * 1024) return toast('Ảnh tối đa 2 MB.', 'error');
    await run(async () => {
      const ext = f.type.split('/')[1].replace('jpeg', 'jpg');
      const path = `${OWNER_ID}/avatar-${Date.now()}.${ext}`;
      const { error } = await supabase!.storage.from('avatars').upload(path, f, { upsert: true, contentType: f.type });
      if (error) throw new Error(/bucket/i.test(error.message) ? 'Chưa có kho ảnh “avatars”. Hãy chạy file supabase-migration-v2.sql.' : friendlyError(error));
      const { data } = supabase!.storage.from('avatars').getPublicUrl(path);
      const err = await updateProfile({ avatar_url: data.publicUrl });
      if (err) throw new Error(err);
    }, 'Đã đổi ảnh đại diện.');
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

  return (
    <div className="space-y-5">
      <PageHeader title="Cài đặt" subtitle="Hồ sơ, giao diện, thông báo và dữ liệu" />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4 p-5">
          <h3 className="heading-serif text-lg">Hồ sơ</h3>
          <div className="flex items-center gap-4">
            <Avatar name={profile?.display_name} url={profile?.avatar_url} size={72} />
            <div>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={upload} />
              <button className="btn-soft btn-sm" disabled={busy} onClick={() => fileRef.current?.click()}><Camera className="h-3.5 w-3.5" /> Đổi ảnh đại diện</button>
              <p className="mt-1 text-[11px] text-wood/60">PNG/JPG/WEBP, tối đa 2 MB.</p>
            </div>
          </div>
          <form onSubmit={saveName} className="space-y-3">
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
      </div>

      <Card className="space-y-3 p-5">
        <h3 className="heading-serif text-lg">Sao lưu dữ liệu</h3>
        <p className="text-sm text-wood/75">Tải toàn bộ dữ liệu của bạn (10 bảng) về máy dưới dạng JSON để lưu trữ an toàn. Nên sao lưu định kỳ.</p>
        <button className="btn-primary" onClick={exportAll} disabled={exporting}>{exporting ? <Spinner /> : <Download className="h-4 w-4" />} Tải bản sao lưu</button>
      </Card>
    </div>
  );
}
