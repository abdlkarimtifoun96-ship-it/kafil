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
  kafil_whatsapp_number: string | null;
  kafil_email: string | null;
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

    const wa = (v.kafil_whatsapp_number ?? "").replace(/\D/g, "");
    if (!/^213[567]\d{8}$/.test(wa))
      return setMsg({ ok: false, text: "رقم واتساب يجب أن يبدأ بـ 213 ويتكون من 12 رقماً، مثال: 213555123456" });

    const email = (v.kafil_email ?? "").trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg({ ok: false, text: "البريد الإلكتروني غير صالح." });

    setBusy(true);
    setMsg(null);

    const { error: e1 } = await supabase().rpc("update_pricing", {
      p_seller_escrow: Number(v.seller_escrow_amount),
      p_buyer_escrow: Number(v.buyer_escrow_amount),
      p_commission: Number(v.commission_amount),
      p_kafil_share: Number(v.kafil_share),
      p_witness_share: Number(v.witness_share),
      p_withdrawal_limit: Number(v.withdrawal_limit),
    });
    if (e1) {
      setBusy(false);
      return setMsg({ ok: false, text: "تعذر حفظ الأرقام: " + e1.message });
    }

    const { error: e2 } = await supabase()
      .from("settings")
      .update({ kafil_whatsapp_number: wa, kafil_email: email })
      .eq("id", 1);

    setBusy(false);
    if (e2) return setMsg({ ok: false, text: "تعذر حفظ بيانات التواصل: " + e2.message });
    setMsg({ ok: true, text: "تم الحفظ، وتظهر الجديدة فوراً لكل الصفات." });
  }

  if (!v) return <p className="p-4">جارٍ التحميل...</p>;

  return (
    <form onSubmit={save} dir="rtl" className="space-y-6">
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
        مجموع الحصتين: {split} دج من أصل العمولة {v.commission_amount} دج
        {!splitOk && "، يجب أن يتساويا قبل الحفظ."}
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
              value={v[f.key] as number}
              onChange={(e) => setV({ ...v, [f.key]: Number(e.target.value) })}
              className="w-full rounded-lg border-2 border-kafil-gold p-3 text-lg"
            />
          </label>
        ))}
      </div>

      <div className="space-y-4 rounded-xl border-2 border-kafil-gold p-4">
        <h2 className="text-xl font-bold text-kafil-green">بيانات التواصل مع كفيل</h2>
        <label className="block space-y-1">
          <span className="font-bold text-kafil-green">رقم واتساب كفيل (بالصيغة الدولية)</span>
          <input
            dir="ltr"
            inputMode="numeric"
            placeholder="213555123456"
            value={v.kafil_whatsapp_number ?? ""}
            onChange={(e) => setV({ ...v, kafil_whatsapp_number: e.target.value })}
            className="w-full rounded-lg border-2 border-kafil-gold p-3 text-lg"
          />
        </label>
        <label className="block space-y-1">
          <span className="font-bold text-kafil-green">إيميل كفيل</span>
          <input
            dir="ltr"
            type="email"
            value={v.kafil_email ?? ""}
            onChange={(e) => setV({ ...v, kafil_email: e.target.value })}
            className="w-full rounded-lg border-2 border-kafil-gold p-3 text-lg"
          />
        </label>
      </div>

      <button
        disabled={busy}
        className="w-full rounded-xl bg-kafil-green p-4 text-lg font-bold text-white disabled:opacity-50"
      >
        {busy ? "جارٍ الحفظ..." : "حفظ"}
      </button>
    </form>
  );
}
