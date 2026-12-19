import Link from "next/link";
import { serverSupabase } from "@/lib/supabase/server";
import { signOutAll } from "@/app/actions/auth";

export default async function AccountBar() {
  const db = await serverSupabase();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return null;

  return (
    <div dir="rtl" className="flex items-center justify-between gap-2 border-b bg-white px-4 py-2 text-sm">
      <span className="truncate text-gray-600">{user.email}</span>
      <div className="flex shrink-0 gap-4">
        <Link href="/settings" className="font-bold text-kafil-green">الإعدادات</Link>
        <form action={signOutAll}>
          <button className="font-bold text-red-600">تسجيل الخروج</button>
        </form>
      </div>
    </div>
  );
}
