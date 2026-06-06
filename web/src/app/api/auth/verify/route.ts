import { NextResponse } from "next/server";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const COOKIE_NAME = "kongoimmo_token";
const SECURE = process.env.NODE_ENV === "production";

/** Proxy OTP verify — stocke le JWT en cookie httpOnly (option sécurisée). */
export async function POST(req: Request) {
  const body = await req.json();
  const res = await fetch(`${API}/auth/otp/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  if (!res.ok) {
    return NextResponse.json(data, { status: res.status });
  }

  const response = NextResponse.json({ user: data.user, token: data.token });
  response.cookies.set(COOKIE_NAME, data.token, {
    httpOnly: true,
    secure: SECURE,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
