"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/browser";

export default function OwnerOverview() {
  const [s, setS] = useState({ users: 0, today: 0, week: 0, admins: 0 });

  useEffect(() => {
    (async () => {
      const db = supabase();
      const since = (days: number) => new Date(Date.now() - days * 864e5).toISOString();
      const [users, today, week, admins] = await Promise.all([
        db.from("profiles").select("*", { count: "exact", head: true }),
        db.from("profiles").select("*", { count: "exact", head: true }).gte("created_at", since(1)),
        db.from("profiles").select("*", { count: "exact", head: true }).gte("created_at", since(7)),
        db.from("admin_permissions").select("*", { count: "exact", head: true }).eq("is_active", true),
      ]);
      setS({
        users: users.count ?? 0,
        today: today.count ?? 0,
        week: week.count ?? 0,
        admins: admins.count ?? 0,
      });
    })();
  }, []);

  const card = (label: string, value: number) => (
    <div className="rounded-xl border border-kafil-gold/40 p-4 text-center">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-2xl font-bold text-kafil-green">{value}</p>
    </div>
  );

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-kafil-green">لوحة المالك</h1>
      <div className="grid grid-cols-2 gap-3">
        {card("إجمالي المستخدمين", s.users)}
        {card("جدد اليوم", s.today)}
        {card("جدد هذا الأسبوع", s.week)}
        {card("مشرفون نشطون", s.admins)}
      </div>
      <p className="text-sm text-gray-500">إحصائيات الصفقات والنزاعات والعمولات ستُضاف بعد بناء جداولها.</p>
    </div>
  );
}
