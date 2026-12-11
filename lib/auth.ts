import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";

export const ORG_COOKIE = "vs_org";
export const VENDOR_COOKIE = "vs_vendor";

export type OrgSession = { kind: "org"; id: number; name: string; email: string; role: Role; orgId: number; orgName: string; demo?: boolean };
export type VendorSession = { kind: "vendor"; id: number; name: string; email: string; orgId: number; orgName?: string; demo?: boolean };
export type Role = "admin" | "buyer" | "evaluator" | "viewer";

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s && process.env.NODE_ENV === "production" && process.env.VERCEL) {
    console.warn("SESSION_SECRET is not set – using an insecure fallback. Set it in Vercel project settings.");
  }
  return new TextEncoder().encode(s || "dev-only-insecure-secret-please-set-SESSION_SECRET");
}

export const hashPassword = (pw: string) => bcrypt.hash(pw, 10);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

export async function setSession(cookie: string, payload: OrgSession | VendorSession) {
  const token = await new SignJWT(payload as any)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
  (await cookies()).set(cookie, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSession(cookie: string) {
  (await cookies()).delete(cookie);
}

async function read<T>(cookie: string, kind: string): Promise<T | null> {
  const token = (await cookies()).get(cookie)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (payload.kind !== kind || typeof payload.orgId !== "number") return null;
    return payload as unknown as T;
  } catch {
    return null;
  }
}

export const getOrgSession = () => read<OrgSession>(ORG_COOKIE, "org");
export const getVendorSession = () => read<VendorSession>(VENDOR_COOKIE, "vendor");

export async function requireOrgPage(): Promise<OrgSession> {
  const s = await getOrgSession();
  if (!s) redirect("/login");
  return s;
}

export async function requireVendorPage(): Promise<VendorSession> {
  const s = await getVendorSession();
  if (!s) redirect("/vendor");
  return s;
}

export const can = {
  edit: (r: Role) => r === "admin" || r === "buyer",
  evaluate: (r: Role) => r === "admin" || r === "buyer" || r === "evaluator",
  admin: (r: Role) => r === "admin",
};
