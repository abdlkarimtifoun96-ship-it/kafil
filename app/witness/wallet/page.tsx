"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/browser";

type Wallet = { balance: number; total_earned: number; total_withdrawn: number };
type Earning = { id: string; order_id: string; amount: number; created_at: string };
type Payout = { id: string; amount: number; transaction_ref: string; balance_after: number; sent_at: string };
type Request = { id: string; amount: number; status: string; created_at: string };

export default function WitnessWalletPage() {
  const router = useRouter();
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [limit, setLimit] = useState<number | null>(null);
  const [earnings, setEarnings] = useState<Earning[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const db = supabase();
    const { data: { user } } = await db.auth.getUser();
    if (!user) return router.replace("/login");

    const { data: w } = await db.from("witness_wallets").select("*").eq("witness_id", user.id).maybeSingle();
    setWallet((w ?? { balance: 0, total_earned: 0, total_withdrawn: 0 }) as Wallet);

    const { data: pr } = await db.rpc("my_pricing");
    setLimit(Number((pr as any)?.withdrawal_limit ?? 0));

    const { data: e } = await db.from("witness_earnings").select("id,order_id,amount,created_at").order("created_at", { ascending: false });
    setEarnings((e ?? []) as Earning[]);

    const { data: p } = await db.from("witness_payouts").select("id,amount,transaction_ref,balance_after,sent_at").order("sent_at", { ascending: false });
    setPayouts((p ?? []) as Payout[]);

    const { data: rq } = await db.from("witness_withdrawal_requests").select("id,amount,status,created_at").order("created_at", { ascending: false });
    setRequests((rq ?? []) as Request[]);
  }, [router]);

  useEffect(() => { load(); }, [load]);

  async function askWithdraw() {
    setBusy(true);
    setMsg(null);
    const { error } = await supabase().rpc("request_withdrawal");
    setBusy(false);
    if (error) {
      const m = error.message;
      if (m.includes("BELOW_LIMIT")) return setMsg({ ok: false, text: "رصيدك لم يصل إلى حد السحب بعد." });
      if (m.includes("REQUEST_ALREADY_PENDING")) return setMsg({ ok: false, text: "لديك طلب سحب قيد الإرسال." });
      return setMsg({ ok: false, text: "تعذر إرسال الطلب، حاول مرة أخرى." });
    }
    setMsg({ ok: true, text: "بانتظار الإرسال، سيصل طلبك إلى المدير." });
    load();
  }

  if (!wallet || limit === null) return <p dir="rtl" className="p-6 text-lg">جارٍ التحميل...</p>;

  const canWithdraw = wallet.balance >= limit && limit > 0;
  const pending = requests.find((r) => r.status === "pending");

  return (
    <main dir="rtl" className="mx-auto min-h-screen max-w-md space-y-6 bg-white p-5 pb-10 text-lg">
      <h1 className="text-2xl font-bold text-kafil-green">محفظتي</h1>

      <section className="rounded-2xl bg-kafil-green p-5 text-white">
        <p className="text-sm text-white/80">الرصيد الحالي</p>
        <p className="text-3xl font-bold text-kafil-gold">{wallet.balance.toLocaleString("ar-DZ")} دج</p>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
          <div><p className="font-bold">{earnings.length}</p><p className="text-white/70">شهادة</p></div>
          <div><p className="font-bold">{wallet.total_earned}</p><p className="text-white/70">إجمالي الأرباح</p></div>
          <div><p className="font-bold">{wallet.total_withdrawn}</p><p className="text-white/70">مسحوب</p></div>
        </div>
      </section>

      <p className="text-sm text-gray-600">حد السحب الحالي: {limit.toLocaleString("ar-DZ")} دج</p>

      {msg && (
        <p className={`rounded-2xl p-4 font-bold ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-kafil-red"}`}>
          {msg.text}
        </p>
      )}

      {pending ? (
        <p className="rounded-2xl bg-kafil-gold/20 p-4 font-bold text-kafil-green">
          بانتظار الإرسال: {pending.amount} دج
        </p>
      ) : (
        <button
          disabled={!canWithdraw || busy}
          onClick={askWithdraw}
          className="flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-kafil-gold text-xl font-bold text-kafil-green disabled:opacity-40"
        >
          اطلب السحب
        </button>
      )}

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-kafil-green">شهاداتي</h2>
        {earnings.length === 0 && <p className="text-gray-500">لا توجد شهادات بعد.</p>}
        {earnings.map((e) => (
          <div key={e.id} className="flex justify-between rounded-xl border p-3">
            <span>{new Date(e.created_at).toLocaleDateString("ar-DZ")}</span>
            <span className="font-bold text-kafil-green">+{e.amount} دج</span>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-kafil-green">سحوباتي</h2>
        {payouts.length === 0 && <p className="text-gray-500">لا توجد سحوبات بعد.</p>}
        {payouts.map((p) => (
          <div key={p.id} className="space-y-1 rounded-xl border p-3">
            <div className="flex justify-between">
              <span>{new Date(p.sent_at).toLocaleDateString("ar-DZ")}</span>
              <span className="font-bold">-{p.amount} دج</span>
            </div>
            <p className="text-sm text-gray-600">رقم العملية: {p.transaction_ref}</p>
            <p className="text-sm text-gray-600">الرصيد بعد السحب: {p.balance_after} دج</p>
          </div>
        ))}
      </section>
    </main>
  );
}
