import type { Metadata, Viewport } from "next";
import { Anton, Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";
import { StoreProvider } from "@/components/providers/StoreProvider";
import ThemeSync from "@/components/providers/ThemeSync";
import PwaProvider from "@/components/providers/PwaProvider";
import SmoothScroll from "@/components/providers/SmoothScroll";
import { THEME_BOOTSTRAP_SCRIPT } from "@/lib/theme";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

const anton = Anton({
  variable: "--font-anton",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});


export const metadata: Metadata = {
  title: {
    default: "YokaMart — Good design. Good prices. All in one place.",
    template: "%s · YokaMart",
  },
  description:
    "YokaMart is a modern marketplace for considered tech, audio, fashion and home essentials. Shop easily, or sell through our platform or your own Yoka Store.",
  keywords: ["YokaMart", "ecommerce", "tech", "audio", "fashion", "home essentials"],
  applicationName: "YokaMart",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "YokaMart",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/logo/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: ["/icons/icon-192.png"],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0e7a5f",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${jakarta.variable} ${instrument.variable} ${anton.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
        {/* Capture the install prompt as early as possible so the Get app buttons never miss it. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              '(function(){try{window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__yokomartInstallPrompt=e;window.dispatchEvent(new Event("yokomart:install-available"));});}catch(e){}})();',
          }}
        />
      </head>
      <body className="min-h-full">
        <ThemeSync />
        <SmoothScroll />
        <StoreProvider>
          <PwaProvider>{children}</PwaProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
