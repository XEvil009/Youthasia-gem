import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  JetBrains_Mono,
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { AuthProvider } from "@/components/auth-provider";
import { LocaleProvider } from "@/components/locale-provider";
import { GoogleMapsRootProvider } from "@/components/maps/google-maps-provider";
import { WorkspaceStoreProvider } from "@/components/workspace-store-provider";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

const notoBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bengali",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Youthasia Consultancy Services | Building Workforce, Shaping Tomorrow",
    template: "%s | Youthasia Consultancy Services",
  },
  description:
    "Youthasia Consultancy Services (YCS) — Recruitment agency, executive search, staffing solutions, HR advisory, and workforce training across West Bengal and India.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable} ${jetbrainsMono.variable} ${notoBengali.variable} ${notoDevanagari.variable}`}
    >
      <body className="min-h-screen bg-[var(--ycs-color-ivory)] text-[var(--ycs-color-text)] antialiased">
        <LocaleProvider>
          <AuthProvider>
            <GoogleMapsRootProvider>
              <WorkspaceStoreProvider>{children}</WorkspaceStoreProvider>
            </GoogleMapsRootProvider>
          </AuthProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
