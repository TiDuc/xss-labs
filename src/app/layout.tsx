import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, JetBrains_Mono } from "next/font/google";
import Assistant from "@/components/Assistant";
import Header from "@/components/Header";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700"], variable: "--font-inter", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: "XSS Lab",
  description: "40 cross-site scripting challenges in a sandboxed browser. Land the payload, grab the flag, score.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={`${inter.variable} ${jetbrains.variable}`}>
      <body className="min-h-screen bg-paper font-sans text-[15px] leading-relaxed text-ink antialiased">
        <Header />
        {children}
        <Assistant />
      </body>
    </html>
  );
}
