import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: " HAMZA'S AI — Personal Intelligent Knowledge Assistant",
  description: "A production-style RAG knowledge assistant powered by Groq and Astra DB.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body>{children}</body>
    </html>
  );
}
