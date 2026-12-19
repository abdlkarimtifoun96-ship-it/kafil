import type { Metadata, Viewport } from "next";
import "./globals.css";
import ViewBanner from "@/components/ViewBanner";
import AccountBar from "@/components/AccountBar";

export const metadata: Metadata = {
  title: "كفيل KAFIL",
  description: "تطبيق الضمان للتجارة في الجزائر",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen bg-white font-sans text-gray-900 antialiased">
        <ViewBanner />
        <AccountBar />
        {children}
      </body>
    </html>
  );
}
