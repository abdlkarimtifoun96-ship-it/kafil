"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import imageCompression from "browser-image-compression";
import QRCode from "qrcode";
import { supabase } from "@/lib/supabase/browser";

type ProductType = "small" | "wholesale" | "electronics" | "used" | "auction";

const TYPES: { v: ProductType; l: string }[] = [
  { v: "small", l: "صغيرة" },
  { v: "wholesale", l: "جملة" },
  { v: "electronics", l: "إلكترونيات" },
  { v: "used", l: "مستعمل" },
  { v: "auction", l: "مزاد" },
];

const CONDITIONS = [
  { v: "new", l: "جديد" },
  { v: "like_new", l: "كالجديد" },
  { v: "good", l: "مستعمل جيد" },
  { v: "defective", l: "فيه عيب" },
];

type Form = {
  title: string;
  price: string;
  quantity: string;
  product_type: ProductType;
  imei: string;
  is_opened: string;
  battery_swollen: string;
  packing_list: string;
  expected_weight: string;
  carton_count: string;
  condition: string;
  defect_description: string;
  auction_hours: string;
  highest_bid: string;
};

const EMPTY: Form = {
  title: "",
  price: "",
  quantity: "1",
  product_type: "small",
  imei: "",
  is_opened: "",
  battery_swollen: "",
  packing_list: "",
  expected_weight: "",
  carton_count: "",
  condition: "",
  defect_description: "",
  auction_hours: "24",
  highest_bid: "0",
};

// كاميرا الهاتف لا تُجبر على الالتقاط المباشر في كل المتصفحات،
// لذلك نرفض الصورة إن كان عمرها أكثر من 15 دقيقة، وهذا رادع وليس ضماناً كاملاً.
const RECENT_MS = 15 * 60 * 1000;

function fileExt(file: File, fallback: string) {
  return file.name.split(".").pop()?.toLowerCase() || fallback;
}

