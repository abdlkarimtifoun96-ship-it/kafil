import Link from "next/link";
import WhatsAppCTA from "@/components/WhatsAppCTA";
export default function HomePage() {
  return (
    <main className="min-h-screen bg-white">
      <section className="mx-auto flex max-w-md flex-col items-center gap-6 px-6 py-16 text-center">
        <div className="grid h-20 w-20 place-items-center rounded-2xl bg-kafil-green text-3xl font-bold text-kafil-gold">
          ك
        </div>

        <h1 className="text-3xl font-bold text-kafil-green">كفيل KAFIL</h1>

        <p className="leading-relaxed text-gray-700">
          الضامن الذي يشهد على كل صفقة بين البائع والزبون.
          <br />
          لا نبيع ولا نوصّل، نحمي حقوق الطرفين بالدليل.
        </p>

        <div className="w-full space-y-3 pt-4">
          <Link
            href="/register?role=customer"
            className="block w-full rounded-lg bg-kafil-green p-3 font-bold text-white"
          >
            أنا زبون
          </Link>
          <Link
            href="/register?role=seller"
            className="block w-full rounded-lg border-2 border-kafil-gold p-3 font-bold text-kafil-green"
          >
            أنا بائع
          </Link>
          <Link
            href="/register?role=delegate"
            className="block w-full rounded-lg border-2 border-kafil-gold p-3 font-bold text-kafil-green"
          >
            أنا مندوب شاهد
          </Link>
        </div>
<WhatsAppCTA />
        <p className="pt-2 text-sm text-gray-500">
          لديك حساب؟{" "}
          <Link href="/login" className="font-bold text-kafil-gold">
            تسجيل الدخول
          </Link>
        </p>
      </section>
    </main>
  );
}
