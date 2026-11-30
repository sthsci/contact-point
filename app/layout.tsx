import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Contact Point · Life Sciences",
  description:
    "Supervisory meeting records. One form, two signatures, no uploads. Independent demonstration for Life Sciences.",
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
