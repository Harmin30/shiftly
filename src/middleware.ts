import { auth } from "@/auth";

export default auth(() => {
  // Placeholder for Phase 2 strict route protection:
  // Protected routes: /home, /calendar, /activity, /leave, /profile
  // If not logged in and visiting protected route, redirect to /login
  // Strict redirects will be enabled in Phase 2 once DB adapter is connected.
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.png$).*)"],
};
