"use client";
import { useEffect, useState } from "react";
import { fetchImeiMasked, submitReceiveCheck } from "@/app/orders/secure-actions";

export default function ReceiveCheck({
  orderId,
  onDone,
}: {
  orderId: string;
  onDone: (match: boolean) => void;
}) {
  const [masked, setMasked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchImeiMasked(orderId)
      .then(setMasked)
      .catch(() => setError("تعذر تحميل بيانات الجهاز"));
  }, [orderId]);

  async function answer(match: boolean) {
    setBusy(true);
    setError(null);
    try {
      await submitReceiveCheck(orderId, match);
      onDone(match);
    } catch {
      setError("تعذر تسجيل الإجابة، حاول مرة أخرى");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section dir="rtl" className="space-y-5 text-lg">
      <h2 className="text-xl font-bold text-kafil-green">
        قارن آخر 4 أرقام في الجهاز مع آخر 4 أرقام في كفيل
      </h2>

      <p className="rounded-2xl bg-kafil-gold/10 p-4 text-center font-mono text-2xl font-bold text-kafil-green">
        {masked ?? "..."}
      </p>

      <p className="text-gray-700">
        اكتب <span className="font-bold">*#06#</span> في الجهاز لترى رقم IMEI.
      </p>

      {error && <p className="rounded-2xl bg-red-50 p-4 font-bold text-kafil-red">{error}</p>}

      <button
        type="button"
        disabled={busy || !masked}
        onClick={() => answer(true)}
        className="flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-kafil-green text-xl font-bold text-white disabled:opacity-50"
      >
        الأرقام مطابقة
      </button>
      <button
        type="button"
        disabled={busy || !masked}
        onClick={() => answer(false)}
        className="flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-kafil-red text-xl font-bold text-white disabled:opacity-50"
      >
        الأرقام مختلفة - أريد إرجاعها
      </button>
    </section>
  );
}
