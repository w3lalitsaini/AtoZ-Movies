import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Toaster } from "react-hot-toast";
import { buildWebsiteJsonLd, getSiteUrl } from "@/lib/seo";

const siteUrl = getSiteUrl();
const gaId = process.env.NEXT_PUBLIC_GA_ID;
const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "AtoZ Movies – Movies, Web Series & Reviews",
    template: "%s | AtoZ Movies",
  },
  description:
    "AtoZ Movies is your destination for Bollywood, Hollywood, South Hindi Dubbed movies and web series. Reviews, ratings, official trailers and streaming availability.",
  keywords: [
    "movies",
    "bollywood",
    "hollywood",
    "web series",
    "reviews",
    "official trailers",
    "streaming",
  ],
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    type: "website",
    siteName: "AtoZ Movies",
    locale: "en_US",
    url: siteUrl,
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
    apple: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const websiteJsonLd = buildWebsiteJsonLd();

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Source+Sans+3:wght@300;400;600;700&display=swap"
          rel="stylesheet"
        />

        {gaId ? (
          <>
            <script
              async
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            />
            <script
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${gaId}');
                `,
              }}
            />
          </>
        ) : null}

        {adsenseClient ? (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}`}
            crossOrigin="anonymous"
          />
        ) : null}

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
      </head>
      <body className="bg-[#f4f4f5] dark:bg-[#0a0a0a] text-[#111] dark:text-white antialiased transition-colors duration-200">
        <Providers>
          <Header />
          <main className="min-h-screen">{children}</main>
          <Footer />
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: "#111",
                color: "#fff",
                border: "1px solid #222",
              },
              success: { iconTheme: { primary: "#e50914", secondary: "#fff" } },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
