"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/browser";

type Contacts = { whatsapp: string | null; email: string | null };
type Method = "email" | "whatsapp";

const ERR: Record<string, string> = {
  DUPLICATE_REF: "رقم العملية هذا سُجِّل من قبل. تأكد من الرقم في الوصل.",
  BAD_REF: "رقم العملية غير صحيح.",
  BAD_METHOD: "اختر طريقة الإرسال.",
  ALREADY_DEPOSITED: "تم إيداعك مسبقاً.",
  INVALID_STATE: "لا يمكن الإيداع في هذه الحالة.",
  BAD_PATH: "خطأ في رفع الصورة، حاول مرة أخرى.",
};

function translate(raw: string) {
  const key = Object.keys(ERR).find((k) => raw.includes(k));
  return key ? ERR[key] : "حدث خطأ، حاول مرة أخرى.";
}

export default function DepositForm({
  orderId,
  fullName,
  rejected,
  onDone,
}: {
  orderId: string;
  fullName: string;
  rejected: boolean;
  onDone: () => void;
}) {
  const [method, setMethod] = useState<Method | null>(null);
  const [contacts, setContacts] = useState<Contacts | null>(null);
  const [amount, setAmount] = useState<number | null>(null);
  const [ref, setRef] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shortId = orderId.slice(0, 8).toUpperCase();
  const refShown = ref.trim() || "[TRX]";
  const waText = `كفيل - ${fullName} - طلبية #${shortId} - رقم العملية: ${refShown}`;
  const mailSubject = `كفيل - طلبية #${shortId}`;
  const mailBody = `الاسم في كفيل: ${fullName}\nرقم الطلبية: ${shortId}\nرقم العملية: ${refShown}`;
  const refReady = ref.trim().length >= 4;

  useEffect(() => {
    const db = supabase();
    db.rpc("public_contacts").then(({ data }) => setContacts(data as Contacts));
    db.rpc("my_pricing").then(({ data }) => setAmount(Number((data as any)?.escrow_amount ?? 0)));
  }, []);

  async function submit() {
    setError(null);
    if (!method) return setError("اختر طريقة الإرسال أولاً.");
    if (!refReady) return setError("أدخل رقم العملية كما يظهر في الوصل.");

    setBusy(true);
    try {
      const db = supabase();
      const { data: { user } } = await db.auth.getUser();
      if (!user) throw new Error("انتهت الجلسة، سجّل الدخول من جديد");

      let path: string | null = null;
      if (file) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
        path = `${user.id}/${orderId}-${Date.now()}.${ext}`;
        const { error: upErr } = await db.storage.from("receipts").upload(path, file, { contentType: file.type });
        if (upErr) throw new Error("تعذر رفع الصورة");
      }

      const { error } = await db.rpc("submit_deposit_receipt", {
        p_order: orderId,
        p_method: method,
        p_ref: ref.trim(),
        p_path: path,
      });
      if (error) throw new Error(error.message);
      onDone();
    } catch (e: any) {
      setError(translate(e?.message ?? ""));
    } finally {
      setBusy(false);
    }
  }

  const waLink =
    contacts?.whatsapp && refReady
      ? `https://wa.me/${contacts.whatsapp}?text=${encodeURIComponent(waText)}`
      : null;
  const mailLink =
    contacts?.email && refReady
      ? `mailto:${contacts.email}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`
      : null;

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-kafil-green">مبلغ الضمان</h2>
      <p className="text-2xl font-bold text-kafil-gold">{amount ?? "..."} دج</p>

      {rejected && (
        <p className="rounded-2xl bg-red-50 p-3 text-kafil-red">رُفض الوصل السابق، أرسل وصلاً صحيحاً.</p>
      )}

      <p className="text-base text-gray-700">
        1) أرسل المبلغ عبر بريدي موب. 2) من الوصل اضغط زر المشاركة واختر الطريقة التالية.
      </p>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setMethod("email")}
          className={`min-h-[56px] rounded-2xl border-2 font-bold ${
            method === "email" ? "border-kafil-green bg-kafil-green text-white" : "border-gray-200 text-kafil-green"
          }`}
        >
          الإيميل
        </button>
        <button
          type="button"
          onClick={() => setMethod("whatsapp")}
          className={`min-h-[56px] rounded-2xl border-2 font-bold ${
            method === "whatsapp" ? "border-kafil-green bg-kafil-green text-white" : "border-gray-200 text-kafil-green"
          }`}
        >
          واتساب (الأسهل)
        </button>
      </div>

      {method === "email" && contacts?.email && (
        <div className="space-y-2 rounded-2xl bg-gray-50 p-4 text-base">
          <p>ابعث الوصل إلى إيميل كفيل:</p>
          <p dir="ltr" className="break-all font-bold text-kafil-green">{contacts.email}</p>
        </div>
      )}

      {method === "whatsapp" && contacts?.whatsapp && (
        <div className="space-y-2 rounded-2xl bg-gray-50 p-4 text-base">
          <p>ابعث الوصل واتساب لكفيل على:</p>
          <p dir="ltr" className="font-bold text-kafil-green">+{contacts.whatsapp}</p>
          <p>اكتب معه رسالة بهذا الشكل:</p>
          <p className="rounded bg-white p-2 text-sm">{waText}</p>
        </div>
      )}

      {method && (
        <label className="block space-y-2">
          <span className="font-bold text-kafil-green">رقم العملية (Référence) - إجباري</span>
          <input
            dir="ltr"
            value={ref}
            onChange={(e) => setRef(e.target.value)}
            className="w-full rounded-2xl border-2 border-gray-200 p-4 text-lg outline-none focus:border-kafil-green"
          />
        </label>
      )}

      {method && (
        <label className="block space-y-2">
          <span className="font-bold text-kafil-green">صورة الوصل (اختياري)</span>
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
      )}

      {method && refReady && (method === "whatsapp" ? waLink : mailLink) && (
        <a
          href={(method === "whatsapp" ? waLink : mailLink) as string}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[56px] w-full items-center justify-center rounded-2xl border-2 border-kafil-gold font-bold text-kafil-green"
        >
          {method === "whatsapp" ? "فتح واتساب كفيل برسالة جاهزة" : "فتح الإيميل برسالة جاهزة"}
        </a>
      )}

      {error && <p className="rounded-2xl bg-red-50 p-4 font-bold text-kafil-red">{error}</p>}

      <button
        type="button"
        disabled={busy || !method || !refReady}
        onClick={submit}
        className="flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-kafil-gold text-xl font-bold text-kafil-green disabled:opacity-40"
      >
        {busy ? "جارٍ الإرسال..." : "تأكيد الإيداع"}
      </button>
    </div>
  );
}
