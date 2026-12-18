import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <main dir="rtl" className="grid min-h-screen place-items-center bg-white p-6 text-center">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-kafil-green">لا تملك صلاحية الوصول</h1>
        <p className="text-gray-600">تم تسجيل هذه المحاولة في سجل النشاطات.</p>
        <Link href="/dashboard" className="font-bold text-kafil-gold">العودة</Link>
      </div>
    </main>
  );
}
