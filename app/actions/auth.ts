"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { serverSupabase } from "@/lib/supabase/server";

export async function clearViewCookies() {
  const store = await cookies();
  store.delete("kafil_owner_session");
  store.delete("kafil_view_as");
}

export async function signOutAll() {
  const db = await serverSupabase();
  await db.auth.signOut();
  await clearViewCookies();
  redirect("/login");
}
