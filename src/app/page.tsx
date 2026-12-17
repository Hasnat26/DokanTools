import Link from "next/link";

const features = [
  ["Customer balances", "Track amounts due and payments by customer phone number."],
  ["Memo / Invoice", "Create invoices quickly, download PDFs, and share them on WhatsApp."],
  ["Stock alerts", "See low-stock products and products nearing expiry."],
  ["Main QR code", "Share your public shop page, contact details, and offers with one QR code."],
  ["Public shop page", "Show shop information, offers, and selected products approved by the owner; private balances remain hidden."],
  ["WhatsApp Free Share", "Open a prefilled message without a WhatsApp API."]
];
export default function Home() {
  return <div>
    <section className="bg-gradient-to-b from-brand-50 to-slate-50">
      <div className="container-page grid gap-10 py-16 md:grid-cols-2 md:items-center md:py-24">
        <div><span className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-brand-700 shadow-sm">For small shops in Bangladesh</span>
          <h1 className="mt-5 text-4xl font-black leading-tight md:text-5xl">Shop accounting, <span className="text-brand-700">all in one place</span></h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">Track balances, create memos, monitor stock alerts, and share your shop QR page from your phone.</p>
          <div className="mt-7 flex flex-wrap gap-3"><Link className="btn-primary" href="/signup">Start for free</Link><Link className="btn-secondary" href="/#features">Explore features</Link><Link className="btn-secondary" href="/local-invoice/">Local Invoice · Offline-ready</Link></div>
          <p className="mt-4 text-sm text-slate-500">Start at low cost · Pilot version · Pricing and usage limits under review</p>
        </div>
        <div className="card"><div className="flex items-center justify-between"><div><p className="muted">Today at the shop</p><h2 className="text-2xl font-bold">My shop</h2></div><div className="rounded-xl bg-brand-50 p-3 text-3xl">▦</div></div>
          <div className="mt-6 grid grid-cols-2 gap-3"><div className="rounded-xl bg-slate-50 p-4"><p className="muted">Total outstanding</p><p className="mt-1 text-2xl font-bold">৳8,450</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="muted">Low stock</p><p className="mt-1 text-2xl font-bold">3 products</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="muted">Today’s memos</p><p className="mt-1 text-2xl font-bold">12</p></div><div className="rounded-xl bg-brand-50 p-4"><p className="muted">Shop QR code</p><p className="mt-1 font-bold text-brand-700">Ready to share</p></div></div>
          <p className="mt-4 text-xs text-slate-400">Demo illustration — not real data</p>
        </div>
      </div>
    </section>
    <section id="features" className="container-page py-16"><div className="max-w-2xl"><h2 className="text-3xl font-extrabold">Essential shop tools</h2><p className="mt-3 text-slate-600">One account, one shop, one QR code. The shop owner controls what information is public.</p></div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{features.map(([title, desc], i) => <article key={title} className="card"><div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 font-bold text-brand-700">{i + 1}</div><h3 className="text-lg font-bold">{title}</h3><p className="mt-2 leading-7 text-slate-600">{desc}</p></article>)}</div>
    </section>
    <section className="container-page pb-16"><div className="card"><h3 className="text-xl font-bold">Pilot version</h3><p className="mt-2 leading-7 text-slate-600">DokanTools is focused first on making core workflows safe and reliable. Free and paid usage limits, server costs, and advanced feature pricing will be set after real-world testing.</p><ul className="mt-4 space-y-2 text-slate-600"><li>✓ Core sales, customer balance, and inventory workflows</li><li>✓ Shop-level data protection and change history</li><li>✓ A safe public shop page</li><li>✓ Performance and reliability checks during the pilot</li></ul><Link href="/signup" className="btn-primary mt-6 inline-flex">Start the pilot version</Link></div></section>
  </div>;
}
