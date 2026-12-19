"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
  const role = (ROLES.find((r) => r.id === params.get("role"))?.id ?? "customer") as Role;

  const [f, setF] = useState<Record<string, string>>({});
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.value });
  const check = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: e.target.checked ? "true" : "false" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!f.full_name || !f.email || !f.address || !f.commune || !f.wilaya)
      return setError("يرجى ملء جميع الحقول.");
    if (!/^0[567]\d{8}$/.test(f.phone ?? ""))
      return setError("رقم الهاتف غير صحيح، مثال: 0555123456.");
    if ((f.password ?? "").length < 8)
      return setError("كلمة السر يجب أن تكون 8 أحرف على الأقل.");
    if (role === "seller" && !/^\d{10,12}$/.test(f.ccp_number ?? ""))
      return setError("رقم CCP غير صحيح.");
    if (role === "seller" && !f.store_name) return setError("أدخل اسم المتجر.");
    if (role === "delegate") {
      if (!["bike", "car"].includes(f.vehicle_type ?? "")) return setError("اختر نوع المركبة.");
      if (!f.plate_number) return setError("أدخل رقم اللوحة.");
      if (f.has_power_bank !== "true" || f.has_charging_cable !== "true")
        return setError("يجب أن تملك Power Bank وكابل شحن.");
    }
    if (!terms) return setError("يجب الموافقة على الشروط للمتابعة.");

    setLoading(true);
    const db = supabase();

    const { data: taken } = await db.rpc("phone_taken", { p: f.phone });
    if (taken) {
      setLoading(false);
      return setError("هذا الرقم مسجل بحساب آخر. كل رقم هاتف لحساب واحد فقط.");
    }

    const { email, password, ...meta } = f;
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
    setDone(true);
  }

  if (done)
    return (
      <main dir="rtl" className="min-h-screen grid place-items-center bg-white p-6 text-center">
        <div className="max-w-sm space-y-4">
          <h1 className="text-2xl font-bold text-kafil-green">تحقق من بريدك</h1>
          <p>أرسلنا رابط التفعيل إلى بريدك الإلكتروني. بعد التفعيل سجّل الدخول.</p>
          <Link href="/login" className="text-kafil-gold underline">الذهاب لتسجيل الدخول</Link>
        </div>
      </main>
    );

  const input = "w-full rounded-lg border border-gray-300 p-3 focus:border-kafil-green outline-none";

  return (
    <main dir="rtl" className="min-h-screen bg-white p-6">
      <div className="mx-auto max-w-md space-y-5">
        <h1 className="text-2xl font-bold text-kafil-green">إنشاء حساب في كفيل</h1>

        <div className="grid grid-cols-3 gap-2">
          {ROLES.map((r) => (
            <Link
              key={r.id}
              href={`/register?role=${r.id}`}
              className={`rounded-lg p-2 text-center text-sm ${
                role === r.id ? "bg-kafil-green text-white" : "bg-gray-100"
              }`}
            >
              {r.label}
            </Link>
          ))}
        </div>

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
            <>
              <input className={input} placeholder="اسم المتجر" onChange={set("store_name")} />
              <input className={input} placeholder="رقم CCP" inputMode="numeric" onChange={set("ccp_number")} />
              <p className="text-sm text-gray-500">ستُرفع صورة المتجر والوثائق بعد أول تسجيل دخول.</p>
            </>
          )}

          {role === "delegate" && (
            <>
              <select className={input} onChange={set("vehicle_type")} defaultValue="">
                <option value="" disabled>نوع المركبة</option>
                <option value="bike">دراجة</option>
                <option value="car">سيارة</option>
              </select>
              <input className={input} placeholder="رقم اللوحة" onChange={set("plate_number")} />
              <label className="flex gap-2"><input type="checkbox" onChange={check("has_power_bank")} /> أملك Power Bank</label>
              <label className="flex gap-2"><input type="checkbox" onChange={check("has_charging_cable")} /> أملك كابل شحن</label>
              <p className="text-sm text-gray-500">يجب أن تملك ميزاناً معلقاً حتى 50 كغ، وستصوره عند التوثيق.</p>
            </>
          )}

          <label className="flex gap-2 text-sm">
            <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
            أوافق على شروط استخدام كفيل
          </label>

          {error && <p className="rounded bg-red-50 p-3 text-red-700">{error}</p>}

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
