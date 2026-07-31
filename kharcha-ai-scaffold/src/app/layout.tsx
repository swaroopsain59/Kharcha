import type { Metadata, Viewport } from "next";
import { Manrope, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// Display face — headline numbers, hero text (used sparingly per design brief)
const display = Manrope({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-display",
});

// Body/UI face — everything else
const sans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

// Tabular numerals for money — digits must never jitter in width
const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Kharcha AI — Your AI Financial Coach",
  description:
    "Kharcha AI learns your spending habits, predicts expenses, and coaches you toward your financial goals — powered by Nova Intelligence.",
};

export const viewport: Viewport = {
  themeColor: "#0A0B10",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${display.variable} ${sans.variable} ${mono.variable}`}>
      <body className="bg-base-950 font-sans text-ink-primary antialiased">
        {children}
      </body>
    </html>
  );
}
