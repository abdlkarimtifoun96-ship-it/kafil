"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/browser";

type Settings = Record<string, number>;

const FIELDS: { key: string; label: string; hint?: string }[] = [
  { key: "commission_amount", label: "عمولة المنصة من كل عملية ناجحة (دج)" },
  { key: "buyer_escrow_amount", label: "مبلغ ضمان الزبون (دج)" },
  { key: "seller_escrow_amount", label: "مبلغ ضمان البائع (دج)" },
  { key: "courier_witness_fee", label: "أجر المندوب الشاهد (دج)" },
  { key: "delivery_estimate", label: "تكلفة التوصيل التقديرية (دج)" },
  { key: "trust_points_reward", label: "نقاط الثقة عند النجاح" },
  { key: "trust_points_penalty", label: "نقاط الخصم عند الغش" },
  { key: "rating_warn_threshold", label: "عتبة التحذير من التقييم", hint: "مثال: 2" },
  { key: "rating_ban_threshold", label: "عتبة الحظر من التقييم", hint: "مثال: 1" },
  { key: "dispute_review_hours", label: "مدة مراجعة الشكوى (ساعات)" },
  { key: "gift_amount", label: "قيمة هدية البائع عند الحكم للزبون (دج)" },
];

export default function OwnerSettingsPage() {
  const [values, setValues] = useState<Settings | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase()
      .from("settings")
      .select("*")
      .eq("id", 1)
      .single()
      .then(({ data, error }) => {
        if (error) return setMsg({ ok: false, text: "تعذر تحميل الإعدادات: " + error.message });
        setValues(data as Settings);
      });
  }, []);

  const zeroFields = values
    ? FIELDS.filter((f) => Number(values[f.key] ?? 0) === 0)
    : [];

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!values) return;
    setBusy(true);
    setMsg(null);

    const payload: Settings = {};
    for (const f of FIELDS) {
      const n = Number(values[f.key]);
      if (!Number.isFinite(n) || n < 0) {
        setBusy(false);
        return setMsg({ ok: false, text: `قيمة غير صالحة في: ${f.label}` });
      }
      payload[f.key] = n;
    }

    const { data: { user } } = await supabase().auth.getUser();
    const { error } = await supabase()
      .from("settings")
      .update({ ...payload, updated_at: new Date().toISOString(), updated_by: user?.id })
      .eq("id", 1);

    setBusy(false);
    if (error) return setMsg({ ok: false, text: "تعذر الحفظ: " + error.message });
    setMsg({ ok: true, text: "تم حفظ الأسعار، وتظهر الجديدة فوراً في كل التطبيقات." });
  }

  if (!values) return <p className="p-4">جارٍ التحميل...</p>;

  return (
    <form onSubmit={save} className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-kafil-green">مركز التحكم في الأسعار</h1>
        <p className="text-sm text-gray-600">
          كل الأسعار هنا. لا يوجد أي سعر مكتوب يدوياً في أي صفحة أخرى.
        </p>
      </div>

      {zeroFields.length > 0 && (
        <div className="rounded-xl border-2 border-yellow-400 bg-yellow-50 p-4 text-sm text-yellow-900">
          <p className="mb-2 font-bold">تنبيه: هذه الحقول قيمتها صفر</p>
          <ul className="list-inside list-disc space-y-1">
            {zeroFields.map((f) => (
              <li key={f.key}>{f.label}</li>
            ))}
          </ul>
          <p className="mt-2">
            إذا كان الصفر مقصوداً فلا تفعل شيئاً. وإن كان نسياناً فعدّله قبل الحفظ.
          </p>
        </div>
      )}

      {msg && (
        <p className={`rounded p-3 ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
          {msg.text}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((f) => {
          const isZero = Number(values[f.key] ?? 0) === 0;
          return (
            <label key={f.key} className="block space-y-1">
              <span className="flex items-center gap-2 font-bold text-kafil-green">
                {f.label}
                {isZero && (
                  <span className="rounded bg-yellow-200 px-2 py-0.5 text-xs text-yellow-900">صفر</span>
                )}
              </span>
              <input
                type="number"
                min={0}
                step="any"
                value={values[f.key] ?? 0}
                onChange={(e) => setValues({ ...values, [f.key]: Number(e.target.value) })}
                placeholder={f.hint}
                className={`w-full rounded-lg border-2 p-3 text-lg ${
                  isZero ? "border-yellow-400 bg-yellow-50" : "border-kafil-gold"
                }`}
              />
            </label>
          );
        })}
      </div>

      <button
        disabled={busy}
        className="w-full rounded-xl bg-kafil-green p-4 text-lg font-bold text-white disabled:opacity-50"
      >
        {busy ? "جارٍ الحفظ..." : "حفظ جميع الأسعار"}
      </button>
    </form>
  );
}
