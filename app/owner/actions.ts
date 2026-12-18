"use server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { serverSupabase } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";

const PERMS = [
  "can_manage_users", "can_manage_deals", "can_manage_disputes",
  "can_manage_witnesses", "can_view_finance", "can_manage_support",
] as const;

const OWNER_EMAIL = "abdlkarimtifoun96@gmail.com";

async function requireOwner() {
  const db = await serverSupabase();
  const { data: { user } } = await db.auth.getUser();
  if (!user) throw new Error("يجب تسجيل الدخول");
  const { data: me } = await db.from("profiles").select("role").eq("id", user.id).single();
  if (me?.role !== "owner") throw new Error("ليست لديك صلاحية لهذا الإجراء");
  return { db, ownerId: user.id };
}

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
}

function permsFrom(fd: FormData) {
  return Object.fromEntries(PERMS.map((p) => [p, fd.get(p) === "on"]));
}

export async function createAdmin(fd: FormData) {
  const { db, ownerId } = await requireOwner();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const fullName = String(fd.get("full_name") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  const expires = String(fd.get("expires_at") ?? "") || null;

  if (!email || !fullName || password.length < 8)
    throw new Error("بيانات غير مكتملة (كلمة السر 8 أحرف على الأقل)");
  if (email === OWNER_EMAIL) throw new Error("هذا البريد محجوز للمالك");

  const admin = adminClient();
  const { data: created, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      role: "customer", full_name: fullName, wilaya: "الجزائر",
      commune: "-", address: "-", terms: "true",
    },
  });
  if (error || !created.user) throw new Error("تعذر إنشاء الحساب: " + error?.message);

  const newId = created.user.id;
  const { error: roleErr } = await db.from("profiles").update({ role: "admin" }).eq("id", newId);
  const perms = permsFrom(fd);
  const { error: permErr } = roleErr
    ? { error: roleErr }
    : await db.from("admin_permissions").insert({
        admin_id: newId, email, ...perms, created_by: ownerId, expires_at: expires,
      });

  if (roleErr || permErr) {
    await admin.auth.admin.deleteUser(newId);
    throw new Error("تعذر ضبط صلاحيات المشرف، تم التراجع عن الإنشاء");
  }

  await db.rpc("log_action", {
    p_action: "create_admin", p_target_id: newId, p_target_type: "admin",
    p_details: { email, perms, expires, ip: await clientIp() },
  });
  revalidatePath("/owner/admins");
}

export async function updateAdmin(adminId: string, fd: FormData) {
  const { db, ownerId } = await requireOwner();
  if (adminId === ownerId) throw new Error("لا يمكن تعديل حساب المالك");

  const perms = permsFrom(fd);
  const expires = String(fd.get("expires_at") ?? "") || null;
  const isActive = fd.get("is_active") === "on";

  const { error } = await db.from("admin_permissions")
    .update({ ...perms, expires_at: expires, is_active: isActive })
    .eq("admin_id", adminId);
  if (error) throw new Error("تعذر حفظ التعديلات");

  await db.rpc("log_action", {
    p_action: "update_admin", p_target_id: adminId, p_target_type: "admin",
    p_details: { perms, expires, is_active: isActive, ip: await clientIp() },
  });
  revalidatePath("/owner/admins");
}

export async function deleteAdmin(adminId: string) {
  const { db, ownerId } = await requireOwner();
  if (adminId === ownerId) throw new Error("لا يمكن حذف حساب المالك");

  const { data: target } = await db.from("profiles").select("role").eq("id", adminId).single();
  if (target?.role === "owner") throw new Error("لا يمكن حذف حساب المالك");

  await db.rpc("log_action", {
    p_action: "delete_admin", p_target_id: adminId, p_target_type: "admin",
    p_details: { ip: await clientIp() },
  });

  const { error } = await adminClient().auth.admin.deleteUser(adminId);
  if (error) throw new Error("تعذر حذف المشرف");
  revalidatePath("/owner/admins");
}
