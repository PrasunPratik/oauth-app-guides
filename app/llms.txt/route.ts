export const dynamic = "force-dynamic";
export function GET(req: Request) {
  const o = new URL(req.url).origin;
  return new Response(`# OG (OAuth Guide)
Step-by-step guides for creating a provider OAuth app (so an AI agent can act in Gmail, Slack, HubSpot...) and getting it approved. Each step says whether an agent or a human does it and whether it was tested, sourced or unverified. Every guide ends with how to connect the agent.

## MCP server
URL: ${o}/api/mcp   (Streamable HTTP, no auth)
Tools: start_setup, report_step, get_session, save_keys, get_guide (researches new apps live), search_guides, get_step, connect_agent
Claude Code: claude mcp add --transport http oauth-guides ${o}/api/mcp

## HTTP
- List: ${o}/api/guides
- One guide as JSON: ${o}/api/guides/<app>   e.g. github, slack, xero
- One guide as an agent runbook (markdown): ${o}/api/guides/<app>?format=md
- Setup session (for agents doing the setup):
  POST ${o}/api/sessions  {"app":"slack","agent":"My agent","capabilities":["api","browser","shell"]}  -> plan, watch link, whatToDoNow
  GET  ${o}/api/sessions/<id>  -> state (poll while the user does a step)
  POST ${o}/api/sessions/<id>/steps/<n>  {"status":"working|done|failed|needs_you","note":"..."}
  POST ${o}/api/sessions/<id>/keys  {"clientId":"...","clientSecret":"..."}  header x-composio-api-key (optional; without it a demo ID). Returns only the auth config ID.
- Research a new app live: POST ${o}/api/generate  {"query":"<app name or website>"}  (streams progress, ends with {"type":"done","slug":...})

Agents do the navigation, form-filling and drafting steps. Steps marked HUMAN (sign-in, accepting terms, storing the client secret, submitting a review) need the user. Never ask the user to paste a secret into a chat.
`, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
