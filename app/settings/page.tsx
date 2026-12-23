"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/browser";
import PasswordInput from "@/components/PasswordInput";

const OWNER_EMAIL = "abdlkarimtifoun96@gmail.com";
type Msg = { ok: boolean; text: string } | null;

export default function SettingsPage() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [current, setCurrent] = useState("");
  const [newPass, setNewPass] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase().auth.getUser().then(({ data: { user } }) => {
      if (!user) router.replace("/login");
      else setEmail(user.email ?? null);
    });
  }, [router]);

  const isTest = !!email && email.includes("+test-");
  const isOwner = email === OWNER_EMAIL;

  async function verifyCurrent() {
    if (!email) return false;
    const { error } = await supabase().auth.signInWithPassword({ email, password: current });
    return !error;
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (newPass.length < 8) return setMsg({ ok: false, text: "كلمة السر الجديدة 8 أحرف على الأقل." });
    setBusy(true);
    if (!(await verifyCurrent())) {
      setBusy(false);
      return setMsg({ ok: false, text: "كلمة السر الحالية غير صحيحة." });
    }
    const { error } = await supabase().auth.updateUser({ password: newPass });
    setBusy(false);
    if (error) return setMsg({ ok: false, text: "تعذر تغيير كلمة السر." });
    setCurrent("");
    setNewPass("");
    setMsg({ ok: true, text: "تم تغيير كلمة السر بنجاح." });
  }

  async function changeEmail(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (isOwner) return setMsg({ ok: false, text: "بريد المالك ثابت ولا يُغيَّر." });
    if (!/^\S+@\S+\.\S+$/.test(newEmail)) return setMsg({ ok: false, text: "البريد الجديد غير صالح." });
    setBusy(true);
    if (!(await verifyCurrent())) {
      setBusy(false);
      return setMsg({ ok: false, text: "كلمة السر الحالية غير صحيحة." });
    }
    const { error } = await supabase().auth.updateUser({ email: newEmail });
    setBusy(false);
    if (error) return setMsg({ ok: false, text: "تعذر تغيير البريد، ربما هو مستخدم بالفعل." });
    setCurrent("");
    setNewEmail("");
    setMsg({ ok: true, text: "أرسلنا رابط تأكيد إلى البريد الجديد. بعد التأكيد يصبح هو بريد الدخول." });
  }

  if (!email) return null;

  return (
    <main dir="rtl" className="min-h-screen bg-white p-6">
      <div className="mx-auto mb-4 flex max-w-md items-center justify-between">
  <button onClick={() => router.back()} className="font-bold text-kafil-green">رجوع</button>
  <span />
</div>
      <div className="mx-auto max-w-md space-y-8">
        <h1 className="text-2xl font-bold text-kafil-green">الإعدادات</h1>
        <p className="text-sm text-gray-600">بريدك الحالي: {email}</p>

        {isTest && (
          <p className="rounded bg-kafil-gold/20 p-3">
            هذا حساب تجريبي، ولا يُغيَّر من هنا. ارجع إلى حساب المالك لتعديل بياناتك.
          </p>
        )}

        {msg && (
          <p className={`rounded p-3 ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
            {msg.text}
          </p>
        )}

        {!isTest && (
          <>
            <form onSubmit={changePassword} className="space-y-3 rounded-xl border p-4">
              <h2 className="font-bold text-kafil-green">تغيير كلمة السر</h2>
              <PasswordInput className="w-full rounded-lg border p-3" placeholder="كلمة السر الحالية"
                value={current} onChange={(e) => setCurrent(e.target.value)} required />
              <PasswordInput className="w-full rounded-lg border p-3" placeholder="كلمة السر الجديدة (8 أحرف على الأقل)"
                value={newPass} onChange={(e) => setNewPass(e.target.value)} required />
              <button disabled={busy} className="w-full rounded-lg bg-kafil-green p-3 font-bold text-white disabled:opacity-50">
                حفظ كلمة السر
              </button>
            </form>

            <form onSubmit={changeEmail} className="space-y-3 rounded-xl border p-4">
              <h2 className="font-bold text-kafil-green">تغيير البريد الإلكتروني</h2>
              {isOwner && (
                <p className="text-sm text-gray-500">بريد المالك ثابت، ويمكن تغيير كلمة السر فقط.</p>
              )}
              {!isOwner && (
                <>
                  <input className="w-full rounded-lg border p-3" type="email" placeholder="البريد الجديد"
                    value={newEmail} onChange={(e) => setNewEmail(e.target.value)} required />
                  <PasswordInput className="w-full rounded-lg border p-3" placeholder="كلمة السر الحالية للتأكيد"
                    value={current} onChange={(e) => setCurrent(e.target.value)} required />
                  <button disabled={busy} className="w-full rounded-lg bg-kafil-green p-3 font-bold text-white disabled:opacity-50">
                    حفظ البريد الجديد
                  </button>
                </>
              )}
            </form>
          </>
        )}
      </div>
    </main>
  );
}
