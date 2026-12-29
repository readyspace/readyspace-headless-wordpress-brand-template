import type { Metadata } from 'next';
import { siteConfig } from '@/lib/config';
import { navigation } from '@/lib/content';
import { asset, brand, drafts, local } from '@/lib/brand';
import { route, contrast } from '@/lib/profile.cjs';
import OptionalIntegrations from '@/components/OptionalIntegrations';
import Navigation from '@/components/Navigation';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/space-grotesk';
import './globals.css';
export const dynamic = 'force-dynamic';
export function generateMetadata(): Metadata {
  const p = brand();
  return {
    metadataBase: new URL(siteConfig().siteUrl),
    icons: { icon: asset(p.assets.icon), apple: asset(p.assets.touch) },
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
      other: process.env.BING_SITE_VERIFICATION
        ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION }
        : {},
    },
  };
}
export default async function Layout({ children }: { children: React.ReactNode }) {
  const p = brand(),
    s = p.style,
    config = siteConfig();
  const menu = local
    ? drafts()
        .filter((v) => v.nav)
        .map((v) => ({ id: v.slug, label: v.nav!, url: route(v), parentId: null }))
    : await navigation();
  const dark = contrast(s.paper, '#FFFFFF') > contrast(s.paper, '#000000');
  const symbol = dark ? p.assets.inverse : p.assets.logo;
  const reverse = dark ? p.assets.logo : p.assets.inverse;
  const vars = {
    '--paper': s.paper,
    '--ink': s.ink,
    '--accent': s.accent,
    '--on': s.onAccent,
    '--surface': s.surface,
    '--radius': s.round + 'px',
    '--title':
      s.heading === 'serif'
        ? '"Fraunces Variable",Georgia,serif'
        : s.heading === 'grotesk'
          ? '"Space Grotesk Variable",Arial,sans-serif'
          : 'system-ui,sans-serif',
  } as React.CSSProperties;
  const links = <Navigation items={menu} />;
  return (
    <html lang={p.locales[0]}>
      <body style={vars} className={s.composition} data-action={p.cta.action}>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <header>
          <div className="wrap mast">
            <a className="brand" href="/">
              {symbol && <img src={asset(symbol)} width="42" height="42" alt="" />}
              {p.name}
            </a>
            <div className="wide">{links}</div>
            {menu.length > 0 && (
              <details className="compact">
                <summary>Menu</summary>
                {links}
              </details>
            )}
            <a className="button primary" href={p.cta.href}>
              {p.cta.label}
            </a>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer>
          <div className="wrap">
            {reverse && <img src={asset(reverse)} width="36" height="36" alt="" />}
            <strong>{p.name}</strong>
            {p.publicContact.email && (
              <a href={'mailto:' + p.publicContact.email}>{p.publicContact.email}</a>
            )}
            {p.publicContact.phone && (
              <a href={'tel:' + p.publicContact.phone.replaceAll(' ', '')}>{p.publicContact.phone}</a>
            )}
            {p.privacy && <a href={p.privacy}>Privacy</a>}
            {local && <a href="/brand-review/">Design review</a>}
          </div>
        </footer>
        {!local && (
          <OptionalIntegrations
            ga4Id={config.environment === 'production' ? process.env.NEXT_PUBLIC_GA4_ID : undefined}
            gtmId={config.environment === 'production' ? process.env.NEXT_PUBLIC_GTM_ID : undefined}
            mapsEmbedUrl={process.env.NEXT_PUBLIC_MAPS_EMBED_URL}
            googleReviewUrl={process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL}
          />
        )}
      </body>
    </html>
  );
}
