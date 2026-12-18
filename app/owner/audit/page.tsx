"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/browser";

type Log = {
  id: number; actor_role: string | null; action: string;
  target_id: string | null; target_type: string | null;
  details: any; created_at: string;
};

export default function AuditPage() {
  const [logs, setLogs] = useState<Log[]>([]);

  useEffect(() => {
    supabase().from("audit_logs").select("*")
      .order("created_at", { ascending: false }).limit(100)
      .then(({ data }) => setLogs((data ?? []) as Log[]));
  }, []);

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold text-kafil-green">سجل النشاطات</h1>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-kafil-green text-white">
            <tr>
              <th className="p-2">الوقت</th><th className="p-2">الدور</th>
              <th className="p-2">الإجراء</th><th className="p-2">الهدف</th><th className="p-2">التفاصيل</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-b align-top">
                <td className="p-2">{new Date(l.created_at).toLocaleString("ar-DZ")}</td>
                <td className="p-2">{l.actor_role}</td>
                <td className="p-2">{l.action}</td>
                <td className="p-2">{l.target_type} {l.target_id}</td>
                <td className="p-2 break-all font-mono text-xs">{JSON.stringify(l.details)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
