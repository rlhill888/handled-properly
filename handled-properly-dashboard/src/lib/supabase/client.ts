import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

// For use in Client Components. createBrowserClient is a singleton under the
// hood, so calling this from many components still yields one client.
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
}
