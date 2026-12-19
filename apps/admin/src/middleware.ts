import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/auth")) {
    return NextResponse.next();
  }

  const sessionCookie = getSessionCookie(request);
  if (!sessionCookie) {
    return NextResponse.redirect(new URL("/auth/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Skips API proxies, which answer for themselves, and files (anything with an extension) so images load without a session
  matcher: ["/((?!api|trpc|uploads|transfer/|files/|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
