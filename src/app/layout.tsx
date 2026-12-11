import type { Metadata } from "next";
import { Geist_Mono, Instrument_Serif, Manrope } from "next/font/google";
import { Toaster } from "sonner";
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
    "Ecommerce SaaS Multi-tenant · Dark Cinematic Minimalism & Contemporary Editorial Design",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${manrope.variable} ${instrumentSerif.variable} ${geistMono.variable}`}
    >
      <body className="obsidian-ambient-canvas selection:bg-[#19C8C0]/20">
        {children}
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#20242B",
              border: "1px solid rgba(217, 222, 229, 0.1)",
              color: "#D9DEE5",
            },
          }}
        />
      </body>
    </html>
  );
}
