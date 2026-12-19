"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/browser";
import PasswordInput from "@/components/PasswordInput";
export default function ResetPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError("كلمة السر يجب أن تكون 8 أحرف على الأقل.");
    const { error } = await supabase().auth.updateUser({ password });
    if (error) return setError("تعذر تغيير كلمة السر، أعد طلب الرابط.");
    router.push("/login");
  }

  return (
    <main dir="rtl" className="min-h-screen bg-white p-6">
      <form onSubmit={submit} className="mx-auto max-w-md space-y-4">
        <h1 className="text-2xl font-bold text-kafil-green">كلمة سر جديدة</h1>
        <PasswordInput className="w-full rounded-lg border p-3" placeholder="كلمة السر الجديدة"
  onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="rounded bg-red-50 p-3 text-red-700">{error}</p>}
        <button className="w-full rounded-lg bg-kafil-green p-3 font-bold text-white">حفظ</button>
      </form>
    </main>
  );
}
