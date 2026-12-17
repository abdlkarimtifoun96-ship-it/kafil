"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/browser";

type Role = "seller" | "delegate";

export default function VerifyPage() {
  const router = useRouter();
  const [uid, setUid] = useState<string | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const db = supabase();
      const { data: { user } } = await db.auth.getUser();
      if (!user) return router.replace("/login");
      const { data: p } = await db.from("profiles")
        .select("role, verification_status").eq("id", user.id).single();
      if (!p || p.role === "customer" || p.verification_status === "verified")
        return router.replace("/dashboard");
      setUid(user.id);
      setRole(p.role as Role);
    })();
  }, [router]);

  async function checkVideoLength(file: File) {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.src = url;
    await new Promise((res) => (v.onloadedmetadata = res));
    URL.revokeObjectURL(url);
    return v.duration >= 8 && v.duration <= 12;
  }

  async function upload(docType: string, file: File) {
    if (!uid) return;
    setBusy(true);
    setMsg(null);
    const db = supabase();
    const path = `${uid}/${docType}-${Date.now()}`;

    if (docType === "store_image") {
      const { error } = await db.storage.from("store-images").upload(path, file);
      if (error) return fail("تعذر رفع صورة المتجر.");
      await db.from("profiles").update({ store_image_path: path }).eq("id", uid);
      return done("تم رفع صورة المتجر.");
    }

    if (docType === "video") {
      if (file.size > 20 * 1024 * 1024) return fail("الفيديو أكبر من 20 ميغابايت.");
      if (!(await checkVideoLength(file))) return fail("يجب أن يكون الفيديو بين 8 و12 ثانية.");
    }

    const { error } = await db.storage.from("verification").upload(path, file);
    if (error) return fail("تعذر رفع الملف.");
    await db.from("verifications").insert({ user_id: uid, doc_type: docType, file_path: path });
    done("تم الرفع. طلبك قيد المراجعة.");
  }

  function fail(m: string) { setBusy(false); setMsg(m); }
  function done(m: string) { setBusy(false); setMsg(m); }

  if (!role) return null;

  const pick = (docType: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) upload(docType, file);
  };

  return (
    <main dir="rtl" className="min-h-screen bg-white p-6">
      <div className="mx-auto max-w-md space-y-5">
        <h1 className="text-2xl font-bold text-kafil-green">
          {role === "seller" ? "توثيق البائع" : "توثيق المندوب"}
        </h1>

        {role === "seller" ? (
          <>
            <label className="block">صورة وجهك مع بطاقة التعريف
              <input type="file" accept="image/*" disabled={busy} onChange={pick("face_id")} className="mt-1 block w-full" />
            </label>
            <label className="block">فيديو 10 ثوانٍ تقول فيه: "أنا فلان وهذا متجري"
              <input type="file" accept="video/*" disabled={busy} onChange={pick("video")} className="mt-1 block w-full" />
            </label>
            <label className="block">صورة المتجر
              <input type="file" accept="image/*" disabled={busy} onChange={pick("store_image")} className="mt-1 block w-full" />
            </label>
          </>
        ) : (
          <>
            <label className="block">صورة رخصة السياقة
              <input type="file" accept="image/*" disabled={busy} onChange={pick("license")} className="mt-1 block w-full" />
            </label>
            <label className="block">صورة تُظهر الميزان المعلق مع الكرتون (حتى 50 كغ)
              <input type="file" accept="image/*" disabled={busy} onChange={pick("scale_photo")} className="mt-1 block w-full" />
            </label>
          </>
        )}

        {msg && <p className="rounded bg-kafil-gold/20 p-3">{msg}</p>}
      </div>
    </main>
  );
}
