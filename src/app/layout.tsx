import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Shell } from "../variant";
import { SITE_NAME, SITE_URL } from "../../lib/site";
import { SiteJsonLd } from "./structured-data";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import "yet-another-react-lightbox/styles.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: "Elwison Denampo | Full-Stack Developer",
    template: "%s | Elwison Denampo",
  },
  description:
    "Full-stack developer building production systems. Recent work includes an auto-updating podcast site for Dr. Rena Malik, MD on AWS (Astro + CDK + Lambda + DynamoDB) and LaChowOS, a property-management platform with 45+ NestJS modules.",
  keywords: [
    "Full-Stack Developer",
    "Backend Developer",
    "NestJS",
    "FastAPI",
    "Next.js",
    "Astro",
    "TypeScript",
    "AWS",
    "AWS CDK",
    "AWS Lambda",
    "DynamoDB",
    "PostgreSQL",
    "Cebu",
    "Philippines",
  ],
  authors: [{ name: "Elwison Denampo" }],
  creator: "Elwison Denampo",
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: SITE_NAME,
    url: "/",
    title: "Elwison Denampo | Full-Stack Developer",
    description: "Full-stack developer building production systems — NestJS, FastAPI, Next.js, Astro, AWS CDK, Postgres.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Elwison Denampo | Full-Stack Developer",
    description: "Full-stack developer building production systems — NestJS, FastAPI, Next.js, Astro, AWS CDK, Postgres.",
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
};

export default function RootLayout({
  children,
  modal,
}: Readonly<{
  children: React.ReactNode;
  /** Parallel route slot: projects opened in place (see src/app/@modal). */
  modal: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans bg-background text-foreground antialiased overflow-x-hidden`}
      >
        <SiteJsonLd />
        <Shell modal={modal}>{children}</Shell>
      </body>
    </html>
  );
}
