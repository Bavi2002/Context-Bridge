import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import Providers from "./Providers";

const GA_MEASUREMENT_ID = "G-X5ZQHHGBC2";

export const metadata: Metadata = {
  title: {
    default: "ContextBridge — Portable AI Context",
    template: "%s | ContextBridge",
  },
  description:
    "Carry your AI conversation context from ChatGPT, Claude, Gemini, or Grok to any other AI — without starting over. Your AI context shouldn't be locked to one AI.",
  keywords: [
    "AI context",
    "ChatGPT",
    "Claude",
    "Gemini",
    "AI portability",
    "conversation transfer",
    "AI productivity",
  ],
  openGraph: {
    title: "ContextBridge — Portable AI Context",
    description:
      "Start anywhere. Continue anywhere. Carry your AI conversation context across ChatGPT, Claude, Gemini, and Grok.",
    type: "website",
  },
  verification: {
    google: "vWLZWk5KZgyquSq6WKfJcJhKgI2PmPWanX67sSeTZ8w",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA_MEASUREMENT_ID}');
          `}
        </Script>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
