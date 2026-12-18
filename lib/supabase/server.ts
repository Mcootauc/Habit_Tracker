import "server-only";

import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Supabase client for Server Components, Server Actions, and Route Handlers.
 * Reads/writes the auth session from the request cookies.
 *
 * Wrapped in React `cache()` so a single render pass shares one client.
 */
export const createClient = cache(async () => {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if `proxy.ts` refreshes the session.
          }
        },
      },
    },
  );
});

export type AuthUser = { id: string; email: string | null };

let warnedSymmetricJwt = false;

/**
 * Returns the signed-in user (or null), memoized per render pass.
 *
 * Uses `getClaims()`: the access token's signature and expiry are verified
 * locally against the project's JWKS (cached process-wide for 10 minutes), so
 * there is normally no request to the Auth server. Tradeoff: a session revoked
 * server-side stays usable until its access token expires — the same rule
 * PostgREST/RLS already applies to that token. Never use `getSession()` here;
 * it does not verify the cookie.
 */
export const getAuth = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (
    process.env.NODE_ENV !== "production" &&
    data?.header.alg.startsWith("HS") &&
    !warnedSymmetricJwt
  ) {
    warnedSymmetricJwt = true;
    console.warn(
      "[auth] Access token is HS-signed, so getClaims() falls back to a " +
        "network getUser() call. Enable asymmetric JWT signing keys in " +
        "Supabase to get local verification.",
    );
  }

  const user: AuthUser | null =
    !error && claims?.sub
      ? { id: claims.sub, email: claims.email ?? null }
      : null;

  return { supabase, user };
});

/**
 * Helper to ensure the user is logged in before performing a server action
 * or data read. Throws if unauthorized.
 */
export async function requireUser() {
  const { supabase, user } = await getAuth();
  if (!user) throw new Error("Unauthorized");
  return { supabase, user };
}
