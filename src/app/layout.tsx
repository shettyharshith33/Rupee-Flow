import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { PrivacyProvider } from "@/components/PrivacyProvider";
import { FinanceStoreProvider } from "@/components/FinanceStoreProvider";
import { PwaProvider } from "@/components/PwaManager";
import { Navbar } from "@/components/Navbar";
import { MobileBottomNav } from "@/components/MobileBottomNav";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RupeeFlow 2027 · Personal Expense & Wealth Tracker",
  description:
    "Track every single rupee in 2027 — daily expenses, custom categories, monthly opening balances, recurring bills, and deep analytics.",
  applicationName: "RupeeFlow 2027",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "RupeeFlow",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
        <ThemeProvider>
          <PrivacyProvider>
            <FinanceStoreProvider>
              <PwaProvider>
                <Navbar />
                <main className="flex-1 pb-24 md:pb-8">{children}</main>
                <MobileBottomNav />
              </PwaProvider>
            </FinanceStoreProvider>
          </PrivacyProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
