"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Header() {
  const [email, setEmail] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const isLocalWorkspace = pathname === "/local-invoice" || pathname === "/local-invoice/" || pathname === "/quick-invoice" || pathname === "/quick-invoice/";
  useEffect(() => {
    if (isLocalWorkspace) {
      setEmail(null);
      return;
    }
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setEmail(session?.user?.email ?? null));
    return () => listener.subscription.unsubscribe();
  }, [isLocalWorkspace, pathname]);
  async function logout() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }
  return <header className="border-b bg-white">
    <div className="container-page flex items-center justify-between py-3">
      <Link href="/" className="text-xl font-extrabold text-brand-700">DokanTools</Link>
      <nav className="flex items-center gap-3 text-sm">
        {isLocalWorkspace
          ? <><Link href="/" className="hover:text-brand-700">Home</Link>{pathname.startsWith("/quick-invoice") ? <Link href="/local-invoice/" className="font-semibold text-brand-700">Advanced tools</Link> : <Link href="/quick-invoice/" className="font-semibold text-brand-700">Quick Invoice</Link>}</>
          : <><Link href="/#features" className="hidden sm:inline hover:text-brand-700">Features</Link><Link href="/quick-invoice/" className="hidden sm:inline font-semibold text-brand-700">Quick Invoice</Link>{email ? <><Link href="/dashboard" className="font-semibold">Dashboard</Link><button onClick={logout} className="btn-secondary">Log out</button></> : <><Link href="/login" className="hover:text-brand-700">Log in</Link><Link href="/signup" className="btn-primary">Start for free</Link></>}</>}
      </nav>
    </div>
  </header>;
}
