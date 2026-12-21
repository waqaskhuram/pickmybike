import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pick My Bike CRM",
};

export default function CrmLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
