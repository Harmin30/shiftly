import Script from "next/script";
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
    statusBarStyle: "black",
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
    <html lang="en" suppressHydrationWarning style={{ backgroundColor: "#0f172a" }}>

      <head>
        {/* iOS PWA startup splash images — prevent black frame on cold launch */}
        <link rel="apple-touch-startup-image" media="(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="/icons/splash-iphone16promax.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="/icons/splash-iphone16pro.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="/icons/splash-iphone14plus.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="/icons/splash-iphone14.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="/icons/splash-iphonese.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="/icons/splash-iphone13mini.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="/icons/splash-ipadpro129.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 834px) and (device-height: 1194px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="/icons/splash-ipadpro11.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 820px) and (device-height: 1180px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="/icons/splash-ipadair.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 744px) and (device-height: 1133px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="/icons/splash-ipadmini.png" />
        <link rel="apple-touch-startup-image" media="(device-width: 810px) and (device-height: 1080px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="/icons/splash-ipad102.png" />
        <link rel="preload" href="/icons/apple-touch-icon.png" as="image" />
        <style>{`
          html, body {
            background-color: #0f172a !important;
            margin: 0;
            padding: 0;
            height: 100%;
            width: 100%;
          }
          #shiftly-initial-loader {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            z-index: 99999;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            background-color: #020617;
            color: #ffffff;
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            padding: 1.5rem;
            padding-top: calc(1.5rem + env(safe-area-inset-top, 0px));
            padding-bottom: calc(1.5rem + env(safe-area-inset-bottom, 0px));
            transition: opacity 0.3s ease-out, transform 0.3s ease-out;
            user-select: none;
            -webkit-user-select: none;
          }
          #shiftly-initial-loader.loader-hidden {
            opacity: 0;
            transform: scale(1.05);
            pointer-events: none;
          }
          .shiftly-warm-start #shiftly-initial-loader {
            display: none !important;
          }
          .shiftly-glow {
            position: absolute;
            width: 18rem;
            height: 18rem;
            border-radius: 9999px;
            background: rgba(6, 182, 212, 0.15);
            filter: blur(48px);
            pointer-events: none;
            animation: shiftly-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
          }
          .shiftly-logo-box {
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 5rem;
            width: 5rem;
            border-radius: 1.5rem;
            background: linear-gradient(to top right, #06b6d4, #2563eb, #4f46e5);
            padding: 2px;
            box-shadow: 0 20px 25px -5px rgba(6, 182, 212, 0.2);
          }
          .shiftly-logo-inner {
            height: 100%;
            width: 100%;
            border-radius: 22px;
            background-color: #020617;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .shiftly-logo-svg {
            width: 2.5rem;
            height: 2.5rem;
            color: #22d3ee;
            animation: shiftly-spin 12s linear infinite;
          }
          .shiftly-wordmark {
            margin-top: 1.5rem;
            text-align: center;
          }
          .shiftly-title {
            font-size: 1.875rem;
            font-weight: 900;
            letter-spacing: -0.025em;
            background: linear-gradient(to right, #ffffff, #f1f5f9, #94a3b8);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            margin: 0;
          }
          .shiftly-subtitle {
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            color: rgba(34, 211, 238, 0.9);
            margin: 0.25rem 0 0 0;
          }
          .shiftly-status-container {
            margin-top: 1.5rem;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 0.5rem;
          }
          .shiftly-pill {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            padding: 0.375rem 1rem;
            border-radius: 9999px;
            background-color: rgba(15, 23, 42, 0.9);
            border: 1px solid #1e293b;
            font-size: 0.75rem;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            color: #cbd5e1;
          }
          .shiftly-progress-bg {
            width: 10rem;
            height: 4px;
            background-color: rgba(30, 41, 59, 0.8);
            border-radius: 9999px;
            overflow: hidden;
            margin-top: 0.5rem;
          }
          .shiftly-progress-bar {
            height: 100%;
            width: 8%;
            background: linear-gradient(to right, #06b6d4, #3b82f6, #6366f1);
            border-radius: 9999px;
            transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1);
          }
          @keyframes shiftly-spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          @keyframes shiftly-pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
        `}</style>
        <Script
          id="shiftly-warm-start"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
(function() {
  try {
    var INACTIVITY_THRESHOLD_MS = 3 * 60 * 1000;
    var LAST_ACTIVE_KEY = "shiftly_last_active_time";
    var isWarm = false;

    if (window.performance && window.performance.getEntriesByType) {
      var navEntries = window.performance.getEntriesByType("navigation");
      if (navEntries && navEntries.length > 0) {
        var navType = navEntries[0].type;
        if (navType === "reload" || navType === "back_forward") {
          isWarm = true;
        }
      }
    }

    if (!isWarm) {
      var lastActiveStr = localStorage.getItem(LAST_ACTIVE_KEY);
      if (lastActiveStr) {
        var lastActive = parseInt(lastActiveStr, 10);
        if (!isNaN(lastActive) && (Date.now() - lastActive < INACTIVITY_THRESHOLD_MS)) {
          isWarm = true;
        }
      }
    }

    if (isWarm) {
      document.documentElement.classList.add("shiftly-warm-start");
    }
  } catch(e) {}
})();
`,
          }}
        />
      </head>
      <body
        style={{ backgroundColor: "#0f172a" }}
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-background text-foreground`}
      >
        <div id="shiftly-initial-loader" aria-label="Loading Shiftly">
          <div className="shiftly-glow"></div>
          <div style={{ position: "relative", zIndex: 10, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
            <div className="shiftly-logo-box">
              <div className="shiftly-logo-inner">
                <svg className="shiftly-logo-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
            </div>
            <div className="shiftly-wordmark">
              <h1 className="shiftly-title">Shiftly</h1>
              <p className="shiftly-subtitle">Workforce OS</p>
            </div>
            <div className="shiftly-status-container">
              <div className="shiftly-pill">
                <svg style={{ width: "0.875rem", height: "0.875rem", color: "#22d3ee" }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 3v3m0 12v3M3 12h3m12 0h3m-3.5-6.5l-2.1 2.1m-8.8 8.8l-2.1 2.1m0 -13l2.1 2.1m8.8 8.8l2.1 2.1" />
                </svg>
                <span id="shiftly-status-text">Launching...</span>
              </div>
              <div className="shiftly-progress-bg">
                <div id="shiftly-progress-bar" className="shiftly-progress-bar"></div>
              </div>
            </div>
            <div id="shiftly-retry-container" style={{ display: "none", marginTop: "1.25rem" }}>
              <button
                id="shiftly-retry-btn"
                style={{
                  padding: "0.5rem 1.25rem",
                  borderRadius: "9999px",
                  backgroundColor: "#1e293b",
                  border: "1px solid #334155",
                  color: "#38bdf8",
                  fontSize: "0.875rem",
                  fontWeight: "600",
                  cursor: "pointer"
                }}
              >
                Retry Connection
              </button>
            </div>
          </div>
        </div>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}

