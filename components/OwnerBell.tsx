"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/browser";

type Notif = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  is_read: boolean;
  created_at: string;
};

const LINK_FOR: Record<string, string> = {
  deposit_pending: "/owner/deposits",
  dispute_opened: "/owner/disputes",
  withdrawal_requested: "/owner/witness-payouts",
};

export default function OwnerBell() {
  const [items, setItems] = useState<Notif[]>([]);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase()
      .from("owner_notifications")
      .select("id,kind,title,body,is_read,created_at")
      .order("created_at", { ascending: false })
      .limit(30);
    setItems((data ?? []) as Notif[]);
  }, []);

  useEffect(() => {
    load();

    const channel = supabase()
      .channel("owner-notifications")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "owner_notifications" },
        (payload) => {
          const n = payload.new as Notif;
          setItems((prev) => [n, ...prev].slice(0, 30));
          setToast(n.title);
          if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
            new Notification(n.title, { body: n.body ?? "" });
          }
          setTimeout(() => setToast(null), 6000);
        }
      )
      .subscribe();

    return () => {
      supabase().removeChannel(channel);
    };
  }, [load]);

  const unread = items.filter((i) => !i.is_read).length;

  async function markAllRead() {
    const ids = items.filter((i) => !i.is_read).map((i) => i.id);
    if (ids.length === 0) return;
    await supabase().from("owner_notifications").update({ is_read: true }).in("id", ids);
    load();
  }

  function requestPermission() {
    if ("Notification" in window) Notification.requestPermission();
  }

  return (
    <>
      <div className="relative">
        <button
          onClick={() => {
            setOpen((o) => !o);
            requestPermission();
          }}
          className="relative rounded-full bg-white/10 p-2 text-white"
          aria-label="الإشعارات"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.7 21a2 2 0 0 1-3.4 0" />
          </svg>
          {unread > 0 && (
            <span className="absolute -left-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-kafil-red px-1 text-xs font-bold text-white">
              {unread}
            </span>
          )}
        </button>

        {open && (
          <div
            dir="rtl"
            className="absolute left-0 top-12 z-50 max-h-96 w-80 overflow-y-auto rounded-2xl border bg-white p-3 text-kafil-green shadow-xl"
          >
            <div className="mb-2 flex items-center justify-between">
              <p className="font-bold">الإشعارات</p>
              {unread > 0 && (
                <button onClick={markAllRead} className="text-sm font-bold text-kafil-gold">
                  تعليم الكل كمقروء
                </button>
              )}
            </div>
            {items.length === 0 && <p className="text-sm text-gray-500">لا توجد إشعارات.</p>}
            <ul className="space-y-2">
              {items.map((n) => (
                <li key={n.id}>
                  <Link
                    href={LINK_FOR[n.kind] ?? "/owner"}
                    onClick={() => setOpen(false)}
                    className={`block rounded-xl p-3 text-sm ${n.is_read ? "bg-gray-50" : "bg-kafil-gold/20"}`}
                  >
                    <p className="font-bold">{n.title}</p>
                    {n.body && <p className="text-gray-600">{n.body}</p>}
                    <p className="mt-1 text-xs text-gray-500">
                      {new Date(n.created_at).toLocaleString("ar-DZ")}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {toast && (
        <div
          dir="rtl"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-kafil-green px-5 py-3 font-bold text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </>
  );
}
