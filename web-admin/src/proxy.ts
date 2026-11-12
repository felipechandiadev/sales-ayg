import { withAuth } from "next-auth/middleware";
import { NextRequest } from "next/server";
import { authCookies } from "@/lib/auth/cookies";

export default withAuth(
  function proxy(req: NextRequest) {
    // Auth proxy only - no proxy logic here
    // API routes are handled by Server Actions + Backend calls
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        // User must have a token to access protected routes
        return !!token;
      },
    },
    cookies: authCookies,
    pages: {
      signIn: "/",
    },
  }
);

// Only protect /admin routes - API routes are handled via Server Actions
export const config = {
  matcher: ["/admin/:path*"],
};
