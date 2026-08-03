import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "@/styles/globals.css";
import { AppProviders } from "@/components/providers";
import { siteConfig } from "@/config/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${siteConfig.name} — Employee Shift Management System`,
  description: "Workforce OS for Doctors & Healthcare Professionals",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Shiftly",
  },
  icons: {
    icon: [
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-background text-foreground`}
      >
        {/* Inline script for pre-hydration cold-start cover & iOS standalone detection */}
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var doc=document.documentElement;var isIOSStandalone=Boolean(window.navigator.standalone||(/iPhone|iPad|iPod/.test(navigator.userAgent)&&window.matchMedia('(display-mode: standalone)').matches));if(isIOSStandalone){doc.setAttribute('data-ios-standalone','true');}var k='shiftly_last_active_time',t=180000,s=localStorage.getItem(k);if(!s||(Date.now()-+s)>t){doc.setAttribute('data-startup','cold');}}catch(e){}})()`,
          }}
        />
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
