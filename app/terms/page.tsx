export default function TermsPage() {
  return (
    <main dir="rtl" className="mx-auto max-w-md space-y-5 bg-white p-6 text-lg leading-relaxed">
      <h1 className="text-2xl font-bold text-kafil-green">شروط استخدام كفيل</h1>
      <p className="rounded-2xl bg-kafil-gold/10 p-4 text-sm">
        هذه مسودة عامة توضح الفكرة، ولا تُعدّ وثيقة قانونية نهائية، وتُراجع قبل الإطلاق.
      </p>

      <section className="space-y-2">
        <h2 className="font-bold text-kafil-green">1. ما هو كفيل</h2>
        <p>كفيل ضامن للمعاملة بين البائع والزبون، ولا يبيع ولا يوصّل، ولا يتدخل في ثمن المنتج أو مبلغ التوصيل.</p>
      </section>

      <section className="space-y-2">
        <h2 className="font-bold text-kafil-green">2. الضمان</h2>
        <p>يضع كل طرف ضماناً يساوي مبلغ التوصيل المتفق عليه في الطلب. يُسترجع الضمان عند نجاح المعاملة بعد خصم عمولة كفيل.</p>
      </section>

      <section className="space-y-2">
        <h2 className="font-bold text-kafil-green">3. العمولة</h2>
        <p>عمولة كفيل ثابتة في كل معاملة، ويحدد قيمتها كفيل وتُعرض قبل أي إيداع. تُقسَّم بين كفيل والمندوب الشاهد.</p>
      </section>

      <section className="space-y-2">
        <h2 className="font-bold text-kafil-green">4. الشهادة</h2>
        <p>المندوب الشاهد يحضر المعاملة ويصوّر ما يحدث، وهذه الشهادة هي الدليل المعتمد. ويجب أن يكون المندوب محايداً.</p>
      </section>

      <section className="space-y-2">
        <h2 className="font-bold text-kafil-green">5. الغش</h2>
        <p>إذا ثبت غش أحد الطرفين، يُعطى الطرف الموثوق ضمانه وضمان الطرف الغاش بعد خصم العمولة.</p>
      </section>

      <section className="space-y-2">
        <h2 className="font-bold text-kafil-green">6. الخصوصية</h2>
        <p>تُستعمل بياناتك لتشغيل المعاملات فقط، ولا تُعرض أرقام الهواتف إلا لأطراف المعاملة.</p>
      </section>
    </main>
  );
}
