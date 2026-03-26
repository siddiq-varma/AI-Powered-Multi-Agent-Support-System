import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Support System",
  description: "AI-Powered Customer Support System",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <nav className="bg-white border-b border-gray-200 px-8 py-3 flex items-center gap-6">
          <span className="text-sm font-semibold text-gray-800 mr-2">SupportAI</span>
          <Link href="/admin"   className="text-sm text-gray-600 hover:text-gray-900">Admin Dashboard</Link>
          <Link href="/chat"    className="text-sm text-gray-600 hover:text-gray-900">Live Chat</Link>
          <Link href="/tickets" className="text-sm text-gray-600 hover:text-gray-900">Tickets</Link>
          <Link href="/email"   className="text-sm text-gray-600 hover:text-gray-900">Email Support</Link>
        </nav>
        <div className="flex-1 flex flex-col">{children}</div>
      </body>
    </html>
  );
}
