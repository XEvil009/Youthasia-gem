import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  JetBrains_Mono,
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { AuthProvider } from "@/components/auth-provider";
import { CookieConsentProvider } from "@/components/cookie-consent-provider";
import { LocaleProvider } from "@/components/locale-provider";
import { GoogleMapsRootProvider } from "@/components/maps/google-maps-provider";
import { WorkspaceStoreProvider } from "@/components/workspace-store-provider";
import { getSiteBaseUrl } from "@/lib/seo/structured-data";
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

const DEFAULT_TITLE =
  "Youthasia Consultancy Services | Building Workforce, Shaping Tomorrow";
const DEFAULT_DESCRIPTION =
  "Youthasia Consultancy Services (YCS) — Recruitment agency, executive search, staffing solutions, HR advisory, and workforce training across West Bengal and India.";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteBaseUrl()),
  title: {
    default: DEFAULT_TITLE,
    template: "%s | Youthasia Consultancy Services",
  },
  description: DEFAULT_DESCRIPTION,
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Youthasia Consultancy Services",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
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
            <CookieConsentProvider>
              <GoogleMapsRootProvider>
                <WorkspaceStoreProvider>{children}</WorkspaceStoreProvider>
              </GoogleMapsRootProvider>
            </CookieConsentProvider>
          </AuthProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
