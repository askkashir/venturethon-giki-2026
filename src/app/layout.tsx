import type { Metadata, Viewport } from "next";
import { Archivo, Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";

// Fonts are self-hosted at build time, so they work offline.
const urdu = Noto_Nastaliq_Urdu({ variable: "--font-urdu", subsets: ["arabic"], weight: ["400", "600", "700"] });
const sans = Archivo({ variable: "--font-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Bolta Khata — speak, and the ledger writes itself",
  description:
    "An offline voice ledger for small shopkeepers in Pakistan. Speak in Urdu; it records sales, costs and credit on the phone.",
};

export const viewport: Viewport = { themeColor: "#f4f3ef", width: "device-width", initialScale: 1 };

// English by default (Raja, 12 Dec); the app switches lang/dir when the user picks Urdu.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" dir="ltr" className={`${urdu.variable} ${sans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
