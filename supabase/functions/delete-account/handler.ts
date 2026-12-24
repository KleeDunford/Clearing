/**
 * Deletes the account of whoever is calling, and nobody else's. Deleting the auth user deletes its
 * records too (the table's foreign key cascades).
 *
 * Kept apart from index.ts so it can be tested without Deno or a Supabase project.
 */
export interface Accounts {
  /** The id of the person this token belongs to, checked with the auth server. Null if invalid. */
  whoHas(token: string): Promise<string | null>;
  delete(userId: string): Promise<void>;
}

/**
 * Clearing has no passwords, so one that works was set by somebody else: see records_owner() in
 * the migration. Read it only from a token the auth server has accepted.
 */
export function usedPassword(token: string): boolean {
  const part = token.split(".")[1] ?? "";
  const { amr = [] } = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/"))) as {
    amr?: (string | { method: string })[];
  };
  return amr.some((how) => (typeof how === "string" ? how : how.method) === "password");
}

const HEADERS = {
  // The web app may be served from any address; the token is what proves who is asking.
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: HEADERS });

export async function handle(req: Request, accounts: Accounts): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: HEADERS });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed" });
  const token = /^Bearer (\S+)$/i.exec(req.headers.get("authorization") ?? "")?.[1];
  if (!token) return reply(401, { error: "Not signed in" });
  try {
    const userId = await accounts.whoHas(token);
    if (!userId) return reply(401, { error: "Not signed in" });
    await accounts.delete(userId);
    return reply(200, { deleted: true });
  } catch (error) {
    // Seen only in the project's function logs. Never the token, never the person's records.
    console.error("delete-account failed:", error instanceof Error ? error.message : "unknown");
    return reply(500, { error: "The account was not deleted" });
  }
}
