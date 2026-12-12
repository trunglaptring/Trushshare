import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicEnv, isSupabaseConfigured } from "@/lib/env";
import type { Database } from "@/lib/supabase/types";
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
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          supabaseResponse = NextResponse.next({
            request,
          });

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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;

  const isProtectedRoute = PROTECTED_ROUTE_PREFIXES.some((prefix) =>
    matchesRoutePrefix(pathname, prefix),
  );
  if (isProtectedRoute && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = `?next=${encodeURIComponent(`${pathname}${search}`)}`;
    return copyCookies(supabaseResponse, NextResponse.redirect(loginUrl));
  }

  const isGuestAuthRoute = GUEST_AUTH_ROUTES.some((route) =>
    matchesRoutePrefix(pathname, route),
  );
  if (isGuestAuthRoute && user) {
    const nextParam = request.nextUrl.searchParams.get("next");
    const safeNext =
      nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
        ? nextParam
        : "/";
    const redirectUrl = new URL(safeNext, request.url);
    return copyCookies(supabaseResponse, NextResponse.redirect(redirectUrl));
  }

  return supabaseResponse;
}
