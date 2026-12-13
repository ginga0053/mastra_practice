// 認証プロバイダーを追加
import { Providers } from "./providers"
import { Navigation } from "./components/Navigation"
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Requirements to Backlog",
  description: "Confluenceの要件を分析し、承認済みGitHubリポジトリへバックログを作成するデモ",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
    <body
      className={`${geistSans.variable} ${geistMono.variable} antialiased`}
    >
    <Providers>
      <Navigation/>
      {children}
    </Providers>
    </body>
    </html>
  );
}
