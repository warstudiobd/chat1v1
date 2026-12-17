import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lol : Voice Chat · Admin",
  description: "Staff admin panel for Lol : Voice Chat",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
