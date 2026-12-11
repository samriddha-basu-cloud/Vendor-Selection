import { NextResponse, type NextRequest } from "next/server";

// Serves the vendor portal on its own hostname (e.g. vendor.yourcompany.com or
// a second Vercel domain) by rewriting requests to the /vendor routes.
export function proxy(req: NextRequest) {
  const host = (req.headers.get("host") || "").toLowerCase();
  const vendorHost = (process.env.VENDOR_HOST || "").toLowerCase();
  const isVendorHost = (vendorHost && host === vendorHost) || host.startsWith("vendor.");
  const { pathname } = req.nextUrl;
  if (isVendorHost && !pathname.startsWith("/vendor") && !pathname.startsWith("/api") && !pathname.startsWith("/_next")) {
    const url = req.nextUrl.clone();
    url.pathname = pathname === "/" ? "/vendor" : `/vendor${pathname}`;
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
