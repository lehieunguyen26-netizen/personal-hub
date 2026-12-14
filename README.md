# PERSONAL HUB

<<<<<<< HEAD
Website quản lý cuộc sống cá nhân: Tổng quan · Quán ăn · Kho ý tưởng · Sức khỏe · Kho kiến thức · Tài chính · Lịch & Công việc · Cài đặt.
Công nghệ: Next.js 15 · TypeScript · Tailwind CSS · Supabase (Postgres + Storage) · Vercel.
=======
A responsive personal life-management dashboard built with Next.js, TypeScript and a Supabase-ready data model.
>>>>>>> 4dc71bf1bdf05ba08d7ff8a01e70af7ee0a30daf

## Current starter scope
- Dark Premium visual system and responsive left sidebar.
- Dashboard overview and module navigation.
- Calendar month navigation.
- Quick-capture note interaction (currently session-only demo state).
- Placeholder pages for Food Map, Idea Vault, Health, Knowledge Base, Finance, Calendar & Tasks, and Settings.
- Initial Supabase schema with per-user Row Level Security policies.

## Requirements
- Node.js 20.9+
- npm

<<<<<<< HEAD
File này sửa lỗi của `supabase-schema.sql` cũ (policy bảng `profiles` dùng cột không tồn tại nên RLS có thể chưa được bật), đồng thời thêm cột `profiles.avatar_url`, `profiles.settings`, `ideas.category`, trigger tự tạo hồ sơ, và kho ảnh đại diện. Chỉ THÊM, không xóa dữ liệu cũ.

### Bước 2 — Biến môi trường
- Chạy trên máy: sao chép `.env.example` thành `.env.local`, điền `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Supabase → Project Settings → API). **Không dùng service_role key.**
- Trên Vercel: Settings → Environment Variables → thêm đúng 2 biến trên.

### Bước 3 — Bỏ đăng nhập
Trong SQL Editor, chạy `supabase-migration-v2.sql` (sau file v1).

**Cảnh báo:** web không có đăng nhập, ai biết địa chỉ đều xem, sửa, xóa được dữ liệu. Không chạy lại file v1 sau v2, vì v1 sẽ khóa dữ liệu lại.

### Bước 4 — Đẩy lên GitHub và triển khai
```bash
git add .
git commit -m "PERSONAL HUB v1.0"
git push
```
Vercel sẽ tự triển khai lại sau khi push. Nếu vừa thêm biến môi trường, bấm **Redeploy**.

## Chạy trên máy
=======
## Run locally
>>>>>>> 4dc71bf1bdf05ba08d7ff8a01e70af7ee0a30daf
```bash
npm install
npm run dev
```
Open http://localhost:3000.

<<<<<<< HEAD
## Cấu trúc thư mục
- `app/(app)/*` — 8 module (mỗi module một trang).
- `components/layout` — khung giao diện, tranh nền sơn thủy, tìm kiếm Ctrl+K, ghi nhanh.
- `components/ui`, `components/charts` — thành phần dùng chung.
- `hooks/useTable.ts` — đọc/thêm/sửa/xóa dữ liệu thật trên Supabase (dữ liệu dùng chung, không đăng nhập).
- `lib/` — kiểu dữ liệu, hàm tiện ích, tính toán tài chính.

## Ghi chú
- Mọi dữ liệu nằm trên Supabase; không còn dữ liệu mẫu hay lưu tạm trong trình duyệt.
- Cột `tasks.due_at`: giờ 00:00 địa phương nghĩa là việc "cả ngày".
- Nhắc việc dùng thông báo trình duyệt, chỉ hoạt động khi trang đang mở.
- Ảnh đại diện nằm trong bucket công khai `avatars` .
- `supabase-schema.sql` là file khởi tạo ban đầu, giữ lại để tham khảo; luôn chạy thêm `supabase-migration-v1.sql`.
=======
## Connect Supabase
1. Create a project at https://supabase.com.
2. Open SQL Editor and run `supabase-schema.sql`.
3. Copy `.env.example` to `.env.local`.
4. Fill `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from Supabase Project Settings → API.
5. Authentication and database integration still need to be implemented before storing real personal data.

## Deploy to Vercel
1. Push this project to a private GitHub repository.
2. Import the repository at https://vercel.com/new.
3. Add the Supabase environment variables in Vercel Project Settings → Environment Variables.
4. Deploy.

## Important
The current dashboard is a frontend starter. The quick-capture demo uses in-memory React state and is not persistent. Do not enter sensitive or important financial/health data until authentication, database operations, backups and access rules have been tested.
>>>>>>> 4dc71bf1bdf05ba08d7ff8a01e70af7ee0a30daf
