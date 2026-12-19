"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/browser";
import { createAdmin, updateAdmin, deleteAdmin } from "@/app/owner/actions";
import PasswordInput from "@/components/PasswordInput";
const PERMS = [
  ["can_manage_users", "إدارة المستخدمين"],
  ["can_manage_deals", "إدارة الصفقات"],
  ["can_manage_disputes", "إدارة النزاعات"],
  ["can_manage_witnesses", "إدارة الشهود"],
  ["can_view_finance", "عرض المالية"],
  ["can_manage_support", "إدارة الدعم"],
] as const;

type Row = {
  admin_id: string; email: string | null; is_active: boolean; expires_at: string | null;
  [key: string]: any;
};

export default function AdminsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const { data } = await supabase().from("admin_permissions").select("*").order("created_at");
    setRows((data ?? []) as Row[]);
  }
  useEffect(() => { load(); }, []);

  async function run(action: () => Promise<void>, ok: string) {
    setMsg(null);
    try { await action(); setMsg(ok); await load(); }
    catch (e: any) { setMsg(e.message); }
  }

  const permBoxes = (r?: Row) => (
    <div className="grid grid-cols-2 gap-2 text-sm">
      {PERMS.map(([key, label]) => (
        <label key={key} className="flex gap-2">
          <input type="checkbox" name={key} defaultChecked={!!r?.[key]} /> {label}
        </label>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-kafil-green">المشرفون</h1>
      {msg && <p className="rounded bg-kafil-gold/20 p-3">{msg}</p>}

      <form
        className="space-y-3 rounded-xl border p-4"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          run(() => createAdmin(fd), "تم إنشاء المشرف");
          e.currentTarget.reset();
        }}
      >
        <h2 className="font-bold">منح حساب مشرف جديد</h2>
        <input name="full_name" required placeholder="الاسم" className="w-full rounded border p-2" />
        <input name="email" type="email" required placeholder="البريد الإلكتروني" className="w-full rounded border p-2" />
        <PasswordInput name="password" required minLength={8} placeholder="كلمة مرور مؤقتة (8 أحرف على الأقل)" className="w-full rounded border p-2" />
        <label className="text-sm">تاريخ الانتهاء (اختياري)
          <input name="expires_at" type="date" className="mt-1 block w-full rounded border p-2" />
        </label>
        {permBoxes()}
        <button className="w-full rounded bg-kafil-green p-3 font-bold text-white">إنشاء المشرف</button>
      </form>

      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.admin_id} className="rounded-xl border p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold">{r.email}</p>
                <p className="text-sm">{r.is_active ? "نشط" : "موقوف"}</p>
              </div>
              <button
                className="rounded bg-red-600 px-3 py-1 text-sm text-white"
                onClick={() => {
                  if (confirm("هل تريد حذف هذا المشرف نهائياً؟"))
                    run(() => deleteAdmin(r.admin_id), "تم حذف المشرف");
                }}
              >
                حذف
              </button>
            </div>

            <details>
              <summary className="cursor-pointer text-kafil-gold">تعديل الصلاحيات</summary>
              <form
                className="mt-3 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  run(() => updateAdmin(r.admin_id, fd), "تم الحفظ");
                }}
              >
                {permBoxes(r)}
                <input name="expires_at" type="date" defaultValue={r.expires_at?.slice(0, 10) ?? ""} className="w-full rounded border p-2" />
                <label className="flex gap-2 text-sm">
                  <input type="checkbox" name="is_active" defaultChecked={r.is_active} /> الحساب نشط
                </label>
                <button className="w-full rounded bg-kafil-green p-2 font-bold text-white">حفظ</button>
              </form>
            </details>
          </div>
        ))}
      </div>
    </div>
  );
}
