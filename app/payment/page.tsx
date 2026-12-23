"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/browser";

export default function PaymentPage() {
  const router = useRouter();
  const [ccp, setCcp] = useState("");
  const [current, setCurrent] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const db = supabase();
      const { data: { user } } = await db.auth.getUser();
      if (!user) return router.replace("/login");

      const { data } = await db.from("user_payment_details").select("ccp_number").eq("user_id", user.id).maybeSingle();
      if (data?.ccp_number) setCurrent(data.ccp_number);
      else {
        const pending = localStorage.getItem("kafil_pending_ccp");
        if (pending) setCcp(pending);
      }
    })();
  }, [router]);

  async function save() {
    setMsg(null);
    if (!/^\d{10,12}$/.test(ccp.trim())) return setMsg({ ok: false, text: "رقم CCP يجب أن يكون من 10 إلى 12 رقماً." });
    setBusy(true);
    const { error } = await supabase().rpc("save_my_ccp", { p_ccp: ccp.trim() });
    setBusy(false);
    if (error) return setMsg({ ok: false, text: "تعذر الحفظ: " + error.message });
    localStorage.removeItem("kafil_pending_ccp");
    setCurrent(ccp.trim());
    setMsg({ ok: true, text: "تم حفظ رقم CCP." });
  }

  return (
    <main dir="rtl" className="mx-auto min-h-screen max-w-md space-y-5 bg-white p-5 text-lg">
      <header className="flex items-center justify-between">
        <button onClick={() => router.back()} className="font-bold text-kafil-green">رجوع</button>
        <h1 className="text-2xl font-bold text-kafil-green">بياناتي المالية</h1>
        <span />
      </header>

      <p className="text-gray-700">
        يُرجَع إليك مالك عبر رقم CCP، لذلك احفظه بدقة.
      </p>

      {current && (
        <p className="rounded-2xl bg-green-50 p-4 text-green-800">
          رقم CCP المحفوظ: <span dir="ltr" className="font-mono font-bold">{current}</span>
        </p>
      )}

      {msg && (
        <p className={`rounded-2xl p-4 font-bold ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-kafil-red"}`}>
          {msg.text}
        </p>
      )}

      <label className="block space-y-2">
        <span className="font-bold text-kafil-green">رقم CCP</span>
        <input
          dir="ltr"
          inputMode="numeric"
          value={ccp}
          onChange={(e) => setCcp(e.target.value)}
          className="w-full rounded-2xl border-2 border-gray-200 p-4 text-lg outline-none focus:border-kafil-green"
        />
      </label>

      <button
        disabled={busy}
        onClick={save}
        className="flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-kafil-green text-xl font-bold text-white disabled:opacity-50"
      >
        {busy ? "جارٍ الحفظ..." : current ? "تحديث رقم CCP" : "حفظ رقم CCP"}
      </button>
    </main>
  );
}
