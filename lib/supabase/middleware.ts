import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refreshes the Supabase auth session on every request and redirects
 * unauthenticated users to /login. Called from the root `proxy.ts`.
 *
 * This is an *optimistic* check (see Next's authentication guide): it uses
 * `getClaims()`, which verifies the access token's signature locally against
 * the project's cached JWKS instead of calling the Auth server. Real
 * authorization still happens next to the data (`getAuth()` / `requireUser()`
 * and Postgres RLS).
 *
 * Do not run code between createServerClient and supabase.auth.getClaims() —
 * it can cause hard-to-debug session logout issues.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Refreshes an expired session (writing new cookies via setAll), then
  // verifies the JWT locally.
  const { data } = await supabase.auth.getClaims();
  const isAuthed = Boolean(data?.claims?.sub);

  const { pathname } = request.nextUrl;
  const isAuthRoute = pathname.startsWith("/login") || pathname.startsWith("/auth");

  if (!isAuthed && !isAuthRoute) {
    return redirectWithCookies(request, "/login", supabaseResponse);
  }
  if (isAuthed && pathname.startsWith("/login")) {
    return redirectWithCookies(request, "/", supabaseResponse);
  }

  return supabaseResponse;
}

/**
 * Redirect while keeping any cookies Supabase just wrote. Dropping them after
 * a token refresh would leave the browser holding an already-rotated refresh
 * token, which logs the user out on the next request.
 */
function redirectWithCookies(
  request: NextRequest,
  pathname: string,
  supabaseResponse: NextResponse,
) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  const response = NextResponse.redirect(url);
  supabaseResponse.cookies
    .getAll()
    .forEach((cookie) => response.cookies.set(cookie));
  return response;
}
