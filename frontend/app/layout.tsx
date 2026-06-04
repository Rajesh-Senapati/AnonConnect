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
  title: "AnonConnect | Chat Anonymously with Strangers (Text, Video, Voice)",
  description: "Instantly match with random strangers for text, voice, and video chats based on similar interests. Fully anonymous, secure, and AI-moderated. No signup required.",
  keywords: ["omegle alternative", "anonymous chat", "stranger chat", "video chat with strangers", "anonconnect", "random chat"],
  authors: [{ name: "AnonConnect Team" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className={`${geistSans.variable} ${geistMono.variable} min-h-full flex flex-col font-sans`}>
        {children}
      </body>
    </html>
  );
}
