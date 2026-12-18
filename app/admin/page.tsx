"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/browser";

const MODULES = [
  { key: "can_manage_users", label: "المستخدمون", href: "/admin/users" },
  { key: "can_manage_deals", label: "الصفقات", href: "/admin/deals" },
  { key: "can_manage_disputes", label: "النزاعات", href: "/admin/disputes" },
  { key: "can_manage_witnesses", label: "الشهود", href: "/admin/witnesses" },
  { key: "can_view_finance", label: "المالية", href: "/admin/finance" },
  { key: "can_manage_support", label: "الدعم", href: "/admin/support" },
] as const;

export default function AdminHome() {
  const [perms, setPerms] = useState<Record<string, boolean> | null>(null);

  useEffect(() => {
    (async () => {
      const db = supabase();
      const { data: { user } } = await db.auth.getUser();
      if (!user) return;
      const { data } = await db.from("admin_permissions").select("*").eq("admin_id", user.id).single();
      setPerms((data ?? {}) as Record<string, boolean>);
    })();
  }, []);

  if (!perms) return null;

  return (
    <main dir="rtl" className="min-h-screen bg-white p-6">
      <h1 className="mb-4 text-2xl font-bold text-kafil-green">لوحة المشرف</h1>
      <div className="grid grid-cols-2 gap-3">
        {MODULES.filter((m) => perms[m.key]).map((m) => (
          <Link key={m.key} href={m.href} className="rounded-xl border-2 border-kafil-gold p-4 text-center font-bold text-kafil-green">
            {m.label}
          </Link>
        ))}
      </div>
      {Object.values(perms).every((v) => v === false) && (
        <p className="mt-4 text-gray-500">لم يُمنح لك أي صلاحية بعد.</p>
      )}
    </main>
  );
}
