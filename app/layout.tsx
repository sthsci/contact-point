import type { Metadata } from "next";
import { applicationTitle } from "../lib/branding";
import "./globals.css";
export const metadata: Metadata = {
  title: applicationTitle,
  description:
    "Academic engagement monitoring through supervisory meeting records, student and supervisor signatures, and departmental reporting. Independent Life Sciences prototype.",
  robots: { index: false, follow: false },
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  );
}
