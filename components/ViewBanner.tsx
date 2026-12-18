import { cookies } from "next/headers";
import { returnToOwner } from "@/app/owner/test-actions";

const LABELS: Record<string, string> = {
  customer: "زبون",
  seller: "بائع",
  delegate: "مندوب شاهد",
  admin: "مشرف Admin",
};

export default async function ViewBanner() {
  const store = await cookies();
  const role = store.get("kafil_view_as")?.value;
  if (!role || !LABELS[role]) return null;

  return (
    <div dir="rtl" className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 bg-kafil-gold p-3 text-sm font-bold text-kafil-green">
      <span>أنت تتصفح الآن بصفة: {LABELS[role]} - حساب تجريبي للمالك</span>
      <form action={returnToOwner}>
        <button className="rounded bg-kafil-green px-3 py-1 text-white">العودة إلى لوحة المالك</button>
      </form>
    </div>
  );
}
