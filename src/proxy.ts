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
  if (!url || !key || !request.cookies.getAll().some(({ name }) =>
    name === "sb-mainstage-team-auth" || name.startsWith("sb-mainstage-team-auth."))) {
    return denied();
  }

  let response = NextResponse.next({ request });
  response.headers.set("Cache-Control", "private, no-store");
  const supabase = createServerClient(url, key, {
    cookieOptions: { name: "sb-mainstage-team-auth" },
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
    if (error || !user) return denied();
    const { data: profile, error: profileError } = await supabase
      .from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profileError || !profile || !["admin", "editor"].includes(profile.role)) return denied();
    return response;
  } catch {
    return denied();
  }
}

export const config = { matcher: ["/backoffice/:path*"] };
