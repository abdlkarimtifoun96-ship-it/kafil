"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/browser";

type Log = {
  id: number;
  actor_role: string | null;
  action: string;
  target_id: string | null;
  target_type: string | null;
  details: Record<string, any> | null;
  created_at: string;
};

const ACTION_AR: Record<string, string> = {
  switch_role: "تبديل الدور للتجربة",
  return_to_owner: "العودة إلى حساب المالك",
  ensure_test_accounts: "تهيئة الحسابات التجريبية",
  reset_test_data: "حذف بيانات التجربة",
  denied_owner_action: "محاولة وصول مرفوضة",
  denied_access: "محاولة دخول مرفوضة",
  create_admin: "إنشاء مشرف",
  update_admin: "تعديل صلاحيات مشرف",
  delete_admin: "حذف مشرف",
  update_settings: "تعديل الأسعار والإعدادات",
  review_deposit: "مراجعة إيداع",
  resolve_dispute: "حكم على شكوى",
  view_imei: "عرض IMEI",
  imei_match: "فحص استلام: مطابق",
  imei_mismatch: "فحص استلام: غير مطابق",
};

const ROLE_AR: Record<string, string> = {
  owner: "المالك",
  admin: "مشرف",
  customer: "زبون",
  seller: "بائع",
  delegate: "مندوب شاهد",
  buyer: "زبون",
  unknown: "غير معروف",
};

const TARGET_AR: Record<string, string> = {
  test_account: "حساب تجريبي",
  admin: "مشرف",
  route: "صفحة",
  settings: "الإعدادات",
  order: "طلبية",
  test_account_role: "دور تجريبي",
};

const ROLE_KEY_AR: Record<string, string> = {
  customer: "زبون",
  seller: "بائع",
  delegate: "مندوب شاهد",
  admin: "مشرف",
  owner: "المالك",
};

function describe(log: Log): string {
  const d = log.details ?? {};
  const parts: string[] = [];

  if (d.to) parts.push(`إلى: ${ROLE_KEY_AR[d.to] ?? d.to}`);
  if (d.path) parts.push(`الصفحة: ${d.path}`);
  if (d.email) parts.push(`البريد: ${d.email}`);
  if (typeof d.verdict === "string") parts.push(`الحكم: ${d.verdict}`);
  if (typeof d.approve === "boolean") parts.push(d.approve ? "مقبول" : "مرفوض");
  if (d.party) parts.push(`الطرف: ${d.party === "buyer" ? "الزبون" : "البائع"}`);
  if (typeof d.match === "boolean") parts.push(d.match ? "الأرقام مطابقة" : "الأرقام مختلفة");
  if (typeof d.is_active === "boolean") parts.push(d.is_active ? "الحساب نشط" : "الحساب موقوف");
  if (typeof d.accounts === "number") parts.push(`عدد الحسابات: ${d.accounts}`);
  if (d.ip) parts.push(`عنوان IP: ${d.ip}`);

  return parts.length ? parts.join(" · ") : "—";
}

export default function AuditPage() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase()
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200)
      .then(({ data, error }) => {
        if (error) setError("تعذر تحميل السجل: " + error.message);
        else setLogs((data ?? []) as Log[]);
      });
  }, []);

  return (
    <div dir="rtl" className="space-y-4">
      <h1 className="text-2xl font-bold text-kafil-green">سجل النشاطات</h1>
      <p className="text-sm text-gray-600">آخر 200 إجراء، الأحدث أولاً.</p>

      {error && <p className="rounded bg-red-50 p-3 text-kafil-red">{error}</p>}
      {!error && logs.length === 0 && <p className="text-gray-500">لا توجد إجراءات مسجلة بعد.</p>}

      <div className="overflow-x-auto">
        <table className="w-full text-right text-sm">
          <thead className="bg-kafil-green text-white">
            <tr>
              <th className="p-3">الوقت</th>
              <th className="p-3">من</th>
              <th className="p-3">الإجراء</th>
              <th className="p-3">الهدف</th>
              <th className="p-3">التفاصيل</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-b align-top">
                <td className="whitespace-nowrap p-3 text-gray-600">
                  {new Date(l.created_at).toLocaleString("ar-DZ")}
                </td>
                <td className="p-3">{ROLE_AR[l.actor_role ?? "unknown"] ?? "غير معروف"}</td>
                <td className="p-3 font-bold text-kafil-green">
                  {ACTION_AR[l.action] ?? "إجراء آخر"}
                </td>
                <td className="p-3">
                  {l.target_type ? TARGET_AR[l.target_type] ?? "عنصر" : "—"}
                  {l.target_id && (
                    <span className="block break-all text-xs text-gray-500">{l.target_id}</span>
                  )}
                </td>
                <td className="p-3 text-gray-700">{describe(l)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
