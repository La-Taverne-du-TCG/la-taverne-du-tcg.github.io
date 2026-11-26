/** @type {import('next').NextConfig} */
const nextConfig = {
  // Export statique (out/) pour GitHub Pages.
  output: 'export',
  // Pas d'optimisation d'image côté serveur en export statique.
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
