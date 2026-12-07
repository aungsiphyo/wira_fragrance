import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wira Fragrance",
  description: "Authentic fragrance decants, made simple.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="my" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
