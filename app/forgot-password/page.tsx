"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase/browser";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await supabase().auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}/auth/callback?next=/reset`,
    });
    setSent(true); // رسالة عامة دائماً لعدم كشف وجود الحساب
  }

  return (
    <main dir="rtl" className="min-h-screen bg-white p-6">
      <form onSubmit={submit} className="mx-auto max-w-md space-y-4">
        <h1 className="text-2xl font-bold text-kafil-green">استعادة كلمة السر</h1>
        {sent ? (
          <p>إن كان البريد مسجلاً، وصلك رابط لإعادة تعيين كلمة السر.</p>
        ) : (
          <>
            <input className="w-full rounded-lg border p-3" type="email" placeholder="البريد الإلكتروني"
              value={email} onChange={(e) => setEmail(e.target.value)} />
            <button className="w-full rounded-lg bg-kafil-green p-3 font-bold text-white">إرسال الرابط</button>
          </>
        )}
      </form>
    </main>
  );
}
