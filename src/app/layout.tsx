import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { CartProvider } from "@/features/cart/CartProvider";
import { StickyCartBanner } from "@/features/cart/StickyCartBanner";

export const metadata: Metadata = {
  title: "Wira Fragrance",
  description: "Authentic fragrance decants, made simple.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="my" suppressHydrationWarning>
      <body><Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" /><CartProvider>{children}<StickyCartBanner /></CartProvider></body>
    </html>
  );
}
