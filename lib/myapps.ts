// "My apps": every OAuth app the signed-in person has started, kept in the browser for the prototype.
export type AppStatus = "needs_you" | "agent" | "waiting" | "done";
export type MyApp = { slug: string; app: string; logo?: string; status: AppStatus; next: string; via: string; href: string; updated: string };
const KEY = "og:apps";

export function readApps(): MyApp[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
export function upsertApp(a: Omit<MyApp, "updated"> & { updated?: string }) {
  try {
    const all = readApps().filter((x) => x.slug !== a.slug);
    localStorage.setItem(KEY, JSON.stringify([{ ...a, updated: a.updated ?? new Date().toISOString() }, ...all]));
  } catch {}
}
export function removeApp(slug: string) {
  try { localStorage.setItem(KEY, JSON.stringify(readApps().filter((x) => x.slug !== slug))); } catch {}
}

// A realistic starting dashboard for a new account in the prototype.
export function seedApps() {
  try {
    if (localStorage.getItem("og:seeded")) return;
    const ago = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
    const seed: MyApp[] = [
      { slug: "linkedin", app: "LinkedIn", logo: "/logos/linkedin.svg", status: "needs_you", next: "Request access to the Community Management API", via: "Manual", href: "/guide/linkedin#step-4", updated: ago(5) },
      { slug: "slack", app: "Slack", logo: "/logos/slack.svg", status: "agent", next: "Claude Code is on step 4 of 6: setting scopes", via: "Claude Code", href: "/guide/slack#agent", updated: ago(0.2) },
      { slug: "youtube", app: "YouTube", logo: "/logos/youtube.svg", status: "waiting", next: "Google review: day 3 of up to 10 business days. Test users work meanwhile.", via: "Cursor", href: "/guide/youtube", updated: ago(72) },
      { slug: "github", app: "GitHub", logo: "/logos/github.svg", status: "done", next: "Keys saved to Composio · ac_7KQ2M9XW4PLD", via: "Manual", href: "/guide/github", updated: ago(26) },
    ];
    const have = readApps();
    localStorage.setItem(KEY, JSON.stringify([...have, ...seed.filter((x) => !have.some((h) => h.slug === x.slug))]));
    localStorage.setItem("og:seeded", "1");
  } catch {}
}
