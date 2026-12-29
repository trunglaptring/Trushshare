import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicEnv, isSupabaseConfigured } from "@/lib/env";
import type { Database } from "@/lib/supabase/types";
import { sanitizeRedirectPath } from "@/modules/auth/redirect";
import { REMEMBER_ME_COOKIE } from "@/modules/auth/profile-sync";

const PROTECTED_ROUTE_PREFIXES = [
  "/account",
  "/applications",
  "/business",
  "/worker",
] as const;

const GUEST_AUTH_ROUTES = ["/login", "/register"] as const;

function matchesRoutePrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function copyCookies(source: NextResponse, target: NextResponse): NextResponse {
  source.cookies.getAll().forEach((cookie) => {
    target.cookies.set(cookie);
  });
  for (const name of ["Cache-Control", "Expires", "Pragma"]) {
    const value = source.headers.get(name);
    if (value) target.headers.set(name, value);
  }
  return target;
}

/**
 * Refreshes the Supabase auth session on incoming requests, enforces session-only
 * cookies when "Ghi nhớ đăng nhập" was unchecked, protects authenticated routes,
 * and redirects signed-in users away from /login and /register.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  if (!isSupabaseConfigured()) {
    return supabaseResponse;
  }

  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY } =
    getPublicEnv();
  const isSessionOnly =
    request.cookies.get(REMEMBER_ME_COOKIE)?.value === "0";

  const supabase = createServerClient<Database>(
    NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          supabaseResponse = NextResponse.next({
            request,
          });

          // Preserve Supabase SSR's no-store headers whenever it rotates tokens.
          for (const [name, value] of Object.entries(headers)) {
            supabaseResponse.headers.set(name, value);
          }
          cookiesToSet.forEach(({ name, value, options }) => {
            if (isSessionOnly && value) {
              const sessionOptions = { ...options };
              delete sessionOptions.maxAge;
              delete sessionOptions.expires;
              supabaseResponse.cookies.set(name, value, sessionOptions);
            } else {
              supabaseResponse.cookies.set(name, value, options);
            }
          });
        },
      },
    },
  );

  const { pathname, search } = request.nextUrl;
  const isProtectedRoute = PROTECTED_ROUTE_PREFIXES.some((prefix) =>
    matchesRoutePrefix(pathname, prefix),
  );
  const isGuestAuthRoute = GUEST_AUTH_ROUTES.some((route) =>
    matchesRoutePrefix(pathname, route),
  );
  const isNavigation = request.method === "GET" || request.method === "HEAD";
  if (!isNavigation || (!isProtectedRoute && !isGuestAuthRoute)) {
    // Never redirect a Server Action POST in the middle of changing sessions.
    // Refresh cookies only. No authorization uses the result of getSession():
    // every personal read or mutation verifies getUser() independently.
    await supabase.auth.getSession();
    return supabaseResponse;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (isProtectedRoute && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = `?next=${encodeURIComponent(`${pathname}${search}`)}`;
    return copyCookies(supabaseResponse, NextResponse.redirect(loginUrl));
  }

  if (isGuestAuthRoute && user) {
    const safeNext = sanitizeRedirectPath(request.nextUrl.searchParams.get("next"));
    const redirectUrl = new URL(safeNext, request.url);
    return copyCookies(supabaseResponse, NextResponse.redirect(redirectUrl));
  }

  return supabaseResponse;
}
