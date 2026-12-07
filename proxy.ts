import { NextResponse, type NextRequest } from "next/server";

// OG is a company tool: every page needs sign-in. The API, MCP and llms.txt stay open for agents.
export function proxy(req: NextRequest) {
  if (req.cookies.get("og_user")?.value) return NextResponse.next();
  const url = new URL("/login", req.url);
  const next = req.nextUrl.pathname + req.nextUrl.search;
  if (next !== "/") url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|login|llms.txt|_next|favicon.ico|ai-tools/|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
};
