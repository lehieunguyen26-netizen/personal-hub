-- ============================================================
-- PERSONAL HUB — MIGRATION v2: BỎ ĐĂNG NHẬP, MỞ CÔNG KHAI
-- Chạy trong Supabase SQL Editor, SAU supabase-migration-v1.sql.
-- CẢNH BÁO: sau khi chạy, bất kỳ ai vào được web đều xem, sửa, xóa được mọi dữ liệu.
-- Không xóa dữ liệu đang có. Chạy lại nhiều lần được.
-- ============================================================
begin;

-- 1. Gỡ liên kết với tài khoản đăng nhập (để xóa tài khoản cũ cũng không mất dữ liệu)
do $$
declare r record;
begin
  for r in
    select conrelid::regclass as tbl, conname from pg_constraint
    where contype = 'f' and confrelid = 'auth.users'::regclass
      and conrelid::regclass::text in (
        'profiles','food_places','ideas','note_topics','notes','health_logs',
        'finance_categories','finance_transactions','fixed_costs','tasks',
        'public.profiles','public.food_places','public.ideas','public.note_topics','public.notes','public.health_logs',
        'public.finance_categories','public.finance_transactions','public.fixed_costs','public.tasks')
  loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
  end loop;
end $$;

-- 2. Hồ sơ chung: sao chép tên, ảnh, mục tiêu, giao diện từ tài khoản đầu tiên
insert into public.profiles (id, display_name, avatar_url, settings)
select '00000000-0000-0000-0000-000000000001', display_name, avatar_url, settings
from public.profiles
where id <> '00000000-0000-0000-0000-000000000001'
order by created_at limit 1
on conflict (id) do nothing;

insert into public.profiles (id, display_name)
values ('00000000-0000-0000-0000-000000000001', 'Bạn')
on conflict (id) do nothing;

-- 3. Quyền truy cập công khai
do $$
declare t text;
begin
  foreach t in array array['profiles','food_places','ideas','note_topics','notes','health_logs',
                           'finance_categories','finance_transactions','fixed_costs','tasks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "Users manage own %s" on public.%I', t, t);
    execute format('drop policy if exists "Public access %s" on public.%I', t, t);
    execute format('create policy "Public access %s" on public.%I for all to anon, authenticated using (true) with check (true)', t, t);
    execute format('grant select, insert, update, delete on public.%I to anon, authenticated', t);
  end loop;
end $$;

-- 4. Ảnh đại diện: cho tải lên đúng một thư mục, giới hạn 2 MB và chỉ nhận ảnh
update storage.buckets
set file_size_limit = 2097152, allowed_mime_types = array['image/png','image/jpeg','image/webp','image/gif']
where id = 'avatars';

drop policy if exists "Avatar public upload" on storage.objects;
create policy "Avatar public upload" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = '00000000-0000-0000-0000-000000000001');

commit;
