"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/browser";

export default function DashboardPage() {
  const router = useRouter();
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const db = supabase();
      const { data: { user } } = await db.auth.getUser();
      if (!user) return router.replace("/login");

      const { data: p } = await db
        .from("profiles").select("full_name, role, verification_status")
        .eq("id", user.id).single();
      if (!p) return router.replace("/login");
if (p.role === "owner") return router.replace("/owner");
if (p.role === "admin") return router.replace("/admin");
      if (p.role !== "customer" && p.verification_status !== "verified")
        return router.replace("/verify");
if (p.role === "seller") return router.replace("/seller");
      setName(p.full_name);
    })();
  }, [router]);

  if (!name) return null;
  return (
    <main dir="rtl" className="p-6">
      <h1 className="text-2xl font-bold text-kafil-green">مرحباً {name}</h1>
      <p className="mt-2 text-gray-500">صفحة محفظتي ستُبنى في الواجهة القادمة.</p>
    </main>
  );
}
