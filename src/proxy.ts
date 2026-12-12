import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Next.js 16 calls middleware "proxy". Run before rendering can stream data.
async function authorize(request: NextRequest) {
  if (!/^\/(?:backoffice|backstage)(?:\/|$)/.test(request.nextUrl.pathname) && request.nextUrl.pathname !== "/login") {
    return NextResponse.next({ request });
  }
  const denied = () => {
    const response = NextResponse.redirect(new URL("/login", request.url), 307);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  };
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const teamOnly = request.nextUrl.pathname.startsWith("/backoffice");
  const cookieName = request.nextUrl.pathname.startsWith("/backstage")
    ? "sb-mainstage-client-auth" : "sb-mainstage-team-auth";
  const pass = () => NextResponse.next({ request });
  if (!url || !key || !request.cookies.getAll().some(({ name }) =>
    name === cookieName || name.startsWith(`${cookieName}.`))) {
    return teamOnly ? denied() : pass();
  }

  let response = NextResponse.next({ request });
  response.headers.set("Cache-Control", "private, no-store");
  const supabase = createServerClient(url, key, {
    cookieOptions: {
      name: cookieName, httpOnly: true,
      secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/",
    },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (values) => {
        for (const { name, value } of values) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        response.headers.set("Cache-Control", "private, no-store");
        for (const { name, value, options } of values) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return teamOnly ? denied() : response;
    // Partner ownership checks remain in each portal page/action. This pass
    // refreshes HttpOnly sessions before their server components render.
    if (!teamOnly) return response;
    const { data: profile, error: profileError } = await supabase
      .from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profileError || !profile || !["admin", "editor"].includes(profile.role)) return denied();
    return response;
  } catch {
    return teamOnly ? denied() : response;
  }
}

export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://www.googletagmanager.com${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob: https://radio.themainstagent.com https://res.cloudinary.com",
    "connect-src 'self' https://*.supabase.co https://*.google-analytics.com https://www.googletagmanager.com https://radio.themainstagent.com",
    "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://open.spotify.com https://challenges.cloudflare.com",
    "style-src 'self' 'unsafe-inline'", "font-src 'self' data:",
    "object-src 'none'", "base-uri 'self'", "frame-ancestors 'self'", "form-action 'self'",
  ].join("; ");
  // Override incoming values so visitors cannot supply their own trusted nonce.
  request.headers.delete("Content-Security-Policy");
  request.headers.set("Content-Security-Policy-Report-Only", policy);
  request.headers.set("x-nonce", nonce);
  const response = await authorize(request);
  response.headers.set("Content-Security-Policy-Report-Only", policy);
  return response;
}

export const config = { matcher: ["/((?!api|_next/static|_next/image|.*\\.[^/]+$).*)"] };
