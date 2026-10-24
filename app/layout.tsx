import type { Metadata } from "next";
import { PortalProvider } from "@/components/portal-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "National Association of Garages · Zone 5 Ghana",
  description: "Zone 5 events, association leadership and frontend management workspace for Ghana's garage community.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <PortalProvider>{children}</PortalProvider>
      </body>
    </html>
  );
}
