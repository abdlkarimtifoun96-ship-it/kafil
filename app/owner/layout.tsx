import Link from "next/link";

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div dir="rtl" className="min-h-screen bg-white">
      <nav className="flex gap-4 bg-kafil-green p-4 text-white">
        <Link href="/owner" className="font-bold text-kafil-gold">نظرة عامة</Link>
        <Link href="/owner/admins">المشرفون</Link>
        <Link href="/owner/audit">سجل النشاطات</Link>
        <Link href="/owner/test-accounts">تجربة الأدوار</Link>
      </nav>
      <div className="p-4">{children}</div>
    </div>
  );
}
