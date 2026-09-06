import { NextRequest, NextResponse } from "next/server";

/** Paths accessible without a token. */
const PUBLIC_PATHS = ["/login", "/setup"];

/**
 * Edge middleware — runs before any page renders.
 *
 * Rules:
 *  • /              → always pass through (root page handles onboarding check itself)
 *  • /login /setup  → if token present → redirect to /dashboard (already signed in)
 *  • everything else → if no token → redirect to /login
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("ptrail_token")?.value;

  // Root page manages its own redirect (onboarding vs login).
  if (pathname === "/") {
    return NextResponse.next();
  }

  // Public auth paths — bounce authenticated users away.
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    if (token) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.next();
  }

  // All other routes require a token.
  if (!token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
