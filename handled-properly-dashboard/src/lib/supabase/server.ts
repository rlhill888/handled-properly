import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";

// For use in Server Components, Server Actions, and Route Handlers. Create a
// new client per request; never cache it in a module-level variable.
// Server Components can't write cookies or response headers, so the setAll
// call is wrapped in a try/catch there — session refresh (cookies plus the
// no-cache headers @supabase/ssr passes as setAll's second argument) for
// those requests is handled by lib/supabase/proxy.ts instead.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component — ignore, the proxy refreshes instead.
          }
        },
      },
    }
  );
}
