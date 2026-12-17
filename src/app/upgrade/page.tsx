"use client";
import Link from "next/link";

export default function UpgradePage(){
 return <div className="container-page max-w-2xl py-10">
  <Link href="/dashboard" className="text-sm font-semibold text-brand-700">← Dashboard</Link>
  <section className="card mt-4">
   <p className="text-sm font-semibold text-brand-700">DokanTools · Pilot version</p>
   <h1 className="mt-2 text-3xl font-extrabold">Paid plans are not available yet</h1>
   <p className="mt-3 leading-7 text-slate-600">We are first validating sales, customer balances, inventory, data protection, and sync reliability. We will not promise a price or unlimited usage until infrastructure costs, free usage limits, and shop-owner needs are measured.</p>
   <div className="mt-5 rounded-xl bg-slate-50 p-4"><h2 className="font-bold">What can I do now?</h2><p className="mt-1 text-sm leading-6 text-slate-600">Use the core features and report issues with records, inventory, or sync. Basic security, accounting integrity, and data export protections will not depend on a paid plan.</p></div>
   <Link href="/dashboard" className="btn-primary mt-5 inline-flex">Return to dashboard</Link>
  </section>
 </div>;
}
