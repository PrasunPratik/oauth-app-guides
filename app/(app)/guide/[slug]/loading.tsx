import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <main className="mx-auto grid max-w-3xl place-items-center px-6 py-24 text-center">
      <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden />
      <p className="mt-3 font-semibold">Opening the guide…</p>
      <p className="mt-1 text-sm text-neutral-600">If it&apos;s new, our agent is reading the app&apos;s docs. This can take up to a minute.</p>
    </main>
  );
}
