"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/browser";
import PasswordInput from "@/components/PasswordInput";
import { clearViewCookies } from "@/app/actions/auth";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    await clearViewCookies();
    const { error } = await supabase().auth.signInWithPassword({ email, password });
    if (error) return setError("البريد أو كلمة السر غير صحيحة، أو لم تفعّل بريدك بعد.");
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main dir="rtl" className="min-h-screen bg-white p-6">
      <form onSubmit={submit} className="mx-auto max-w-md space-y-4">
        <h1 className="text-2xl font-bold text-kafil-green">تسجيل الدخول</h1>
        <input className="w-full rounded-lg border p-3" type="email" placeholder="البريد الإلكتروني"
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <PasswordInput className="w-full rounded-lg border p-3" placeholder="كلمة السر"
          value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="rounded bg-red-50 p-3 text-red-700">{error}</p>}
        <button className="w-full rounded-lg bg-kafil-green p-3 font-bold text-white">دخول</button>
        <div className="flex justify-between text-sm">
          <Link href="/forgot-password" className="text-kafil-gold">نسيت كلمة السر؟</Link>
          <Link href="/register" className="text-kafil-gold">حساب جديد</Link>
        </div>
      </form>
    </main>
  );
}
