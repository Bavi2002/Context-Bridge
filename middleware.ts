import NextAuth from "next-auth";
import { authConfig } from "./auth.config";
import { NextResponse } from "next/server";

export default NextAuth(authConfig).auth((req) => {
  const { pathname } = req.nextUrl;
  
  const res = NextResponse.next();

  // Add CORS for Chrome Extension API calls
  const corsHeaders = new Headers();
  if (pathname.startsWith("/api/")) {
    const origin = req.headers.get("origin");
    if (origin && origin.startsWith("chrome-extension://")) {
      corsHeaders.set("Access-Control-Allow-Origin", origin);
      corsHeaders.set("Access-Control-Allow-Credentials", "true");
      corsHeaders.set("Access-Control-Allow-Methods", "GET,POST,PATCH,OPTIONS");
      corsHeaders.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    }
  }

  // Handle CORS preflight directly so routes without an OPTIONS handler don't return 405
  if (req.method === "OPTIONS" && pathname.startsWith("/api/")) {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
  }

  corsHeaders.forEach((value, key) => res.headers.set(key, value));

  // Protect dashboard routes
  if (pathname.startsWith("/dashboard")) {
    if (!req.auth) {
      const signInUrl = new URL("/auth/signin", req.url);
      signInUrl.searchParams.set("callbackUrl", req.url);
      return NextResponse.redirect(signInUrl);
    }
  }

  return res;
});

export const config = {
  matcher: ["/dashboard/:path*", "/api/:path*"],
};
