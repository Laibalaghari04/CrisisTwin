import type { Metadata } from "next";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "CrisisTwin | Karachi Geospatial Simulation",
  description: "The geospatial visual foundation for CrisisTwin's Karachi urban flood simulation environment.",
  openGraph: {
    title: "CrisisTwin",
    description: "Karachi Urban Flood Scenario — geospatial simulation foundation.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "CrisisTwin Karachi geospatial simulation" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "CrisisTwin",
    description: "Karachi Urban Flood Scenario — geospatial simulation foundation.",
    images: ["/og.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="h-full overflow-hidden">{children}</body>
    </html>
  );
}
