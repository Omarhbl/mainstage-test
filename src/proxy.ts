import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Next.js 16 calls middleware "proxy". Run before rendering can stream data.
export async function proxy(request: NextRequest) {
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

export const config = { matcher: ["/backoffice/:path*", "/backstage/:path*", "/login"] };
