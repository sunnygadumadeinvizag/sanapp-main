import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function normalizeReturnTo(raw: string | null, basePath: string): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("..")) {
    return "/";
  }
  if (basePath && (raw === basePath || raw.startsWith(basePath + "/"))) {
    return raw.slice(basePath.length) || "/";
  }
  return raw;
}

export async function GET(request: NextRequest) {
  const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || process.env.BASE_PATH || "/main";
  const state = crypto.randomUUID().replaceAll("-", "");
  const returnTo = normalizeReturnTo(request.nextUrl.searchParams.get("returnTo"), BASE_PATH);
  const authorizeUrl = new URL(process.env.SSO_BASE_URL! + "/authorize");
  authorizeUrl.searchParams.set("client_id", process.env.MAIN_CLIENT_ID!);
  authorizeUrl.searchParams.set("redirect_uri", `${process.env.MAIN_BASE_URL}/auth/callback`);
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("state", state);

  const res = NextResponse.redirect(authorizeUrl);
  res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.cookies.set("main_session", "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
    secure: process.env.COOKIE_SECURE === "true",
  });
  res.cookies.set("main_oauth_state", state, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 1800 });
  res.cookies.set("main_return_to", returnTo, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 1800 });
  return res;
}
