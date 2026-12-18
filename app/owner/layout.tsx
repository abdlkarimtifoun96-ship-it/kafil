import OwnerNav from "@/components/OwnerNav";

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div dir="rtl" className="min-h-screen bg-white">
      <OwnerNav />
      <div className="p-4">{children}</div>
    </div>
  );
}
