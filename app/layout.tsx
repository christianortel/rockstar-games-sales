import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SiteNav } from "@/components/layout/site-nav";
import { SaveNotice } from "@/components/ui/save-game";
import { ExploreNext } from "@/components/layout/explore-next";
import { siteConfig } from "@/config/site";
import "./globals.css";
import "./universe.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: siteConfig.name, template: `%s | ${siteConfig.name}` },
  description: siteConfig.description,
  icons: { icon: "/images/logos/rockstar-rstar-official.svg" },
  openGraph: { title: siteConfig.name, description: siteConfig.description, type: "website" },
  twitter: { card: "summary_large_image", title: siteConfig.name, description: siteConfig.description }
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <SiteNav />
        <main id="main" className="site-width" tabIndex={-1}>{children}</main>
        <SaveNotice />
        <ExploreNext />
        <footer className="site-width site-footer">
          <div><strong>Rockstar Sales Universe</strong><p>An independent fan project. Game art and trademarks belong to their respective owners.</p></div>
          <nav aria-label="More resources">
            <Link href="/methodology">Sources &amp; methodology</Link>
            <Link href="/data-lab">SQL lab</Link>
            <Link href="/admin/source-review">Data audit</Link>
          </nav>
        </footer>
      </body>
    </html>
  );
}
