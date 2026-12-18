import { adminClient } from "@/lib/supabase/admin";
import { ensureTestAccounts, resetTestData, switchRole } from "@/app/owner/test-actions";

const ROLES = [
  { key: "customer", label: "زبون" },
  { key: "seller", label: "بائع" },
  { key: "delegate", label: "مندوب شاهد" },
  { key: "admin", label: "مشرف Admin" },
] as const;

export default async function TestAccountsPage() {
  let ready = new Set<string>();
  let error: string | null = null;

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    error = "المتغير SUPABASE_SERVICE_ROLE_KEY غير موجود في Vercel. أضفه ثم أعد النشر.";
  } else {
    try {
      const { data, error: e } = await adminClient().from("test_accounts").select("test_role");
      if (e) error = "خطأ في قاعدة البيانات: " + e.message;
      else ready = new Set((data ?? []).map((r) => r.test_role));
    } catch (e: any) {
      error = "تعذر الاتصال بالخادم: " + (e?.message ?? "");
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-kafil-green">تجربة الأدوار</h1>
      <p className="text-sm text-gray-600">
        افتح التطبيق بصفة أي دور لترى ما يراه المستخدم الحقيقي. وللعودة اضغط الزر الذهبي في أعلى الصفحة.
      </p>

      {error && <p className="rounded bg-red-50 p-3 text-red-700">{error}</p>}

      {!error && ready.size < ROLES.length && (
        <form action={ensureTestAccounts}>
          <button className="w-full rounded bg-kafil-green p-3 font-bold text-white">
            تهيئة الحسابات التجريبية الأربعة
          </button>
        </form>
      )}

      <div className="grid grid-cols-2 gap-3">
        {ROLES.map((r) => (
          <form key={r.key} action={switchRole.bind(null, r.key)}>
            <button
              disabled={!ready.has(r.key)}
              className="w-full rounded-xl border-2 border-kafil-gold p-4 font-bold text-kafil-green disabled:opacity-40"
            >
              تجربة كـ{r.label}
            </button>
          </form>
        ))}
      </div>

      <form action={resetTestData}>
        <button className="w-full rounded bg-red-600 p-3 font-bold text-white">
          حذف بيانات التجربة
        </button>
      </form>
    </div>
  );
}
