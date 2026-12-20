"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/browser";
import KafilLogo from "@/components/KafilLogo";

type Profile = {
  full_name: string;
  store_name: string | null;
  store_image_path: string | null;
  verification_status: string;
  badge: string | null;
  balance: number;
};

type Product = {
  id: string;
  title: string;
  price: number;
  quantity: number;
  status: "pending" | "published" | "sold" | "rejected";
  image_path: string | null;
};

const STATUS_LABEL: Record<Product["status"], string> = {
  pending: "قيد المراجعة",
  published: "منشور",
  sold: "مباع",
  rejected: "مرفوض",
};

const STATUS_STYLE: Record<Product["status"], string> = {
  pending: "bg-kafil-gold/20 text-kafil-green",
  published: "bg-green-100 text-green-800",
  sold: "bg-gray-200 text-gray-700",
  rejected: "bg-red-100 text-kafil-red",
};

export default function SellerHome() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    (async () => {
      const db = supabase();
      const { data: { user } } = await db.auth.getUser();
      if (!user) return router.replace("/login");

      const { data: p } = await db
        .from("profiles")
        .select("role, full_name, store_name, store_image_path, verification_status, badge, balance")
        .eq("id", user.id)
        .single();
      if (!p || p.role !== "seller") return router.replace("/dashboard");

      setProfile(p as Profile);

      const { data: items } = await db
        .from("products")
        .select("id, title, price, quantity, status, image_path")
        .eq("seller_id", user.id)
        .order("created_at", { ascending: false });
      setProducts((items ?? []) as Product[]);
    })();
  }, [router]);

  if (!profile) return <p className="p-6 text-lg">جارٍ التحميل...</p>;

  const verified = profile.verification_status === "verified";
  const isGold = profile.badge === "gold";
  const storeImage = profile.store_image_path
    ? supabase().storage.from("store-images").getPublicUrl(profile.store_image_path).data.publicUrl
    : null;

  return (
    <main dir="rtl" className="mx-auto min-h-screen max-w-md bg-white pb-10 text-lg">
      <header className="space-y-4 bg-kafil-green p-5 text-white">
        <div className="flex items-center gap-4">
          <KafilLogo size={52} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xl font-bold">{profile.store_name ?? profile.full_name}</p>
            {isGold && verified && (
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-kafil-gold px-3 py-1 text-sm font-bold text-kafil-green">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3z" />
                </svg>
                بائع موثق
              </span>
            )}
          </div>
          {storeImage && (
            <img src={storeImage} alt="" className="h-14 w-14 rounded-2xl border-2 border-kafil-gold object-cover" />
          )}
        </div>

        <div className="rounded-2xl bg-white/10 p-4">
          <p className="text-sm text-white/80">رصيد الضمان الحالي</p>
          <p className="text-3xl font-bold text-kafil-gold">
            {Number(profile.balance).toLocaleString("ar-DZ")} دج
          </p>
        </div>
      </header>

      <div className="space-y-6 p-5">
        {!verified && (
          <div className="rounded-2xl border-2 border-kafil-gold bg-kafil-gold/10 p-4">
            <p className="font-bold text-kafil-green">حسابك بانتظار التوثيق</p>
            <p className="mt-1 text-base text-gray-700">لا يمكنك نشر منتجات قبل التوثيق.</p>
            <Link href="/verify" className="mt-3 inline-block font-bold text-kafil-green underline">
              رفع وثائق التوثيق
            </Link>
          </div>
        )}

        <Link
          href="/seller/products/new"
          aria-disabled={!verified}
          className={`flex min-h-[56px] w-full items-center justify-center rounded-2xl text-xl font-bold text-white ${
            verified ? "bg-kafil-green" : "pointer-events-none bg-gray-400"
          }`}
        >
          إضافة منتج جديد
        </Link>

        <section className="grid grid-cols-3 gap-3 text-center">
          {[
            { label: "طلبات جديدة" },
            { label: "مقبولة" },
            { label: "مرفوضة" },
          ].map((c) => (
            <div key={c.label} className="rounded-2xl border border-kafil-gold/40 p-3">
              <p className="text-2xl font-bold text-kafil-green">0</p>
              <p className="mt-1 text-sm text-gray-600">{c.label}</p>
            </div>
          ))}
        </section>
        <p className="-mt-3 text-sm text-gray-500">تُحسب الأرقام بعد بناء نظام الطلبات.</p>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-kafil-green">متجري</h2>

          {products.length === 0 && (
            <p className="rounded-2xl bg-gray-50 p-4 text-gray-600">لم تنشر أي منتج بعد.</p>
          )}

          {products.map((p) => {
            const img = p.image_path
              ? supabase().storage.from("product-images").getPublicUrl(p.image_path).data.publicUrl
              : null;
            return (
              <div key={p.id} className="flex gap-3 rounded-2xl border border-gray-200 p-3">
                {img ? (
                  <img src={img} alt="" className="h-20 w-20 shrink-0 rounded-xl object-cover" />
                ) : (
                  <div className="h-20 w-20 shrink-0 rounded-xl bg-gray-100" />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate font-bold">{p.title}</p>
                  <p className="text-kafil-green">
                    {Number(p.price).toLocaleString("ar-DZ")} دج · الكمية {p.quantity}
                  </p>
                  <span className={`inline-block rounded-full px-3 py-0.5 text-sm ${STATUS_STYLE[p.status]}`}>
                    {STATUS_LABEL[p.status]}
                  </span>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </main>
  );
}
