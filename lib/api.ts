import { NextResponse } from "next/server";
import { getOrgSession, getVendorSession, type OrgSession, type Role, type VendorSession } from "./auth";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function ok(data: unknown = { ok: true }, status = 200) {
  return NextResponse.json(data, { status });
}

type Ctx = { params: Promise<Record<string, string>> };

export function route<C extends Ctx = Ctx>(fn: (req: Request, ctx: C) => Promise<Response>) {
  return async (req: Request, ctx: C) => {
    try {
      return await fn(req, ctx);
    } catch (e: any) {
      if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
      console.error(e);
      const msg = e?.code === "23505" ? "A record with the same unique value already exists." : e?.message || "Server error";
      return NextResponse.json({ error: msg }, { status: 500 });
    }
  };
}

export async function orgApi(roles?: Role[]): Promise<OrgSession> {
  const s = await getOrgSession();
  if (!s) throw new ApiError(401, "Please sign in");
  if (roles && !roles.includes(s.role)) throw new ApiError(403, "You do not have permission for this action");
  return s;
}

export async function vendorApi(): Promise<VendorSession> {
  const s = await getVendorSession();
  if (!s) throw new ApiError(401, "Please sign in to the vendor portal");
  return s;
}

export const EDITORS: Role[] = ["admin", "buyer"];
export const EVALUATORS: Role[] = ["admin", "buyer", "evaluator"];

export async function body<T = any>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new ApiError(400, "Invalid JSON body");
  }
}

export function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
