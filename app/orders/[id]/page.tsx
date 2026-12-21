"use client";
import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/browser";
import ReceiveCheck from "@/components/ReceiveCheck";
import DepositForm from "@/components/DepositForm";
import { fetchImeiFull } from "@/app/orders/secure-actions";

type Order = {
  id: string;
  status: string;
  buyer_id: string;
  seller_id: string;
  courier_id: string | null;
  buyer_deposited_at: string | null;
  seller_deposited_at: string | null;
  courier_entered_at: string | null;
  products: { title: string; price: number; product_type: string } | null;
};
type Receipt = { id: string; party: string; status: string; created_at: string };
type Courier = { courier_id: string; courier_name: string };

const CHECKLIST: Record<string, string[]> = {
  small: ["اطلب من الزبون فتح الطرد أمامك وصوّر فيديو 10 ثوانٍ."],
  wholesale: ["زن الكرتون بميزانك المعلق وصوّر الرقم.", "اطلب فحص عينة 10%."],
  electronics: ["اطلب تشغيل الجهاز.", "جرّب الشحن بالـ Power Bank.", "تحقق هل البطارية منفوخة وصوّر ذلك."],
  used: ["اطلب من الزبون فحص العيب الموصوف وصوّره."],
  auction: ["اطلب فتح الطرد أمامك وصوّر فيديو 10 ثوانٍ."],
};

const ERRORS: Record<string, string> = {
  ALREADY_DEPOSITED: "تم إيداعك مسبقاً.",
  DEPOSITS_MISSING: "انتظر إيداع الطرفين قبل قبول الطلب.",
  INVALID_COURIER: "هذا المندوب ليس في ولاية الزبون أو غير موثق.",
  INVALID_STATE: "لا يمكن تنفيذ هذا الإجراء في الحالة الحالية.",
  INVALID_TRANSITION: "هذا الإجراء غير مسموح الآن.",
  NOT_ALLOWED: "ليست لديك صلاحية لهذا الإجراء.",
  COURIER_NOT_ENTERED: "يجب أن يدخل المندوب في العملية أولاً.",
  COURIER_ENTERED: "لا يمكن الإلغاء بعد دخول المندوب.",
  ALREADY_SETTLED: "هذه الطلبية تمت تسويتها من قبل.",
  BAD_MODE: "نوع التسوية غير صحيح.",
  NOT_FOUND: "الطلب غير موجود.",
};

