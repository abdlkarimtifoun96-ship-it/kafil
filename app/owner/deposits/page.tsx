"use client";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/browser";

type Item = {
  id: string;
  order_id: string;
  party: string;
  file_path: string | null;
  created_at: string;
  method: string | null;
  transaction_ref: string | null;
  expected_amount: number | null;
  profiles: { full_name: string } | null;
  url?: string | null;
};

const METHOD_AR: Record<string, string> = {
  email: "إيميل كفيل",
  whatsapp: "واتساب كفيل",
};

export default function OwnerDepositsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const db = supabase();
    const { data, error } = await db
      .from("deposit_receipts")
      .select("id,order_id,party,file_path,created_at,method,transaction_ref,expected_amount,profiles!deposit_receipts_user_id_fkey(full_name)")
      .eq("status", "pending")
      .order("created_at");
    if (error) return setMsg("تعذر التحميل: " + error.message);

    const withUrls = await Promise.all(
      (data ?? []).map(async (r: any) => {
        let url: string | null = null;
        if (r.file_path) {
          const { data: s } = await db.storage.from("receipts").createSignedUrl(r.file_path, 600);
          url = s?.signedUrl ?? null;
        }
        return { ...r, url } as Item;
      })
    );
    setItems(withUrls);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function decide(id: string, approve: boolean) {
    setBusy(id);
    setMsg(null);
    const { error } = await supabase().rpc("review_deposit", { p_receipt: id, p_approve: approve });
    setBusy(null);
    if (error) return setMsg("تعذر الحفظ: " + error.message);
    setMsg(approve ? "تم قبول الإيداع." : "تم رفض الإيداع.");
    load();
  }

  return (
    <div dir="rtl" className="space-y-6">
      <h1 className="text-2xl font-bold text-kafil-green">تأكيد الإيداعات</h1>
      <p className="text-sm text-gray-600">
        طابق رقم العملية مع الوصل الذي وصلك على الإيميل أو الواتساب، ثم قرر.
      </p>
      {msg && <p className="rounded bg-kafil-gold/20 p-3">{msg}</p>}
      {items.length === 0 && <p className="text-gray-500">لا توجد إيداعات بانتظار المراجعة.</p>}

      {items.map((r) => (
        <div key={r.id} className="space-y-3 rounded-xl border p-4">
          <div className="flex justify-between text-sm">
            <span className="font-bold">{r.party === "buyer" ? "إيداع الزبون" : "إيداع البائع"}</span>
            <span className="text-gray-500">{new Date(r.created_at).toLocaleString("ar-DZ")}</span>
          </div>

          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt className="text-gray-500">طريقة الإرسال</dt>
            <dd className="font-bold">{METHOD_AR[r.method ?? ""] ?? "غير محددة"}</dd>
            <dt className="text-gray-500">رقم العملية</dt>
            <dd dir="ltr" className="font-mono font-bold">{r.transaction_ref ?? "—"}</dd>
            <dt className="text-gray-500">الاسم في كفيل</dt>
            <dd className="font-bold">{r.profiles?.full_name ?? "—"}</dd>
            <dt className="text-gray-500">المبلغ المتوقع</dt>
            <dd className="font-bold">{r.expected_amount ?? "—"} دج</dd>
            <dt className="text-gray-500">رقم الطلبية</dt>
            <dd dir="ltr" className="font-mono text-xs">{r.order_id.slice(0, 8).toUpperCase()}</dd>
          </dl>

          {r.url && (
            <a href={r.url} target="_blank" rel="noreferrer">
              <img src={r.url} alt="صورة الوصل" className="max-h-96 w-full rounded-lg border object-contain" />
            </a>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              disabled={busy === r.id}
              onClick={() => decide(r.id, true)}
              className="min-h-[48px] rounded-lg bg-kafil-green font-bold text-white disabled:opacity-50"
            >
              قبول
            </button>
            <button
              disabled={busy === r.id}
              onClick={() => decide(r.id, false)}
              className="min-h-[48px] rounded-lg bg-kafil-red font-bold text-white disabled:opacity-50"
            >
              رفض
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
