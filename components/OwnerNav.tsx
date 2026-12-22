"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import OwnerBell from "@/components/OwnerBell";
const LINKS = [
  { href: "/owner", label: "نظرة عامة" },
  { href: "/owner/admins", label: "المشرفون" },
  { href: "/owner/settings", label: "الأسعار" },
  { href: "/owner/deposits", label: "الإيداعات" },
  { href: "/owner/disputes", label: "الشكاوى" },
  { href: "/owner/audit", label: "سجل النشاطات" },
  { href: "/owner/test-accounts", label: "تجربة الأدوار" },
];

export default function OwnerNav() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-wrap items-center gap-4 bg-kafil-green p-4 text-sm">
  <OwnerBell />
  {LINKS.map((l) => {
        const active = l.href === "/owner" ? pathname === "/owner" : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={active ? "font-bold text-kafil-gold" : "text-white"}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