async function videoSeconds(file: File): Promise<number> {
  const url = URL.createObjectURL(file);
  const v = document.createElement("video");
  v.preload = "metadata";
  v.src = url;
  try {
    await new Promise<void>((resolve, reject) => {
      v.onloadedmetadata = () => resolve();
      v.onerror = () => reject(new Error("video"));
    });
    return v.duration;
  } catch {
    return 0;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function must(p: PromiseLike<{ error: any }>) {
  const { error } = await p;
  if (error) throw error;
}

export default function NewProductPage() {
  const router = useRouter();
  const [uid, setUid] = useState<string | null>(null);
  const [productId] = useState(() => crypto.randomUUID());
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [f, setF] = useState<Form>(EMPTY);
  const [photo, setPhoto] = useState<File | null>(null);
  const [deviceVideo, setDeviceVideo] = useState<File | null>(null);
  const [packVideo, setPackVideo] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ qr: string; reward: number } | null>(null);

  useEffect(() => {
    supabase().auth.getUser().then(({ data: { user } }) => {
      if (!user) router.replace("/login");
      else setUid(user.id);
    });
  }, [router]);

  const set =
    (k: keyof Form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setF((prev) => ({ ...prev, [k]: e.target.value }));

  function pickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    if (Date.now() - file.lastModified > RECENT_MS) {
      setPhoto(null);
      return setError("هذه الصورة قديمة. صوّر المنتج الآن بالكاميرا.");
    }
    setError(null);
    setPhoto(file);
  }

  function checkStep1(): string | null {
    if (!photo) return "التقط صورة المنتج بالكاميرا أولاً.";
    if (f.title.trim().length < 3) return "أدخل اسم المنتج (3 أحرف على الأقل).";
    if (!(Number(f.price) > 0)) return "أدخل سعراً صحيحاً بالدينار.";
    const qty = Number(f.quantity);
    if (!Number.isInteger(qty) || qty < 1) return "الكمية يجب أن تكون عدداً صحيحاً 1 أو أكثر.";
    return null;
  }

  async function checkStep2(): Promise<string | null> {
    switch (f.product_type) {
      case "electronics": {
        if (!/^\d{15}$/.test(f.imei)) return "رقم IMEI يجب أن يتكون من 15 رقماً.";
        if (!f.is_opened) return "حدد هل الجهاز مفتوح.";
        if (!f.battery_swollen) return "حدد هل البطارية منفوخة.";
        if (!deviceVideo) return "صوّر فيديو الجهاز وهو يشتغل ويشحن.";
        const s = await videoSeconds(deviceVideo);
        if (s < 30) return setError("فيديو الجهاز يجب ألا يقل عن 30 ثانية.");
        return null;
      }
      case "wholesale":
        if (f.packing_list.trim().length < 3) return "اكتب قائمة التعبئة، مثال: 50 أحمر M.";
        if (!(Number(f.expected_weight) > 0)) return "أدخل الوزن المتوقع بالكيلوغرام.";
        if (!(Number(f.carton_count) >= 1)) return "أدخل عدد الكراتين.";
        return null;
      case "used":
        if (!f.condition) return "اختر حالة الاستعمال.";
        if (f.defect_description.trim().length < 5) return "وصف العيب إجباري (5 أحرف على الأقل).";
        return null;
      case "auction":
        if (!(Number(f.auction_hours) > 0)) return "اختر مدة المزاد.";
        return null;
      default:
        return null;
    }
  }

  async function goNext() {
    setError(null);
    if (step === 1) {
      const e = checkStep1();
      if (e) return setError(e);
      return setStep(2);
    }
    if (step === 2) {
      setBusy(true);
      const e = await checkStep2();
      setBusy(false);
      if (e) return setError(e);
      return setStep(3);
    }
  }

  async function publish() {
    if (!uid || !photo || !packVideo) return;
    setError(null);

    const secs = await videoSeconds(packVideo);
    if (secs < 10) return setError("فيديو التغليف يجب ألا يقل عن 10 ثوانٍ.");

    setBusy(true);
    try {
      const db = supabase();
      const base = `${uid}/${productId}`;
      const bucket = db.storage.from("product-images");

      const compressed = await imageCompression(photo, {
        maxSizeMB: 0.5,
        maxWidthOrHeight: 1280,
        useWebWorker: true,
      });
      const photoPath = `${base}/photo.jpg`;
      await must(bucket.upload(photoPath, compressed, { contentType: "image/jpeg" }));

      let devicePath: string | null = null;
      if (f.product_type === "electronics" && deviceVideo) {
        devicePath = `${base}/device.${fileExt(deviceVideo, "mp4")}`;
        await must(bucket.upload(devicePath, deviceVideo, { contentType: deviceVideo.type }));
      }

      const packPath = `${base}/packaging.${fileExt(packVideo, "mp4")}`;
      await must(bucket.upload(packPath, packVideo, { contentType: packVideo.type }));

      const isAuction = f.product_type === "auction";
      const isElectronics = f.product_type === "electronics";
      const isWholesale = f.product_type === "wholesale";
      const isUsed = f.product_type === "used";
      const qrPayload = `KAFIL:${productId}`;

      await must(
        db.from("products").insert({
          id: productId,
          seller_id: uid,
          title: f.title.trim(),
          price: Number(f.price),
          quantity: Number(f.quantity),
          product_type: f.product_type,
          status: "pending",
          image_path: photoPath,
          device_video_path: devicePath,
          packaging_video_path: packPath,
          is_opened: isElectronics ? f.is_opened === "yes" : null,
          battery_swollen: isElectronics ? f.battery_swollen === "yes" : null,
          packing_list: isWholesale ? f.packing_list.trim() : null,
          expected_weight: isWholesale ? Number(f.expected_weight) : null,
          carton_count: isWholesale ? Number(f.carton_count) : null,
          condition: isUsed ? f.condition : null,
          defect_description: isUsed ? f.defect_description.trim() : null,
          auction_end_at: isAuction
            ? new Date(Date.now() + Number(f.auction_hours) * 3600_000).toISOString()
            : null,
          highest_bid: isAuction ? Number(f.highest_bid) : 0,
          qr_payload: qrPayload,
        })
      );

      if (isElectronics) {
        await must(
          db.from("product_secrets").insert({ product_id: productId, seller_id: uid, imei: f.imei })
        );
      }

      const qr = await QRCode.toDataURL(qrPayload, { width: 320, margin: 1 });
      const { data: pr } = await db.rpc("my_pricing");
setResult({ qr, reward: Number((pr as any)?.trust_points_reward ?? 0) });
    } catch (e: any) {
      setError("تعذر نشر المنتج: " + (e?.message ?? "حاول مرة أخرى"));
    } finally {
      setBusy(false);
    }
  }

  if (!uid) return <p className="p-6 text-lg">جارٍ التحميل...</p>;

  if (result)
    return (
      <main dir="rtl" className="mx-auto min-h-screen max-w-md space-y-6 bg-white p-6 text-center text-lg">
        <div className="rounded-2xl bg-green-50 p-4">
          <p className="text-xl font-bold text-kafil-green">تم النشر، قيد المراجعة</p>
          <p className="mt-2 text-kafil-green">
            ربحت <span className="font-bold text-kafil-gold">{result.reward}</span> نقطة ثقة
          </p>
        </div>
        <div className="space-y-3">
          <p className="font-bold text-kafil-green">اطبع هذا الرمز والصقه على الكرتون</p>
          <img src={result.qr} alt="QR Code" className="mx-auto h-64 w-64" />
        </div>
        <button
  onClick={() => window.print()}
  className="flex min-h-[56px] w-full items-center justify-center rounded-2xl border-2 border-kafil-green font-bold text-kafil-green"
>
  طباعة الرمز
</button>
        <Link href="/seller" className="block min-h-[56px] rounded-2xl bg-kafil-green p-4 font-bold text-white">
          العودة إلى متجري
        </Link>
      </main>
    );

  const input = "w-full rounded-2xl border-2 border-gray-200 p-4 text-lg focus:border-kafil-green outline-none";
  const label = "block space-y-2 font-bold text-kafil-green";
  const bigBtn =
    "flex min-h-[56px] w-full items-center justify-center rounded-2xl text-xl font-bold disabled:opacity-50";

  return (
    <main dir="rtl" className="mx-auto min-h-screen max-w-md bg-white pb-10 text-lg">
      <header className="flex items-center justify-between bg-kafil-green p-5 text-white">
        <Link href="/seller" className="text-lg font-bold">رجوع</Link>
        <p className="text-xl font-bold">إضافة منتج</p>
        <span className="text-kafil-gold">{step} / 3</span>
      </header>

      <div className="space-y-6 p-5">
        {error && <p className="rounded-2xl bg-red-50 p-4 font-bold text-kafil-red">{error}</p>}

        {step === 1 && (
          <section className="space-y-5">
            <h2 className="text-xl font-bold text-kafil-green">الخطوة 1: صورة المنتج</h2>

            <label className="flex min-h-[64px] cursor-pointer items-center justify-center rounded-2xl bg-kafil-gold text-xl font-bold text-kafil-green">
              {photo ? "إعادة تصوير المنتج" : "تصوير المنتج الحقيقي من الكاميرا"}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={pickPhoto}
              />
            </label>
            {photo && <p className="font-bold text-green-700">تم التقاط الصورة</p>}

            <label className={label}>
              اسم المنتج
              <input className={input} value={f.title} onChange={set("title")} />
            </label>

            <label className={label}>
              السعر بالدينار
              <input className={input} type="number" inputMode="decimal" min={0} value={f.price} onChange={set("price")} />
            </label>

            <label className={label}>
              الكمية
              <input className={input} type="number" inputMode="numeric" min={1} value={f.quantity} onChange={set("quantity")} />
            </label>

            <div className="space-y-2">
              <p className="font-bold text-kafil-green">نوع السلعة</p>
              <div className="grid grid-cols-2 gap-3">
                {TYPES.map((t) => (
                  <button
                    key={t.v}
                    type="button"
                    onClick={() => setF((p) => ({ ...p, product_type: t.v }))}
                    className={`min-h-[56px] rounded-2xl border-2 font-bold ${
                      f.product_type === t.v
                        ? "border-kafil-green bg-kafil-green text-white"
                        : "border-gray-200 text-kafil-green"
                    }`}
                  >
                    {t.l}
                  </button>
                ))}
              </div>
            </div>

            <button type="button" disabled={busy} onClick={goNext} className={`${bigBtn} bg-kafil-green text-white`}>
              التالي
            </button>
          </section>
        )}

        {step === 2 && (
          <section className="space-y-5">
            <h2 className="text-xl font-bold text-kafil-green">الخطوة 2: تفاصيل {TYPES.find((t) => t.v === f.product_type)?.l}</h2>

            {f.product_type === "small" && (
              <p className="rounded-2xl bg-gray-50 p-4 text-gray-700">لا توجد تفاصيل إضافية لهذا النوع. اضغط التالي.</p>
            )}

            {f.product_type === "electronics" && (
              <>
                <div className="rounded-2xl border-2 border-kafil-gold bg-kafil-gold/10 p-4 text-base">
  رقم IMEI سري، لن يظهر كاملاً للعامة، سيظهر آخر 4 أرقام فقط.
</div>
                <label className={label}>
                  رقم IMEI (15 رقماً)
                  <input className={input} inputMode="numeric" maxLength={15} value={f.imei} onChange={set("imei")} />
                </label>
                <div className="space-y-2">
                  <p className="font-bold text-kafil-green">هل الجهاز مفتوح؟</p>
                  <YesNo value={f.is_opened} onChange={(v) => setF((p) => ({ ...p, is_opened: v }))} />
                </div>
                <div className="space-y-2">
                  <p className="font-bold text-kafil-green">هل البطارية منفوخة؟</p>
                  <YesNo value={f.battery_swollen} onChange={(v) => setF((p) => ({ ...p, battery_swollen: v }))} />
                </div>
                <label className={`${bigBtn} cursor-pointer bg-kafil-gold text-kafil-green`}>
                  {deviceVideo ? "إعادة تصوير فيديو الجهاز" : "تصوير فيديو 30 ثانية: الجهاز يشتغل ويشحن"}
                  <input
                    type="file"
                    accept="video/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => setDeviceVideo(e.target.files?.[0] ?? null)}
                  />
                </label>
              </>
            )}

            {f.product_type === "wholesale" && (
              <>
                <label className={label}>
                  قائمة التعبئة
                  <textarea className={input} rows={3} placeholder="مثال: 50 أحمر M" value={f.packing_list} onChange={set("packing_list")} />
                </label>
                <label className={label}>
                  الوزن المتوقع (كغ)
                  <input className={input} type="number" inputMode="decimal" min={0} value={f.expected_weight} onChange={set("expected_weight")} />
                </label>
                <label className={label}>
                  عدد الكراتين
                  <input className={input} type="number" inputMode="numeric" min={1} value={f.carton_count} onChange={set("carton_count")} />
                </label>
              </>
            )}

            {f.product_type === "used" && (
              <>
                <label className={label}>
                  حالة الاستعمال
                  <select className={input} value={f.condition} onChange={set("condition")}>
                    <option value="">اختر</option>
                    {CONDITIONS.map((c) => (
                      <option key={c.v} value={c.v}>{c.l}</option>
                    ))}
                  </select>
                </label>
                <label className={label}>
                  وصف العيب (إجباري)
                  <textarea className={input} rows={3} value={f.defect_description} onChange={set("defect_description")} />
                </label>
              </>
            )}

            {f.product_type === "auction" && (
              <>
                <label className={label}>
                  السعر الابتدائي (دج)
                  <input className={input} type="number" disabled value={f.price} />
                  <span className="text-sm font-normal text-gray-500">يُؤخذ من الخطوة الأولى</span>
                </label>
                <label className={label}>
                  مدة المزاد
                  <select className={input} value={f.auction_hours} onChange={set("auction_hours")}>
                    <option value="24">24 ساعة</option>
                    <option value="48">48 ساعة</option>
                    <option value="72">72 ساعة</option>
                  </select>
                </label>
                <label className={label}>
                  أعلى مزايدة حالية (دج)
                  <input className={input} type="number" inputMode="decimal" min={0} value={f.highest_bid} onChange={set("highest_bid")} />
                </label>
              </>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setStep(1)} className={`${bigBtn} border-2 border-kafil-green text-kafil-green`}>
                رجوع
              </button>
              <button type="button" disabled={busy} onClick={goNext} className={`${bigBtn} bg-kafil-green text-white`}>
                {busy ? "جارٍ التحقق..." : "التالي"}
              </button>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="space-y-5">
            <h2 className="text-xl font-bold text-kafil-green">الخطوة 3: فيديو التغليف</h2>
            <p className="text-gray-700">
              صوّر فيديو 10 ثوانٍ تغلق فيه الكرتون، ثم يُلصق عليه رمز QR بعد النشر.
            </p>

            <label className={`${bigBtn} cursor-pointer bg-kafil-gold text-kafil-green`}>
              {packVideo ? "إعادة تصوير فيديو التغليف" : "تصوير فيديو التغليف 10 ثوانٍ"}
              <input
                type="file"
                accept="video/*"
                capture="environment"
                className="hidden"
                onChange={(e) => setPackVideo(e.target.files?.[0] ?? null)}
              />
            </label>
            {packVideo && <p className="font-bold text-green-700">تم اختيار الفيديو</p>}

            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setStep(2)} className={`${bigBtn} border-2 border-kafil-green text-kafil-green`}>
                رجوع
              </button>
              <button
                type="button"
                disabled={busy || !packVideo}
                onClick={publish}
                className={`${bigBtn} bg-kafil-green text-white`}
              >
                {busy ? "جارٍ النشر..." : "نشر المنتج"}
              </button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

function YesNo({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {[
        { v: "yes", l: "نعم" },
        { v: "no", l: "لا" },
      ].map((o) => (
        <button
          key={o.v}
          type="button"
          onClick={() => onChange(o.v)}
          className={`min-h-[56px] rounded-2xl border-2 font-bold ${
            value === o.v ? "border-kafil-green bg-kafil-green text-white" : "border-gray-200 text-kafil-green"
          }`}
        >
          {o.l}
        </button>
      ))}
    </div>
  );
}
