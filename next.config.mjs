/** @type {import('next').NextConfig} */
const nextConfig = {
  // Export statique (out/) pour GitHub Pages.
  output: 'export',
  // Pas d'optimisation d'image côté serveur en export statique.
  images: { unoptimized: true },
  trailingSlash: true,
  // Dev uniquement (next dev) : autorise l'accès au serveur de dev via les IPs
  // privées du LAN (ex. http://192.168.1.130:3000 depuis un autre appareil),
  // sinon Next bloque les requêtes cross-origin vers /_next/*. localhost et
  // *.localhost sont déjà autorisés par défaut. Sans effet sur le build/export.
  allowedDevOrigins: ['127.0.0.1', '10.*.*.*', '172.*.*.*', '192.168.*.*'],
};

export default nextConfig;
