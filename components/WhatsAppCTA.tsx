"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/browser";

export default function WhatsAppCTA() {
  const [num, setNum] = useState<string | null>(null);

  useEffect(() => {
    supabase().rpc("public_contacts").then(({ data }) => {
      setNum((data as { whatsapp: string | null } | null)?.whatsapp ?? null);
    });
  }, []);

  if (!num) return null;

  const text = encodeURIComponent("السلام عليكم، أريد الاستفسار عن تطبيق كفيل");
  return (
    <div className="w-full space-y-2">
      <a
        href={`https://wa.me/${num}?text=${text}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-kafil-green text-lg font-bold text-white"
      >
        استفسر عبر واتساب
      </a>
      <p className="text-center text-sm text-gray-600">لأي سؤال قبل التسجيل، راسلنا واتساب</p>
    </div>
  );
}
