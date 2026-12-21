"use server";
import { serverSupabase } from "@/lib/supabase/server";
import { maskIMEI } from "@/lib/mask";

// للعرض في الواجهة: آخر 4 أرقام فقط، والرقم الكامل لا يصل إلى المتصفح
export async function fetchImeiMasked(orderId: string): Promise<string | null> {
  const db = await serverSupabase();
  const { data, error } = await db.rpc("get_imei_full", { p_order: orderId });
  if (error) throw new Error("غير مسموح");
  return data ? maskIMEI(data as string) : null;
}

// للمندوب أثناء المهمة فقط: الرقم الكامل للمقارنة
export async function fetchImeiFull(orderId: string): Promise<string | null> {
  const db = await serverSupabase();
  const { data, error } = await db.rpc("get_imei_full", { p_order: orderId });
  if (error) throw new Error("غير مسموح");
  return (data as string | null) ?? null;
}

// أرقام الهواتف الكاملة لأطراف الطلبية فقط (للاتصال عند الحاجة)
export async function fetchContacts(orderId: string) {
  const db = await serverSupabase();
  const { data, error } = await db.rpc("get_contacts_full", { p_order: orderId });
  if (error) throw new Error("غير مسموح");
  return data as { buyer: string; seller: string; courier: string | null } | null;
}

export async function submitReceiveCheck(orderId: string, match: boolean) {
  const db = await serverSupabase();
  const { error } = await db.rpc("record_receive_check", { p_order: orderId, p_match: match });
  if (error) throw new Error("تعذر تسجيل الإجابة");
}
