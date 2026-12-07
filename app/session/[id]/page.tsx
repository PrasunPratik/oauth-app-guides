import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { connection } from "next/server";
import { getSession } from "@/lib/sessions";
import { getGuide } from "@/lib/store";
import LiveSession from "@/components/LiveSession";

export const metadata: Metadata = { title: "Setup session", robots: { index: false } };

// The watch page for a setup session: live progress from the agent, and the place a person finishes "your turn" steps.
export default async function SessionPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ demo?: string }> }) {
  await connection();
  const s = await getSession((await params).id);
  if (!s) notFound();
  const g = await getGuide(s.slug);
  return (
    <main className="mx-auto w-full min-w-0 max-w-5xl px-6 py-8">
      <LiveSession initial={s} logo={g?.logo} wait={g?.quick.wait ?? ""} review={g?.quick.review === "Required"} runDemo={(await searchParams).demo === "1" && s.via === "demo"} />
    </main>
  );
}
