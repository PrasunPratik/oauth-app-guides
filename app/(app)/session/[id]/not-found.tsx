import Link from "next/link";

export default function SessionNotFound() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">404</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">No setup session with that link</h1>
      <p className="mt-3 text-neutral-500">Check the link your agent sent, or start a new setup from any guide.</p>
      <Link href="/guides" className="mt-8 inline-block rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white">Find an app</Link>
    </main>
  );
}
