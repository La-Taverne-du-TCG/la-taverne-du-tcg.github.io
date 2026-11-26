import './globals.css';

export const metadata = {
  title: 'Résultats — La Taverne du TCG',
  description: 'Résultats publiés des tournois et ligues de La Taverne du TCG.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <head>
        {/*
          CSP : le site ne fait que lire l'API publique Neon (lecture seule).
          - script-src 'unsafe-inline' : en export statique, le runtime Next injecte
            des <script> inline (self.__next_f.push) ; sans nonce possible côté serveur
            sur Pages, c'est le compromis recommandé par Next (React échappe tout le
            contenu ; les données viennent de notre API publique).
          - frame-ancestors retiré : ignoré dans une <meta> CSP (headers uniquement,
            indisponibles sur GitHub Pages).
        */}
        <meta
          httpEquiv="Content-Security-Policy"
          content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self' https://*.aws.neon.tech https://*.neon.tech; img-src 'self' data:; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
