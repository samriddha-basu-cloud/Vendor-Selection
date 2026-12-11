import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VendorSelect – Petrochemical P2P Vendor Evaluation",
  description: "Vendor selection & procure-to-pay evaluation for chemical, petrochemical and refinery equipment.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0d8a76" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
