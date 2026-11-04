import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Self-hosted, SIL Open Font License (see ./fonts/OFL-*.txt).
const spectral = localFont({
  variable: "--font-spectral",
  display: "swap",
  src: [
    { path: "./fonts/spectral-latin-200-normal.woff2", weight: "200", style: "normal" },
    { path: "./fonts/spectral-latin-300-normal.woff2", weight: "300", style: "normal" },
    { path: "./fonts/spectral-latin-400-normal.woff2", weight: "400", style: "normal" },
  ],
});

const hanken = localFont({
  variable: "--font-hanken",
  display: "swap",
  src: [{ path: "./fonts/hanken-grotesk-latin-wght-normal.woff2", weight: "100 900", style: "normal" }],
});

const description =
  "UltraAI is building autonomous AI physicians, trained on synthetic patients generated from the first principles of biology and physics.";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.theultra.ai"),
  title: "UltraAI",
  description,
  openGraph: {
    title: "UltraAI",
    description,
    url: "https://www.theultra.ai",
    siteName: "UltraAI",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#F3F5F6",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${spectral.variable} ${hanken.variable}`}>
      <body>{children}</body>
    </html>
  );
}
