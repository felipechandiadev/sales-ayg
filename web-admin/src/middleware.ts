import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    // Middleware logic if needed
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => {
        // User must have a token to access protected routes
        return !!token;
      },
    },
    pages: {
      signIn: "/",
    },
  }
);

// Protect all routes under /admin
export const config = {
  matcher: ["/admin/:path*"],
};
