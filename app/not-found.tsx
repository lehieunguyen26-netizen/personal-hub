import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="card max-w-md p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-mountain">404</p>
        <h1 className="heading-serif mt-1 text-3xl">Lạc giữa mây núi</h1>
        <p className="mt-2 text-sm text-wood/75">Trang bạn tìm không tồn tại hoặc đã được di chuyển.</p>
        <Link href="/" className="btn-primary mt-5">Về trang tổng quan</Link>
      </div>
    </main>
  );
}
