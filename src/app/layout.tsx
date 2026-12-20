import type { Metadata, Viewport } from "next";
import { Inter, Poppins } from "next/font/google";
import { getSiteUrl, isDemoMode } from "@/lib/env";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "Thakur Enterprises — Product Catalogue",
    template: "%s | Thakur Enterprises",
  },
  description: "Browse the Thakur Enterprises product catalogue with current prices.",
  // Preview mode (sample data) is kept out of search engines.
  robots: isDemoMode() ? { index: false, follow: false } : undefined,
};

export const viewport: Viewport = {
  themeColor: "#0F1E3D",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN" className={`${inter.variable} ${poppins.variable}`}>
      <body className="bg-background text-foreground min-h-dvh antialiased">{children}</body>
    </html>
  );
}
