import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NEON GRID // Cyberpunk Tower Defense",
  description:
    "Cyberpunk tower defense with resource management, doctrines, generals powers, 8 towers and 7 enemy types.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
