"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/browser";
import { WILAYAS } from "@/lib/wilayas";
import PasswordInput from "@/components/PasswordInput";

type Role = "customer" | "seller" | "delegate";
const ROLES: { id: Role; label: string }[] = [
  { id: "customer", label: "زبون" },
  { id: "seller", label: "بائع" },
  { id: "delegate", label: "مندوب شاهد" },
];

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterForm />
    </Suspense>
  );
}

function RegisterForm() {
  const params = useSearchParams();
  const router = useRouter();
  const role = (ROLES.find((r) => r.id === params.get("role"))?.id ?? "customer") as Role;

  const [f, setF] = useState<Record<string, string>>({});
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.value });

  async function googleSignup() {
    if (!terms) return setError("وافق على شروط الاستخدام أولاً.");
    localStorage.setItem("kafil_pending_role", role);
    await supabase().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback?next=/dashboard` },
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!f.full_name || !f.email || !f.address || !f.commune || !f.wilaya)
      return setError("يرجى ملء الحقول الأساسية.");
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setError("البريد الإلكتروني غير صالح.");
    if ((f.password ?? "").length < 8) return setError("كلمة السر 8 أحرف على الأقل.");
    if (!/^0[567]\d{8}$/.test(f.phone ?? "")) return setError("رقم الهاتف غير صحيح.");
    if (!terms) return setError("وافق على شروط الاستخدام للمتابعة.");

    if (role === "seller" && !f.store_name) return setError("أدخل اسم المتجر.");
    if (role === "seller" && f.ccp_number && !/^\d{10,12}$/.test(f.ccp_number))
      return setError("رقم CCP غير صحيح.");

    setLoading(true);
    const db = supabase();
    const { data: taken } = await db.rpc("phone_taken", { p: f.phone });
    if (taken) {
      setLoading(false);
      return setError("هذا الرقم مسجل بحساب آخر.");
    }

    const { email, password, ccp_number, ...meta } = f;
    const { error } = await db.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${location.origin}/auth/callback`,
        data: { ...meta, role, terms: "true" },
      },
    });
    setLoading(false);
    if (error) return setError("تعذر إنشاء الحساب، حاول مرة أخرى.");

    if (ccp_number) localStorage.setItem("kafil_pending_ccp", ccp_number);
    setDone(true);
  }

  if (done)
    return (
      <main dir="rtl" className="grid min-h-screen place-items-center bg-white p-6 text-center">
        <div className="max-w-sm space-y-4">
          <h1 className="text-2xl font-bold text-kafil-green">تحقق من بريدك</h1>
          <p>أرسلنا رابط التفعيل إلى بريدك. بعد التفعيل يمكنك الدخول.</p>
          <Link href="/login" className="font-bold text-kafil-gold underline">الذهاب لتسجيل الدخول</Link>
        </div>
      </main>
    );

  const input = "w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-kafil-green";

  return (
    <main dir="rtl" className="min-h-screen bg-white p-6">
      <div className="mx-auto max-w-md space-y-5">
        <h1 className="text-2xl font-bold text-kafil-green">إنشاء حساب في كفيل</h1>

        <div className="grid grid-cols-3 gap-2">
          {ROLES.map((r) => (
            <Link
              key={r.id}
              href={`/register?role=${r.id}`}
              className={`rounded-lg p-2 text-center text-sm ${role === r.id ? "bg-kafil-green text-white" : "bg-gray-100"}`}
            >
              {r.label}
            </Link>
          ))}
        </div>

        <button
          type="button"
          onClick={googleSignup}
          className="flex min-h-[52px] w-full items-center justify-center rounded-lg border-2 border-gray-300 font-bold text-gray-800"
        >
          المتابعة بحساب Google
        </button>

        <div className="text-center text-sm text-gray-500">أو بالبريد الإلكتروني</div>

        <form onSubmit={submit} className="space-y-3">
          <input className={input} placeholder="الاسم الكامل" onChange={set("full_name")} />
          <input className={input} placeholder="رقم الهاتف" inputMode="tel" onChange={set("phone")} />
          <input className={input} type="email" placeholder="البريد الإلكتروني" onChange={set("email")} />
          <PasswordInput className={input} placeholder="كلمة السر (8 أحرف على الأقل)" onChange={set("password")} />

          <select className={input} onChange={set("wilaya")} defaultValue="">
            <option value="" disabled>اختر الولاية</option>
            {WILAYAS.map((w) => <option key={w} value={w}>{w}</option>)}
          </select>
          <input className={input} placeholder="البلدية" onChange={set("commune")} />
          <input className={input} placeholder="العنوان" onChange={set("address")} />

          {role === "seller" && (
            <input className={input} placeholder="اسم المتجر" onChange={set("store_name")} />
          )}

          {role === "delegate" && (
            <select className={input} onChange={set("vehicle_type")} defaultValue="">
              <option value="" disabled>نوع المركبة</option>
              <option value="bike">دراجة</option>
              <option value="car">سيارة</option>
            </select>
          )}

          <input
            className={input}
            placeholder="رقم CCP (يمكنك إضافته لاحقاً من بياناتي المالية)"
            inputMode="numeric"
            onChange={set("ccp_number")}
          />

          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-1" />
            <span>
              أوافق على{" "}
              <Link href="/terms" target="_blank" className="font-bold text-kafil-gold underline">
                شروط استخدام كفيل
              </Link>
            </span>
          </label>

          {error && <p className="rounded bg-red-50 p-3 text-kafil-red">{error}</p>}

          <button
            disabled={loading}
            className="w-full rounded-lg bg-kafil-green p-3 font-bold text-white disabled:opacity-50"
          >
            {loading ? "جارٍ الإنشاء..." : "إنشاء الحساب"}
          </button>
        </form>

        <p className="text-center text-sm">
          لديك حساب؟ <Link href="/login" className="text-kafil-gold">تسجيل الدخول</Link>
        </p>
      </div>
    </main>
  );
}
