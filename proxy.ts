import { NextResponse, type NextRequest } from "next/server";

// Showcase sub-domains. A host whose first label is the key itself (case1.example.com) or ends
// with "-<key>" (vendor-selection-case1.vercel.app) opens that page at "/".
const HOME_REWRITES: Record<string, string> = {
  case1: "/case-studies/case1",
  case2: "/case-studies/case2",
  distinction: "/why",
};

export function proxy(req: NextRequest) {
  const host = (req.headers.get("host") || "").toLowerCase().split(":")[0];
  const label = host.split(".")[0];
  const { pathname } = req.nextUrl;

  if (pathname === "/") {
    for (const [key, target] of Object.entries(HOME_REWRITES)) {
      if (label === key || label.endsWith(`-${key}`)) {
        const url = req.nextUrl.clone();
        url.pathname = target;
        return NextResponse.rewrite(url);
      }
    }
  }

  // Dedicated supplier host: everything is served from /vendor
  const vendorHost = (process.env.VENDOR_HOST || "").toLowerCase();
  const isVendorHost = (vendorHost && host === vendorHost) || label === "vendor" || label.endsWith("-suppliers");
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
