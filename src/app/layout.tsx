import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShaadiHub | Hyderabad's wedding marketplace",
  description: "Find wedding vendors in Hyderabad, compare packages and start a conversation for your celebration.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
