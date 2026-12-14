# PERSONAL HUB — Sơn Thủy Thư Phòng

Website quản lý cuộc sống cá nhân: Tổng quan · Quán ăn · Kho ý tưởng · Sức khỏe · Kho kiến thức · Tài chính · Lịch & Công việc · Cài đặt.
Công nghệ: Next.js 15 · TypeScript · Tailwind CSS · Supabase (Postgres + Storage) · Vercel.

## Việc phải làm khi cập nhật bản này (theo thứ tự)

### Bước 1 — Chạy file SQL sửa lỗi bảo mật (QUAN TRỌNG)
1. Vào Supabase → **SQL Editor** → **New query**.
2. Mở file `supabase-migration-v1.sql`, sao chép toàn bộ, dán vào và bấm **Run**.
3. Kết quả cuối phải hiện 10 bảng, cột `rls_enabled` đều là `true`.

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
```bash
npm install
npm run dev      # mở http://localhost:3000
npm run lint     # kiểm tra kiểu TypeScript
npm run build    # thử build bản production
```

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
