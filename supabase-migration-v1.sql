-- ============================================================
-- PERSONAL HUB — MIGRATION v1 (chạy MỘT LẦN trong Supabase SQL Editor)
-- An toàn khi chạy lại nhiều lần. KHÔNG xóa hay đổi dữ liệu đang có.
--
-- Lý do cần file này:
-- 1) File supabase-schema.sql cũ tạo policy RLS cho bảng "profiles" bằng cột user_id,
--    nhưng bảng này chỉ có cột "id" -> khối lệnh bị lỗi và có thể khiến RLS
--    CHƯA được bật trên các bảng. File này bật lại RLS cho cả 10 bảng.
-- 2) Bổ sung vài cột (chỉ THÊM, không đổi cột cũ) cho tính năng mới.
-- 3) Tự tạo hồ sơ khi có người đăng ký, tự cập nhật updated_at, kho ảnh đại diện.
-- ============================================================

-- 1. CỘT BỔ SUNG -------------------------------------------------
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists settings jsonb not null default '{}'::jsonb;
alter table public.ideas    add column if not exists category text;

-- 2. RLS: mỗi tài khoản chỉ thấy dữ liệu của chính mình ---------
alter table public.profiles enable row level security;
drop policy if exists "Users manage own profiles" on public.profiles;
create policy "Users manage own profiles" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

do $$
declare t text;
begin
  foreach t in array array['food_places','ideas','note_topics','notes','health_logs',
                           'finance_categories','finance_transactions','fixed_costs','tasks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "Users manage own %I" on public.%I', t, t);
    execute format('create policy "Users manage own %I" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t, t);
  end loop;
end $$;

-- 3. TỰ TẠO HỒ SƠ KHI ĐĂNG KÝ ------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Tạo hồ sơ cho các tài khoản đã có sẵn
insert into public.profiles (id, display_name)
select id, split_part(email, '@', 1) from auth.users
on conflict (id) do nothing;

-- 4. TỰ CẬP NHẬT updated_at -------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['food_places','ideas','notes'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- 5. KHO ẢNH ĐẠI DIỆN (Storage) ---------------------------------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "Avatar public read" on storage.objects;
create policy "Avatar public read" on storage.objects for select using (bucket_id = 'avatars');

drop policy if exists "Avatar owner insert" on storage.objects;
create policy "Avatar owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Avatar owner update" on storage.objects;
create policy "Avatar owner update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Avatar owner delete" on storage.objects;
create policy "Avatar owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- 6. INDEX BỔ SUNG ----------------------------------------------
create index if not exists idx_ideas_user_updated on public.ideas(user_id, updated_at desc);
create index if not exists idx_fixed_costs_user on public.fixed_costs(user_id);

-- 7. KIỂM TRA: cả 10 dòng dưới đây phải có rls_enabled = true ----
select c.relname as bang, c.relrowsecurity as rls_enabled
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('profiles','food_places','ideas','note_topics','notes','health_logs',
                    'finance_categories','finance_transactions','fixed_costs','tasks')
order by c.relname;
