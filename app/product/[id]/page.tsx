"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase/browser";

type PublicProduct = {
  id: string;
  title: string;
  price: number;
  image_path: string | null;
  imei_masked: string | null;
  seller_phone_masked: string;
};

export default function PublicProductPage() {
  const { id } = useParams<{ id: string }>();
  const [p, setP] = useState<PublicProduct | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    supabase()
      .rpc("public_product_view", { p_product: id })
      .then(({ data }) => {
        if (!data) setMissing(true);
        else setP(data as PublicProduct);
      });
  }, [id]);

  if (missing) return <p dir="rtl" className="p-6 text-lg">المنتج غير متاح</p>;
  if (!p) return <p dir="rtl" className="p-6 text-lg">جارٍ التحميل...</p>;

  const img = p.image_path
    ? supabase().storage.from("product-images").getPublicUrl(p.image_path).data.publicUrl
    : null;

  return (
    <main dir="rtl" className="mx-auto max-w-md space-y-5 bg-white p-5 text-lg">
      {img && <img src={img} alt="" className="w-full rounded-2xl object-cover" />}
      <h1 className="text-2xl font-bold text-kafil-green">{p.title}</h1>
      <p className="text-xl font-bold text-kafil-green">
        {Number(p.price).toLocaleString("ar-DZ")} دج
      </p>

      {p.imei_masked && (
        <p className="rounded-2xl bg-gray-50 p-4">
          رقم IMEI: <span className="font-mono font-bold">{p.imei_masked}</span>
        </p>
      )}

      <p className="rounded-2xl bg-gray-50 p-4">
        هاتف البائع: <span className="font-mono font-bold">{p.seller_phone_masked}</span>
        <br />
        <span className="text-sm text-gray-600">يظهر الرقم كاملاً بعد إيداع الضمان من الطرفين.</span>
      </p>
    </main>
  );
}
