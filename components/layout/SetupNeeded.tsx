import React from 'react';

export function SetupNeeded() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card max-w-xl space-y-4 p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-mountain">Thiết lập lần đầu</p>
        <h1 className="heading-serif text-3xl">Chưa kết nối Supabase</h1>
        <p className="text-sm text-wood/80">
          Website chưa tìm thấy 2 biến môi trường. Dữ liệu cá nhân chỉ được lưu khi đã kết nối cơ sở dữ liệu thật.
        </p>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-wood/85">
          <li>Vào Supabase → <b>Project Settings → API</b>, sao chép <b>Project URL</b> và <b>anon / publishable key</b>.</li>
          <li>
            <b>Chạy trên máy:</b> tạo file <code className="rounded bg-parchment px-1">.env.local</code> (sao chép từ <code className="rounded bg-parchment px-1">.env.example</code>) rồi dán 2 giá trị.
          </li>
          <li>
            <b>Chạy trên Vercel:</b> Project → Settings → Environment Variables, thêm
            <code className="mx-1 rounded bg-parchment px-1">NEXT_PUBLIC_SUPABASE_URL</code> và
            <code className="mx-1 rounded bg-parchment px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, sau đó Redeploy.
          </li>
        </ol>
        <p className="rounded-xl border border-cinnabar/30 bg-cinnabar/10 p-3 text-xs text-cinnabar">
          Không bao giờ dán <b>service_role key</b> vào website. Chỉ dùng anon / publishable key.
        </p>
        <p className="text-xs text-wood/60">Chi tiết từng bước có trong file README.md.</p>
      </div>
    </main>
  );
}
