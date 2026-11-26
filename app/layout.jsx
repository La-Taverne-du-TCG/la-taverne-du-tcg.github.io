import './globals.css';
import SiteHeader, { SiteFooter } from '../components/SiteChrome';

const SITE_URL = 'https://la-taverne-du-tcg.github.io';
const DESCRIPTION =
  'Résultats publiés des tournois et ligues de La Taverne du TCG : classements, matchs, calendrier.';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Résultats — La Taverne du TCG', template: '%s — La Taverne du TCG' },
  description: DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: 'La Taverne du TCG',
    title: 'Résultats — La Taverne du TCG',
    description: DESCRIPTION,
    locale: 'fr_FR',
    images: [{ url: '/og-image.png', width: 1024, height: 1024, alt: 'Logo La Taverne du TCG' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Résultats — La Taverne du TCG',
    description: DESCRIPTION,
    images: ['/og-image.png'],
  },
};

export const viewport = {
  themeColor: '#0f172a',
};

// En dev (next dev), React-Refresh a besoin de 'unsafe-eval' et le HMR passe par
// WebSocket sur localhost : CSP assouplie. En prod (export statique Pages), CSP stricte.
const isDev = process.env.NODE_ENV === 'development';
// connect-src couvre l'API Neon et Neon Auth (…neonauth….aws.neon.tech) ;
// frame-src : le SDK @neon/auth ouvre une iframe/popup vers le domaine auth pour
// le vérificateur de session OAuth (neon_auth_session_verifier).
const CSP = isDev
  ? "default-src 'self' http://localhost:* ws://localhost:*; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; connect-src 'self' http://localhost:* ws://localhost:* https://*.aws.neon.tech https://*.neon.tech; frame-src http://localhost:* https://*.aws.neon.tech; img-src 'self' data:; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'"
  : "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self' https://*.aws.neon.tech https://*.neon.tech; frame-src https://*.aws.neon.tech; img-src 'self' data:; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'";

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <head>
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        {/*
          CSP prod : le site ne fait que lire l'API publique Neon (lecture seule).
          script-src 'unsafe-inline' : en export statique, le runtime Next injecte des
          <script> inline ; sans nonce possible côté serveur sur Pages, c'est le compromis
          recommandé par Next (React échappe tout le contenu ; les données viennent de
          notre API publique). frame-ancestors est retiré (ignoré dans une <meta>).
        */}
        <meta httpEquiv="Content-Security-Policy" content={CSP} />
      </head>
      <body className="flex min-h-screen flex-col">
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
