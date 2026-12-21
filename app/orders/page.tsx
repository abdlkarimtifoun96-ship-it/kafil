"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/browser";

type Row = { id: string; status: string; products: { title: string; price: number } | null };

const LABEL: Record<string, string> = {
  pending: "بانتظار الإيداع والتعيين",
  accepted: "تم تعيين المندوب",
  delivered: "وصل إلى الزبون",
  completed: "مكتمل",
  disputed: "شكوى مفتوحة",
  cancelled: "ملغي",
};

export default function OrdersPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    (async () => {
      const db = supabase();
      const { data: { user } } = await db.auth.getUser();
      if (!user) return router.replace("/login");
      const { data, error } = await db
        .from("orders")
        .select("id, status, products(title, price)")
        .order("created_at", { ascending: false });
      setRows(error ? [] : ((data ?? []) as unknown as Row[]));
    })();
  }, [router]);

  if (rows === null) return <p className="p-6 text-lg">جارٍ التحميل...</p>;

  return (
    <main dir="rtl" className="mx-auto min-h-screen max-w-md space-y-4 bg-white p-5 text-lg">
      <h1 className="text-2xl font-bold text-kafil-green">طلباتي</h1>
      {rows.length === 0 && (
        <p className="rounded-2xl bg-gray-50 p-4 text-gray-600">لا توجد طلبات بعد.</p>
      )}
      {rows.map((o) => (
        <Link key={o.id} href={`/orders/${o.id}`} className="block rounded-2xl border-2 border-gray-200 p-4">
          <p className="font-bold">{o.products?.title ?? "منتج"}</p>
          <p className="text-kafil-green">{Number(o.products?.price ?? 0).toLocaleString("ar-DZ")} دج</p>
          <span className="mt-2 inline-block rounded-full bg-kafil-gold/20 px-3 py-1 text-sm text-kafil-green">
            {LABEL[o.status] ?? o.status}
          </span>
        </Link>
      ))}
    </main>
  );
}
