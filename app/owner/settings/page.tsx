"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/browser";

type S = {
  seller_escrow_amount: number;
  buyer_escrow_amount: number;
  commission_amount: number;
  kafil_share: number;
  witness_share: number;
  withdrawal_limit: number;
};

const FIELDS: { key: keyof S; label: string }[] = [
  { key: "seller_escrow_amount", label: "مبلغ ضمان البائع (دج)" },
  { key: "buyer_escrow_amount", label: "مبلغ ضمان الزبون (دج)" },
  { key: "commission_amount", label: "إجمالي العمولة (دج)" },
  { key: "kafil_share", label: "حصة كفيل من العمولة (دج)" },
  { key: "witness_share", label: "حصة المندوب الشاهد عن كل شهادة (دج)" },
  { key: "withdrawal_limit", label: "حد السحب (دج)" },
];

export default function OwnerSettingsPage() {
  const [v, setV] = useState<S | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase().from("settings").select("*").eq("id", 1).single().then(({ data, error }) => {
      if (error) return setMsg({ ok: false, text: error.message });
      setV(data as S);
    });
  }, []);

  const split = v ? Number(v.kafil_share) + Number(v.witness_share) : 0;
  const splitOk = v ? split === Number(v.commission_amount) : true;
  const zeroFields = v ? FIELDS.filter((f) => Number(v[f.key]) === 0) : [];

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!v) return;
    if (!splitOk) return setMsg({ ok: false, text: "مجموع حصة كفيل وحصة المندوب يجب أن يساوي إجمالي العمولة." });
    setBusy(true);
    setMsg(null);
    const { error } = await supabase().rpc("update_pricing", {
      p_seller_escrow: Number(v.seller_escrow_amount),
      p_buyer_escrow: Number(v.buyer_escrow_amount),
      p_commission: Number(v.commission_amount),
      p_kafil_share: Number(v.kafil_share),
      p_witness_share: Number(v.witness_share),
      p_withdrawal_limit: Number(v.withdrawal_limit),
    });
    setBusy(false);
    if (error) return setMsg({ ok: false, text: "تعذر الحفظ: " + error.message });
    setMsg({ ok: true, text: "تم حفظ الأرقام، وتظهر الجديدة فوراً لكل طرف حسب صفته." });
  }

  if (!v) return <p className="p-4">جارٍ التحميل...</p>;

  return (
    <form onSubmit={save} dir="rtl" className="space-y-5">
      <h1 className="text-2xl font-bold text-kafil-green">مركز التحكم في الأسعار</h1>

      {zeroFields.length > 0 && (
        <div className="rounded-xl border-2 border-yellow-400 bg-yellow-50 p-4 text-sm">
          <p className="mb-2 font-bold">تنبيه: هذه الحقول قيمتها صفر</p>
          <ul className="list-inside list-disc">
            {zeroFields.map((f) => <li key={f.key}>{f.label}</li>)}
          </ul>
        </div>
      )}

      <div className={`rounded-xl p-4 text-sm ${splitOk ? "bg-green-50" : "bg-red-50 text-kafil-red"}`}>
        مجموع الحصتين: {split} دج من أصل إجمالي العمولة {v.commission_amount} دج
        {!splitOk && " ، يجب أن يتساويا قبل الحفظ."}
      </div>

      {msg && (
        <p className={`rounded p-3 ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-kafil-red"}`}>
          {msg.text}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <label key={f.key} className="block space-y-1">
            <span className="font-bold text-kafil-green">{f.label}</span>
            <input
              type="number"
              min={0}
              step="any"
              value={v[f.key]}
              onChange={(e) => setV({ ...v, [f.key]: Number(e.target.value) })}
              className="w-full rounded-lg border-2 border-kafil-gold p-3 text-lg"
            />
          </label>
        ))}
      </div>

      <button
        disabled={busy}
        className="w-full rounded-xl bg-kafil-green p-4 text-lg font-bold text-white disabled:opacity-50"
      >
        {busy ? "جارٍ الحفظ..." : "حفظ الأرقام"}
      </button>
    </form>
  );
}
