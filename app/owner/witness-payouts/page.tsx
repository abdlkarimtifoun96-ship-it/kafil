"use client";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/browser";

type Req = {
  id: string;
  witness_id: string;
  amount: number;
  status: string;
  created_at: string;
  profiles: { full_name: string } | null;
};

export default function WitnessPayoutsPage() {
  const [reqs, setReqs] = useState<Req[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [ref, setRef] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase()
      .from("witness_withdrawal_requests")
      .select("id,witness_id,amount,status,created_at,profiles(full_name)")
      .eq("status", "pending")
      .order("created_at");
    if (error) return setMsg("تعذر التحميل: " + error.message);
    setReqs((data ?? []) as unknown as Req[]);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function confirm(id: string) {
    const transactionRef = (ref[id] ?? "").trim();
    if (transactionRef.length < 3) return setMsg("أدخل رقم العملية من بريدي موب.");
    if (!confirm_guard()) return;
    setBusy(id);
    setMsg(null);
    const { error } = await supabase().rpc("confirm_witness_payout", {
      p_request: id,
      p_transaction_ref: transactionRef,
    });
    setBusy(null);
    if (error) return setMsg("تعذر التأكيد: " + error.message);
    setMsg("تم تسجيل السحب وخصمه من الرصيد.");
    load();
  }

  function confirm_guard() {
    return window.confirm("هل أرسلت المبلغ فعلاً عبر بريدي موب؟ لا يمكن التراجع.");
  }

  return (
    <div dir="rtl" className="space-y-6">
      <h1 className="text-2xl font-bold text-kafil-green">طلبات سحب المندوبين</h1>
      {msg && <p className="rounded bg-kafil-gold/20 p-3">{msg}</p>}
      {reqs.length === 0 && <p className="text-gray-500">لا توجد طلبات بانتظار الإرسال.</p>}

      {reqs.map((r) => (
        <div key={r.id} className="space-y-3 rounded-xl border p-4">
          <div className="flex justify-between">
            <span className="font-bold">{r.profiles?.full_name ?? "مندوب"}</span>
            <span className="font-bold text-kafil-green">{r.amount} دج</span>
          </div>
          <p className="text-sm text-gray-500">
            طلب بتاريخ {new Date(r.created_at).toLocaleString("ar-DZ")}
          </p>
          <input
            className="w-full rounded-lg border p-3"
            placeholder="رقم عملية بريدي موب"
            value={ref[r.id] ?? ""}
            onChange={(e) => setRef({ ...ref, [r.id]: e.target.value })}
          />
          <button
            disabled={busy === r.id}
            onClick={() => confirm(r.id)}
            className="w-full rounded-lg bg-kafil-green p-3 font-bold text-white disabled:opacity-50"
          >
            تم الإرسال
          </button>
        </div>
      ))}
    </div>
  );
}
