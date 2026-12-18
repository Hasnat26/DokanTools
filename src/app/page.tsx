import Link from "next/link";

const features = [
  ["Browser-local inventory", "Track catalogue products, stock movements, purchase receipts, and landed cost in this browser."],
  ["Draft invoices and A6 PDFs", "Save invoice drafts locally and generate a compact PDF. Invoice issuance is OFF."],
  ["Expenses and profit summary", "Record operating expenses separately from acquisition costs and review local gross and net profit."],
  ["Workspace currency", "Choose from 12 common ISO currencies before financial records exist. DokanTools never converts amounts."],
  ["Local backup", "Export and restore a workspace backup. Keep a separate copy outside this browser profile."],
  ["Legacy account pages", "Older account-backed shop tools remain available in limited scope and use their existing data model."]
];
export default function Home() {
  return <div>
    <section className="bg-gradient-to-b from-brand-50 to-slate-50">
      <div className="container-page grid gap-10 py-16 md:grid-cols-2 md:items-center md:py-24">
        <div><span className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-brand-700 shadow-sm">For independent retailers worldwide</span>
          <h1 className="mt-5 text-4xl font-black leading-tight md:text-5xl">A clearer day at the shop, <span className="text-brand-700">wherever you trade</span></h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">Manage products, stock costs, local invoice drafts, and operating expenses with tools designed for small retail businesses.</p>
          <div className="mt-7 flex flex-wrap gap-3"><Link className="btn-primary" href="/quick-invoice/">Create a Quick Invoice</Link><Link className="btn-secondary" href="/local-invoice/">Open advanced inventory tools</Link></div>
          <p className="mt-4 text-sm text-slate-500">Browser-local records · No automatic exchange rates · Invoice issuance OFF</p>
        </div>
        <div className="card"><div className="flex items-center justify-between"><div><p className="muted">Today at the shop</p><h2 className="text-2xl font-bold">My shop</h2></div><div className="rounded-xl bg-brand-50 p-3 text-3xl">▦</div></div>
          <div className="mt-6 grid grid-cols-2 gap-3"><div className="rounded-xl bg-slate-50 p-4"><p className="muted">Inventory items</p><p className="mt-1 text-2xl font-bold">Products and units</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="muted">Stock cost</p><p className="mt-1 text-2xl font-bold">Moving average</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="muted">Documents</p><p className="mt-1 text-2xl font-bold">Draft only</p></div><div className="rounded-xl bg-brand-50 p-4"><p className="muted">Workspace</p><p className="mt-1 font-bold text-brand-700">Saved on this device</p></div></div>
          <p className="mt-4 text-xs text-slate-400">Product scope and labels describe implemented local workflows.</p>
        </div>
      </div>
    </section>
    <section id="features" className="container-page py-16"><div className="max-w-2xl"><h2 className="text-3xl font-extrabold">A practical foundation for small retail</h2><p className="mt-3 text-slate-600">Start with private, browser-local inventory and draft workflows. Account-backed legacy features have a separate scope.</p></div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{features.map(([title, desc], i) => <article key={title} className="card"><div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 font-bold text-brand-700">{i + 1}</div><h3 className="text-lg font-bold">{title}</h3><p className="mt-2 leading-7 text-slate-600">{desc}</p></article>)}</div>
    </section>
    <section className="container-page pb-16"><div className="card"><h3 className="text-xl font-bold">What is and is not enabled</h3><p className="mt-2 leading-7 text-slate-600">Quick Invoice creates local drafts and branded A6 PDFs. The separate advanced workspace supports inventory, purchases, expenses, completed-sale recording, local backups, and profit summaries. Completed sales update stock but do not issue invoices.</p><p className="mt-3 leading-7 text-slate-600">Cloud synchronization, multi-device conflict handling, automatic currency conversion, and formal invoice issuance are not enabled in the local workspace. Invoice issuance remains OFF.</p><Link href="/quick-invoice/" className="btn-primary mt-6 inline-flex">Create a Quick Invoice</Link></div></section>
  </div>;
}
