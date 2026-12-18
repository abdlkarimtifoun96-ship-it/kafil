import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PAGES = [
  "/", "/login", "/register", "/forgot-password", "/auth/callback", "/reset", "/unauthorized",
];

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;

  if (!user) {
    if (PUBLIC_PAGES.includes(path)) return response;
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (path.startsWith("/owner") || path.startsWith("/admin")) {
    const { data: profile } = await supabase
      .from("profiles").select("role").eq("id", user.id).single();
    const role = profile?.role ?? null;

    let allowed = role === "owner";

    if (!allowed && path.startsWith("/admin") && role === "admin") {
      const { data: perm } = await supabase
        .from("admin_permissions").select("is_active, expires_at")
        .eq("admin_id", user.id).single();
      allowed = !!perm?.is_active &&
        (!perm.expires_at || new Date(perm.expires_at) > new Date());
    }

    if (!allowed) {
      await supabase.rpc("log_action", {
        p_action: "denied_access",
        p_target_id: null,
        p_target_type: "route",
        p_details: { path, role },
      });
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }
    return response;
  }

  if (path === "/login" || path === "/register") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next|favicon.ico|.*\\..*).*)"],
};
