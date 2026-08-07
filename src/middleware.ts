import { auth } from "@/auth";
import { NextResponse } from "next/server";

const protectedPrefixes = [
  "/home",
  "/calendar",
  "/activity",
  "/leave",
  "/profile",
];

export default auth((req) => {
  if (process.env.NODE_ENV === "development") {
    return NextResponse.next();
  }

  const isLoggedIn = !!req.auth;
  const { pathname } = req.nextUrl;

  const isProtected = protectedPrefixes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  // Unauthenticated user trying to access protected route -> redirect to /login
  if (!isLoggedIn && isProtected) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }

  // Authenticated user trying to access /login -> redirect to /home
  if (isLoggedIn && pathname === "/login") {
    return NextResponse.redirect(new URL("/home", req.nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sw.js|manifest.json|manifest.webmanifest|offline|icons/.*|apple-touch-icon.*).*)",
  ],
};
