import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// La police du site, servie depuis le dépôt : next/font/google échouait au
// build Vercel (erreur Turbopack intermittente au téléchargement).
const inter = localFont({ src: "./fonts/inter.woff2", weight: "300 700", variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "EP Coaching",
  description: "EP Coaching",
  icons: { apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#F9DDE3", viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
