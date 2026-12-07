import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { connection } from "next/server";
import { getSession, makePlan, type Session } from "@/lib/sessions";
import type { Capability } from "@/lib/methods";
import { getGuide } from "@/lib/store";
import LiveSession from "@/components/LiveSession";

export const metadata: Metadata = { title: "Setup session", robots: { index: false } };

// The watch page for a setup session: live progress from the agent, and the place a person finishes "your turn" steps.
export default async function SessionPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ demo?: string }> }) {
  await connection();
  const id = (await params).id;
  if (id.startsWith("demo-")) {
    const g = await getGuide(id.slice(5));
    if (!g) notFound();
    const caps: Capability[] = ["api", "browser", "shell"];
    const demo: Session = {
      id: "demo", slug: g.slug, app: g.app.replace(/ \(.*\)/, ""), agent: "Claude Code", via: "demo", caps, startedAt: new Date().toISOString(),
      steps: makePlan(g, caps).map((p) => ({ ...p, status: "todo" })), next: 1, waitingForYou: false, complete: false,
    };
    return (
      <main className="mx-auto w-full min-w-0 max-w-5xl px-6 py-8">
        <LiveSession initial={demo} logo={g.logo} wait={g.quick.wait} review={g.quick.review === "Required"} runDemo local />
      </main>
    );
  }
  const s = await getSession(id);
  if (!s) notFound();
  const g = await getGuide(s.slug);
  return (
    <main className="mx-auto w-full min-w-0 max-w-5xl px-6 py-8">
      <LiveSession initial={s} logo={g?.logo} wait={g?.quick.wait ?? ""} review={g?.quick.review === "Required"} runDemo={(await searchParams).demo === "1" && s.via === "demo"} />
    </main>
  );
}
