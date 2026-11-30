import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Contact Point · Life Sciences",
  description:
    "Online supervisory meeting records with student and supervisor signatures. Independent demonstration for Life Sciences.",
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
