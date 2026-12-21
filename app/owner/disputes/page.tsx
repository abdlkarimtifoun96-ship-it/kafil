"use client";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/browser";
import { fetchImeiFull } from "@/app/orders/secure-actions";

type Row = {
  id: string;
  order_id: string;
  reason: string;
  created_at: string;
  orders: {
    products: { title: string; price: number } | null;
    buyer: { full_name: string; phone: string } | null;
    seller: { full_name: string; phone: string } | null;
  } | null;
  imei: string | null;
};

const VERDICTS = [
  { v: "buyer", label: "الحكم للزبون (إرجاع المبلغ)", cls: "bg-kafil-green text-white" },
  { v: "seller", label: "الحكم للبائع", cls: "bg-kafil-red text-white" },
  { v: "middle", label: "حكم وسط (إرجاع لكل طرف)", cls: "bg-kafil-gold text-kafil-green" },
];

export default function OwnerDisputesPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const db = supabase();
    const { data, error } = await db
      .from("disputes")
      .select(`
        id, order_id, reason, created_at,
        orders (
          products (title, price),
          buyer:profiles!orders_buyer_id_fkey (full_name, phone),
          seller:profiles!orders_seller_id_fkey (full_name, phone)
        )
      `)
      .is("admin_verdict", null)
      .order("created_at");
    if (error) return setMsg("تعذر التحميل: " + error.message);

    const withImei = await Promise.all(
      (data ?? []).map(async (d: any) => {
        let imei: string | null = null;
        try { imei = await fetchImeiFull(d.order_id); } catch {}
        return { ...d, imei } as Row;
      })
    );
    setRows(withImei);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function verdict(id: string, v: string) {
    if (!confirm("هل أنت متأكد من هذا الحكم؟ لا يمكن التراجع عنه.")) return;
    setBusy(id);
    setMsg(null);
    const { error } = await supabase().rpc("resolve_dispute", { p_dispute: id, p_verdict: v });
    setBusy(null);
    if (error) return setMsg("تعذر حفظ الحكم: " + error.message);
    setMsg("تم حفظ الحكم.");
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-kafil-green">حل الشكاوى</h1>
      {msg && <p className="rounded bg-kafil-gold/20 p-3">{msg}</p>}
      {rows.length === 0 && <p className="text-gray-500">لا توجد شكاوى مفتوحة.</p>}

      {rows.map((r) => (
        <div key={r.id} className="space-y-4 rounded-xl border p-4">
          <div>
            <p className="font-bold">{r.orders?.products?.title ?? "منتج"}</p>
            <p className="text-sm text-gray-600">
              السبب: {r.reason === "imei_mismatch" ? "عدم تطابق IMEI" : r.reason}
            </p>
          </div>

          <div className="rounded-lg bg-gray-50 p-3 text-sm">
            <p>الزبون: {r.orders?.buyer?.full_name} - <span dir="ltr">{r.orders?.buyer?.phone}</span></p>
            <p>البائع: {r.orders?.seller?.full_name} - <span dir="ltr">{r.orders?.seller?.phone}</span></p>
          </div>

          <div className="rounded-lg border-2 border-kafil-gold p-3">
            <p className="text-sm text-gray-600">IMEI الكامل (للمدير فقط)</p>
            <p className="font-mono text-xl font-bold text-kafil-green">{r.imei ?? "غير متوفر"}</p>
          </div>

          <div className="grid gap-2">
            {VERDICTS.map((x) => (
              <button
                key={x.v}
                disabled={busy === r.id}
                onClick={() => verdict(r.id, x.v)}
                className={`min-h-[48px] rounded-lg font-bold disabled:opacity-50 ${x.cls}`}
              >
                {x.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
