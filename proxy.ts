import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const key = new TextEncoder().encode(process.env.SESSION_SECRET!);

export async function proxy(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  let role: string | null = null;

  if (token) {
    try {
      role = (await jwtVerify(token, key)).payload.role as string;
    } catch {}
  }

  if (!role) return NextResponse.redirect(new URL("/login", req.url));

  if (req.nextUrl.pathname.startsWith("/librarian") && role !== "librarian") {
    return NextResponse.redirect(new URL("/member", req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/member/:path*", "/librarian/:path*"] };
