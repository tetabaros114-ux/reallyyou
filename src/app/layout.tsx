import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ReallyYou? — telefonul tău a văzut tot",
  description: "Urcă un chat și află ce a văzut telefonul tău: cine trage, cine fuge, cine are dreptate. Cu citate ca dovadă.",
};

export const viewport: Viewport = { themeColor: "#0d0c12", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro" className="h-full">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
