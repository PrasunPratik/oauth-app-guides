// Prototype sign-in: a cookie holds the signed-in person. No password or provider token is used.
export type User = { name: string; email: string; company: string };
export const USER_COOKIE = "og_user";
export const DEMO_USER: User = { name: "Alex Morgan", email: "alex@acme-agents.dev", company: "Acme Agents" };

export function parseUser(raw?: string): User | null {
  if (!raw) return null;
  try { const u = JSON.parse(decodeURIComponent(raw)); return u && u.email ? u : null; } catch { return null; }
}
