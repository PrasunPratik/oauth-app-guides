import { libraryGuides, generatedGuides } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const origin = new URL(req.url).origin;
  const guides = [...libraryGuides(), ...(await generatedGuides())].map((g) => ({
    slug: g.slug, app: g.app, origin: g.meta.origin, difficulty: g.difficulty, headline: g.headline, quick: g.quick,
    steps: g.steps.length, url: `${origin}/guide/${g.slug}`, json: `${origin}/api/guides/${g.slug}`,
  }));
  return Response.json({ guides }, { headers: { "access-control-allow-origin": "*" } });
}
