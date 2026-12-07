import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import Assistant from "@/components/Assistant";

const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "OAuth Guides — set up and approve a provider OAuth app",
  description: "Look up any app and get an honest, sourced guide to registering and getting its OAuth app approved.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="border-b border-border bg-card">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
            <Link href="/" className="flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-black font-display text-sm text-white">O</span>
              OAuth Guides
            </Link>
            <nav className="flex items-center gap-5 text-sm text-neutral-600">
              <Link href="/connect" className="-mx-2 inline-flex min-h-10 items-center rounded-lg px-2 font-medium text-foreground hover:bg-neutral-100"><span className="hidden sm:inline">Connect your AI tool</span><span className="sm:hidden">AI tools</span></Link>
              <Link href="/verification" className="-mx-2 inline-flex min-h-10 items-center rounded-lg px-2 hover:bg-neutral-100 hover:text-foreground"><span className="hidden sm:inline">How we tested</span><span className="sm:hidden">Testing</span></Link>
            </nav>
          </div>
        </header>
        {children}
        <Assistant />
      </body>
    </html>
  );
}
