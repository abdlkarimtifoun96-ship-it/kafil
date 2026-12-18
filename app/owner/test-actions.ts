"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { serverSupabase } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";

const OWNER_EMAIL = "abdlkarimtifoun96@gmail.com";
const OWNER_COOKIE = "kafil_owner_session";
const VIEW_COOKIE = "kafil_view_as";
const COOKIE_OPTS = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 8 };

type TestRole = "customer" | "seller" | "delegate" | "admin";
const TEST_ROLES: { key: TestRole; label: string }[] = [
  { key: "customer", label: "زبون" },
  { key: "seller", label: "بائع" },
  { key: "delegate", label: "مندوب شاهد" },
  { key: "admin", label: "مشرف Admin" },
];

async function audit(actorId: string | null, actorRole: string, action: string, targetId: string | null, details: object) {
  await adminClient().from("audit_logs").insert({
    actor_id: actorId, actor_role: actorRole, action,
    target_id: targetId, target_type: "test_account", details,
  });
}

async function requireOwner() {
  const db = await serverSupabase();
  const { data: { user } } = await db.auth.getUser();
  if (!user) throw new Error("يجب تسجيل الدخول");
  if (user.email !== OWNER_EMAIL) {
    await audit(user.id, "unknown", "denied_owner_action", null, { email: user.email });
    throw new Error("غير مسموح");
  }
  return { db, ownerId: user.id };
}

export async function ensureTestAccounts() {
  const { ownerId } = await requireOwner();
  const admin = adminClient();
  const [local, domain] = OWNER_EMAIL.split("@");

  for (const t of TEST_ROLES) {
    const { data: exists } = await admin.from("test_accounts")
      .select("test_user_id").eq("owner_id", ownerId).eq("test_role", t.key).maybeSingle();
    if (exists) continue;

    const { data: created, error } = await admin.auth.admin.createUser({
      email: `${local}+test-${t.key}@${domain}`,
      password: crypto.randomUUID() + "Aa1!",
      email_confirm: true,
      user_metadata: {
        role: t.key === "admin" ? "customer" : t.key,
        full_name: `حساب تجريبي - ${t.label}`,
        wilaya: "الجزائر", commune: "-", address: "-", terms: "true",
        store_name: t.key === "seller" ? "متجر تجريبي" : undefined,
        ccp_number: t.key === "seller" ? "1234567890" : undefined,
        vehicle_type: t.key === "delegate" ? "bike" : undefined,
        plate_number: t.key === "delegate" ? "TEST-000" : undefined,
        has_power_bank: t.key === "delegate" ? "true" : undefined,
        has_charging_cable: t.key === "delegate" ? "true" : undefined,
      },
    });
    if (error || !created.user) throw new Error(`تعذر إنشاء ${t.label}: ${error?.message ?? ""}`);
    const id = created.user.id;

    if (t.key === "admin") {
      await admin.from("profiles").update({ role: "admin" }).eq("id", id);
      await admin.from("admin_permissions").insert({
        admin_id: id, email: created.user.email,
        can_manage_users: true, can_manage_deals: true, can_manage_support: true,
        created_by: ownerId,
      });
    }
    if (t.key === "seller") {
      await admin.from("profiles").update({ verification_status: "verified", badge: "gold" }).eq("id", id);
    }
    await admin.from("test_accounts").insert({ owner_id: ownerId, test_user_id: id, test_role: t.key });
  }

  await audit(ownerId, "owner", "ensure_test_accounts", null, {});
}

export async function switchRole(testRole: TestRole) {
  const { db, ownerId } = await requireOwner();
  const store = await cookies();
  if (store.has(OWNER_COOKIE)) throw new Error("ارجع إلى حساب المالك أولاً");

  const admin = adminClient();
  const { data: link } = await admin.from("test_accounts")
    .select("test_user_id").eq("owner_id", ownerId).eq("test_role", testRole).maybeSingle();
  if (!link) throw new Error("الحساب التجريبي غير موجود، هيّئه أولاً");

  const { data: { session } } = await db.auth.getSession();
  if (!session) throw new Error("انتهت الجلسة");

  const { data: testUser, error: uErr } = await admin.auth.admin.getUserById(link.test_user_id);
  if (uErr || !testUser.user?.email) throw new Error("تعذر العثور على الحساب التجريبي");

  store.set(OWNER_COOKIE, JSON.stringify({ a: session.access_token, r: session.refresh_token }), COOKIE_OPTS);
  store.set(VIEW_COOKIE, testRole, COOKIE_OPTS);

  const { data: gen, error: gErr } = await admin.auth.admin.generateLink({
    type: "magiclink", email: testUser.user.email,
  });
  if (gErr || !gen) {
    store.delete(OWNER_COOKIE); store.delete(VIEW_COOKIE);
    throw new Error("تعذر فتح الحساب التجريبي");
  }
  const { error: vErr } = await db.auth.verifyOtp({
    token_hash: gen.properties.hashed_token, type: "magiclink",
  });
  if (vErr) {
    store.delete(OWNER_COOKIE); store.delete(VIEW_COOKIE);
    throw new Error("تعذر فتح الحساب التجريبي");
  }

  await audit(ownerId, "owner", "switch_role", link.test_user_id, { to: testRole });
  redirect(testRole === "admin" ? "/admin" : "/dashboard");
}

export async function returnToOwner() {
  const store = await cookies();
  const raw = store.get(OWNER_COOKIE)?.value;
  store.delete(VIEW_COOKIE);
  if (!raw) redirect("/login");

  const { a, r } = JSON.parse(raw) as { a: string; r: string };
  store.delete(OWNER_COOKIE);

  const db = await serverSupabase();
  const { error } = await db.auth.setSession({ access_token: a, refresh_token: r });
  if (error) redirect("/login");

  const { data: { user } } = await db.auth.getUser();
  if (!user || user.email !== OWNER_EMAIL) redirect("/login");

  await audit(user.id, "owner", "return_to_owner", null, {});
  redirect("/owner");
}

export async function resetTestData() {
  const { ownerId } = await requireOwner();
  const admin = adminClient();
  const { data: rows } = await admin.from("test_accounts")
    .select("test_user_id").eq("owner_id", ownerId);
  const ids = (rows ?? []).map((r) => r.test_user_id);
  if (ids.length === 0) return;

  await admin.from("products").delete().in("seller_id", ids);
  await admin.from("verifications").delete().in("user_id", ids);
  await audit(ownerId, "owner", "reset_test_data", null, { accounts: ids.length });
}
