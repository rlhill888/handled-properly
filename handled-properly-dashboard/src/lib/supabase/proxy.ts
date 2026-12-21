import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "./database.types";

const PUBLIC_PORTAL_PATHS = ["/portal/signin"];

// Called from src/proxy.ts on every matched request. Refreshes the Auth
// session cookie and gates /portal/* on being signed in.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  // Cache headers @supabase/ssr hands to setAll. It sends them only with the
  // first cookie write, so collect them for whichever response goes out.
  const sessionHeaders: Record<string, string> = {};

  // Always create a new client per request; never cache it in a
  // module-level variable.
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          // Pass the refreshed tokens on to Server Components (request) and
          // to the browser (response).
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
          // Cache-Control / Expires / Pragma: stop a CDN from caching a
          // response that carries one user's session cookie.
          Object.assign(sessionHeaders, headers);
          Object.entries(sessionHeaders).forEach(([key, value]) =>
            response.headers.set(key, value)
          );
        },
      },
    }
  );

  // Don't run code between createServerClient and getClaims(), and don't
  // remove this call: it's what refreshes an expired session. getClaims()
  // verifies the JWT signature against the project's published keys, so
  // (unlike getSession()) it's safe to trust here.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  const { pathname } = request.nextUrl;
  const isPortalRoute = pathname.startsWith("/portal");
  const isPublicPortalPath = PUBLIC_PORTAL_PATHS.some((path) => pathname.startsWith(path));

  if (isPortalRoute && !isPublicPortalPath && !claims) {
    const redirect = NextResponse.redirect(new URL("/portal/signin", request.url));
    // Carry over what setAll wrote (e.g. clearing a session whose refresh
    // failed). Dropping it leaves the dead tokens in the browser, and every
    // request retries the failed refresh against Supabase Auth.
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    Object.entries(sessionHeaders).forEach(([key, value]) => redirect.headers.set(key, value));
    return redirect;
  }

  // Role-based section routing (admin vs staff) happens in each section's
  // layout, which knows how to look up the caller's role — the proxy only
  // enforces "must be signed in at all" here to keep it fast and simple.

  // Return `response` as is. If you need a different response object, copy
  // its cookies and headers over, or the browser and server sessions drift
  // out of sync and users get signed out.
  return response;
}
