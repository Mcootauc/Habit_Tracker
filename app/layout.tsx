import "highlight.js/styles/github-dark.css";
import type { Metadata } from "next";
import { NotesTopBar } from "@/components/notes/NotesTopBar";
import { THEME_CSS_VARS } from "@/lib/constants";
import "./globals.css";

export const metadata: Metadata = {
  title: "Momentum",
  description: "A personal habit tracker — keep your momentum going.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
      style={THEME_CSS_VARS as React.CSSProperties}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col">
        <NotesTopBar />
        {children}
      </body>
    </html>
  );
}
