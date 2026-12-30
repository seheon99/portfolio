import type { Metadata } from "next";

import React from "react";

import "@/app/globals.css";

import { getContent } from "@/content/vault";

import { GoogleAnalytics } from "./google-analytics";

const { site } = getContent();

export const metadata: Metadata = {
  title: site.title,
  description: site.description,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html className="relative h-full antialiased" lang="ko">
      <body className="overflow-x-clip">
        <GoogleAnalytics />
        {children}
      </body>
    </html>
  );
}
