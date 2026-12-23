import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import { handle, usedPassword } from "./handler.ts";

/** Supabase provides these to every function. Newer projects have a list of named secret keys. */
function secretKey(): string {
  const named = Deno.env.get("SUPABASE_SECRET_KEYS");
  const key = named ? JSON.parse(named).default : Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!key) throw new Error("No secret key");
  return key;
}

Deno.serve((req) => {
  const { auth } = createClient(Deno.env.get("SUPABASE_URL")!, secretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return handle(req, {
    async whoHas(token) {
      const { data, error } = await auth.getUser(token);
      // A refused token is an answer. Anything else is a problem worth reporting as one.
      if (error && !(error.status && error.status >= 400 && error.status < 500)) throw error;
      return data.user && !usedPassword(token) ? data.user.id : null;
    },
    async delete(userId) {
      const { error } = await auth.admin.deleteUser(userId);
      if (error) throw error;
    },
  });
});
