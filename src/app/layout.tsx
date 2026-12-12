import type { Metadata } from "next";
import { Geist_Mono, Instrument_Serif, Manrope } from "next/font/google";
import {
  ObsidianToaster,
  THEME_INIT_SCRIPT,
  ThemeProvider,
} from "@/shared/theme/theme-provider";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-editorial",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "OBSIDIAN — Commerce Architecture & Art Direction",
  description:
    "Ecommerce SaaS Multi-tenant · Dark Cinematic Minimalism, Architectural Alabaster & Warm Eye-Care",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${manrope.variable} ${instrumentSerif.variable} ${geistMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="obsidian-ambient-canvas">
        <ThemeProvider>
          {children}
          <ObsidianToaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
