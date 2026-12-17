import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import PwaRegister from "@/components/PwaRegister";

export const metadata: Metadata = {
  title: "DokanTools — Digital tools for small shops",
  description: "Baki Khata, memo, stock alert and QR shop pages, made simple.",
  manifest: "/manifest.webmanifest"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><Header /><PwaRegister /><main>{children}</main><footer className="mt-16 border-t bg-white py-8 text-center text-sm text-slate-500">DokanTools · Digital tools for small shops · Free to start</footer></body></html>;
}
