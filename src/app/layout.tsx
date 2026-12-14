import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import localFont from "next/font/local";
import { site } from "@/lib/site";
import { NotebookOriginProvider } from "@/components/NotebookOrigin";

const display = localFont({
  src: [
    {
      path: "../../public/fonts/InstrumentSerif-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/InstrumentSerif-Italic.woff2",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-display",
  display: "swap",
});
const sans = localFont({
  src: "../../public/fonts/DMSans-Variable.woff2",
  variable: "--font-body",
  display: "swap",
  weight: "100 1000",
});

export const viewport: Viewport = {
  themeColor: "#12101e",
  colorScheme: "dark",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://jadhav.dev"),
  title: {
    default: "Karan Jadhav · Senior Software Engineer in Navi Mumbai",
    template: "%s | Karan Jadhav",
  },
  description: site.description,
  applicationName: "Karan Jadhav",
  authors: [{ name: "Karan Jadhav", url: "/" }],
  creator: "Karan Jadhav",
  publisher: "Karan Jadhav",
  category: "technology",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "Karan Jadhav",
    title: "Karan Jadhav · Senior Software Engineer in Navi Mumbai",
    description: site.description,
    images: [
      {
        url: "/api/og?type=profile",
        width: 1200,
        height: 630,
        alt: "Karan Jadhav, software engineer in Navi Mumbai",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    creator: "@IamKaranJadhav",
    title: "Karan Jadhav · Senior Software Engineer in Navi Mumbai",
    description: site.description,
    images: [
      {
        url: "/api/og?type=profile",
        alt: "Karan Jadhav, software engineer in Navi Mumbai",
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${sans.variable}`}>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <NotebookOriginProvider>{children}</NotebookOriginProvider>
        <Analytics />
      </body>
    </html>
  );
}
