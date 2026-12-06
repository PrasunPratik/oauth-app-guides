export const dynamic = "force-dynamic";
export function GET(req: Request) {
  const o = new URL(req.url).origin;
  return new Response(`# OAuth app guides
Step-by-step guides for creating and getting approved a provider OAuth app. Each step is marked tested, sourced or unverified, and says whether an agent or a human does it.

- List: ${o}/api/guides
- One guide (JSON): ${o}/api/guides/<app>   e.g. github, slack, google
- MCP server (HTTP, JSON-RPC): ${o}/api/mcp   tools: list_guides, lookup_guide, get_step

Agents can do the navigation and form-filling steps. Steps marked "you" (account sign-in, Company Page admin, approvals, secrets) need a human.
`, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
