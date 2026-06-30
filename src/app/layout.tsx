import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Listing Auditor",
  description:
    "Upload your short-term-rental listing photos and copy, and get an AI audit with specific photo and copy fixes that increase bookings. Powered by Claude vision.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