function arError(raw: string) {
  const key = Object.keys(ERRORS).find((k) => raw.includes(k));
  return key ? ERRORS[key] : "حدث خطأ، حاول مرة أخرى.";
}

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [uid, setUid] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [imei, setImei] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);

  const load = useCallback(async () => {
    const db = supabase();
    const { data: { user } } = await db.auth.getUser();
    if (!user) return router.replace("/login");
    setUid(user.id);

    const { data: me } = await db.from("profiles").select("full_name").eq("id", user.id).single();
    setFullName(me?.full_name ?? "");

    const { data: o, error } = await db
      .from("orders")
      .select("id,status,buyer_id,seller_id,courier_id,buyer_deposited_at,seller_deposited_at,courier_entered_at,products(title,price,product_type)")
      .eq("id", id)
      .single();
    if (error || !o) return setDenied(true);
    const ord = o as unknown as Order;
    setOrder(ord);

    const { data: r } = await db
      .from("deposit_receipts")
      .select("id,party,status,created_at")
      .eq("order_id", id)
      .order("created_at", { ascending: false });
    setReceipts((r ?? []) as Receipt[]);

    if (
      user.id === ord.seller_id &&
      ord.buyer_deposited_at &&
      ord.seller_deposited_at &&
      !ord.courier_id &&
      ord.status === "pending"
    ) {
      const { data: c } = await db.rpc("available_couriers", { p_order: id });
      setCouriers((c ?? []) as Courier[]);
    }

    if (user.id === ord.courier_id && (ord.status === "accepted" || ord.status === "delivered")) {
      try {
        setImei(await fetchImeiFull(id));
      } catch {
        setImei(null);
      }
    }
  }, [id, router]);

  useEffect(() => {
    load();
  }, [load]);

  const role =
    !order || !uid
      ? null
      : uid === order.buyer_id
      ? "buyer"
      : uid === order.seller_id
      ? "seller"
      : uid === order.courier_id
      ? "courier"
      : null;

  const myDeposited =
    role === "buyer" ? !!order?.buyer_deposited_at : role === "seller" ? !!order?.seller_deposited_at : false;
  const hasPending = receipts.some((r) => r.status === "pending" && r.party === role);
  const rejected = receipts.some((r) => r.status === "rejected" && r.party === role);

  async function run(fn: () => Promise<void>, ok: string) {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg({ ok: true, text: ok });
      await load();
    } catch (e: any) {
      setMsg({ ok: false, text: arError(e?.message ?? "") });
    } finally {
      setBusy(false);
    }
  }

  async function assignCourier(courierId: string) {
    const { error } = await supabase().rpc("seller_assign_courier", {
      p_order: order!.id,
      p_courier: courierId,
    });
    if (error) throw new Error(error.message);
  }

  async function enterAsCourier() {
    const { error } = await supabase().rpc("courier_enter", { p_order: order!.id });
    if (error) throw new Error(error.message);
  }

  async function markDelivered() {
    const { error } = await supabase().rpc("advance_order", { p_order: order!.id, p_to: "delivered" });
    if (error) throw new Error(error.message);
  }

  async function confirmCompleted() {
    const { error } = await supabase().rpc("advance_order", { p_order: order!.id, p_to: "completed" });
    if (error) throw new Error(error.message);
  }

  async function recordOfficeWitness() {
    const { error } = await supabase().rpc("record_witness_earning", { p_order: order!.id, p_mode: "office" });
    if (error) throw new Error(error.message);
  }

  async function buyerPickupFromOffice() {
    const { error } = await supabase().rpc("advance_order", { p_order: order!.id, p_to: "completed" });
    if (error) throw new Error(error.message);
  }

  async function requestMutualCancel() {
    const { error } = await supabase().rpc("mutual_cancel", { p_order: order!.id });
    if (error) throw new Error(error.message);
  }

  if (denied) return <p dir="rtl" className="p-6 text-lg">الطلب غير متاح لك.</p>;
  if (!order || !role) return <p dir="rtl" className="p-6 text-lg">جارٍ التحميل...</p>;

  const checklist = CHECKLIST[order.products?.product_type ?? "small"] ?? [];
  const bigBtn =
    "flex min-h-[56px] w-full items-center justify-center rounded-2xl text-xl font-bold disabled:opacity-50";

  return (
    <main dir="rtl" className="mx-auto min-h-screen max-w-md space-y-6 bg-white p-5 pb-10 text-lg">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-kafil-green">{order.products?.title ?? "طلب"}</h1>
        <p className="text-kafil-green">
          {Number(order.products?.price ?? 0).toLocaleString("ar-DZ")} دج
        </p>
      </header>

      {msg && (
        <p className={`rounded-2xl p-4 font-bold ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-kafil-red"}`}>
          {msg.text}
        </p>
      )}

      {(role === "buyer" || role === "seller") && order.status === "pending" && (
        <section className="rounded-2xl border-2 border-kafil-gold p-4">
          {myDeposited ? (
            <p className="font-bold text-green-700">تم قبول إيداعك.</p>
          ) : hasPending ? (
            <p className="rounded-2xl bg-kafil-gold/10 p-3">الوصل قيد مراجعة المدير.</p>
          ) : (
            <DepositForm
              orderId={order.id}
              fullName={fullName}
              rejected={rejected}
              onDone={() => load()}
            />
          )}
        </section>
      )}

      {role === "seller" && order.status === "pending" && myDeposited && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-kafil-green">اختيار المندوب الشاهد</h2>
          {!order.buyer_deposited_at && (
            <p className="rounded-2xl bg-gray-50 p-3 text-gray-700">انتظر إيداع الزبون قبل قبول الطلب.</p>
          )}
          {order.buyer_deposited_at && couriers.length === 0 && (
            <p className="rounded-2xl bg-gray-50 p-3 text-gray-700">لا يوجد مندوب موثق في ولاية الزبون.</p>
          )}
          {order.buyer_deposited_at &&
            couriers.map((c) => (
              <button
                key={c.courier_id}
                disabled={busy}
                onClick={() => run(() => assignCourier(c.courier_id), "تم قبول الطلب وتعيين المندوب.")}
                className="flex min-h-[56px] w-full items-center justify-between rounded-2xl bg-kafil-green px-4 font-bold text-white disabled:opacity-50"
              >
                <span>{c.courier_name}</span>
                <span>اختيار</span>
              </button>
            ))}
        </section>
      )}

      {(role === "buyer" || role === "seller") &&
        order.status === "accepted" &&
        !order.courier_entered_at && (
          <section className="space-y-3">
            <p className="rounded-2xl bg-gray-50 p-3 text-gray-700">
              المندوب لم يبدأ المهمة بعد. يمكن إلغاء الطلبية بالتراضي قبل دخوله.
            </p>
            <button
              disabled={busy}
              onClick={() => run(requestMutualCancel, "تم تسجيل طلب الإلغاء، ينتظر موافقة الطرف الآخر.")}
              className={`${bigBtn} border-2 border-kafil-red text-kafil-red`}
            >
              طلب إلغاء بالتراضي
            </button>
          </section>
        )}

      {role === "courier" && (order.status === "accepted" || order.status === "delivered") && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-kafil-green">مهمة التسليم</h2>

          {!order.courier_entered_at && (
            <button
              disabled={busy}
              onClick={() => run(enterAsCourier, "بدأت المهمة، أنت الآن طرف في العملية.")}
              className={`${bigBtn} bg-kafil-green text-white`}
            >
              بدء المهمة
            </button>
          )}

          <div className="rounded-2xl bg-kafil-gold/10 p-4">
            <p className="text-sm text-gray-700">رقم IMEI الكامل للمقارنة</p>
            <p className="font-mono text-2xl font-bold text-kafil-green">
              {imei ?? "يظهر بعد اعتماد إيداع الطرفين"}
            </p>
          </div>

          <ul className="space-y-2 rounded-2xl border border-gray-200 p-4">
            {checklist.map((item) => (
              <li key={item} className="flex gap-2">
                <span>☐</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {order.status === "accepted" && order.courier_entered_at && (
            <button
              disabled={busy}
              onClick={() => run(markDelivered, "تم تسجيل الوصول إلى الزبون.")}
              className={`${bigBtn} bg-kafil-green text-white`}
            >
              وصلت عند الزبون
            </button>
          )}

          {order.status === "accepted" && order.courier_entered_at && (
            <button
              disabled={busy}
              onClick={() => run(
                async () => {
                  const { error } = await supabase().rpc("record_witness_earning", {
                    p_order: order.id,
                    p_mode: "office",
                  });
                  if (error) throw new Error(error.message);
                },
                "تم تسجيل المعاينة داخل المكتب وحصتك."
              )}
              className={`${bigBtn} bg-kafil-gold text-kafil-green`}
            >
              تمت المعاينة داخل المكتب
            </button>
          )}
        </section>
      )}

      {role === "buyer" && order.status === "delivered" && (
        <ReceiveCheck
          orderId={order.id}
          onDone={(match) => {
            if (match) {
              run(confirmCompleted, "تم تأكيد الاستلام. شكراً لاستخدامك كفيل.");
            } else {
              setMsg({ ok: false, text: "تم فتح شكوى، سيتولاها المدير خلال ساعات." });
              load();
            }
          }}
        />
      )}

      {role === "buyer" && order.status === "accepted" && order.courier_entered_at && (
        <button
          disabled={busy}
          onClick={() => run(buyerPickupFromOffice, "تم تسجيل استلامك من المكتب.")}
          className={`${bigBtn} bg-kafil-green text-white`}
        >
          سأستلم بنفسي من المكتب
        </button>
      )}

      {order.status === "disputed" && (
        <p className="rounded-2xl bg-red-50 p-4 font-bold text-kafil-red">
          الطلب في شكوى، بانتظار حكم المدير.
        </p>
      )}
      {order.status === "completed" && (
        <p className="rounded-2xl bg-green-50 p-4 font-bold text-green-800">الطلب مكتمل.</p>
      )}
      {order.status === "cancelled" && (
        <p className="rounded-2xl bg-gray-100 p-4 font-bold text-gray-700">تم إلغاء الطلبية.</p>
      )}
    </main>
  );
}
