import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// Statis dan generik: build tidak boleh query DB. Toko menimpanya lewat generateMetadata.
export const metadata: Metadata = {
  title: { default: "Toko Pastry", template: "%s | Toko Pastry" },
  description: "Toko Pastry: roti dan kue segar buatan sendiri.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={figtree.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
