'use client';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="card max-w-md p-8 text-center">
        <h1 className="heading-serif text-2xl">Có sự cố xảy ra</h1>
        <p className="mt-2 text-sm text-wood/75">Dữ liệu của bạn vẫn an toàn trên Supabase. Hãy thử tải lại trang.</p>
        <p className="mt-2 break-words rounded-lg bg-parchment/60 p-2 text-xs text-wood/70">{error.message}</p>
        <button className="btn-primary mt-5" onClick={reset}>Thử lại</button>
      </div>
    </main>
  );
}
