import Link from "next/link";
import Logo from "@/components/Logo";
import { libraryGuides } from "@/lib/store";

export default function NotFound() {
  const guides = libraryGuides();
  return (
    <main className="mx-auto max-w-2xl px-6 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">404</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">We don&apos;t have that guide yet</h1>
      <p className="mt-3 text-neutral-500">Search for the app on the home page and we&apos;ll generate one, or open a ready guide:</p>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        {guides.map((g) => (
          <Link key={g.slug} href={`/guide/${g.slug}`} className="inline-flex items-center gap-2 rounded-full border border-border bg-white py-1.5 pl-1.5 pr-4 text-sm font-medium hover:border-neutral-400">
            <Logo src={g.logo} name={g.app} size={28} />{g.app.replace(/ \(.*\)/, "")}
          </Link>
        ))}
      </div>
      <Link href="/" className="mt-8 inline-block rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white">Back to home</Link>
    </main>
  );
}
