import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pick My Bike | Motorcycle Service & Repair in Lahore",
  description:
    "Trusted motorcycle service, repair and detailing in Lahore. Honest diagnosis, genuine parts, and clear quotes.",
};

export const viewport: Viewport = {
  themeColor: "#20231f",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
