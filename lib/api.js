export const API_URL =
  'https://br-wispy-morning-bh9mbrhl-api.compute.c-10.eu-central-1.aws.neon.tech';

/**
 * API publique lecture seule de Neon (routes /api/public/*, sans secret côté client).
 * Lève une Error('Non publié.') sur 404.
 */
export async function api(path) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { cache: 'no-store' });
  } catch {
    throw new Error('API injoignable.');
  }
  if (res.status === 404) throw new Error('Non publié.');
  if (res.status === 429) throw new Error('Trop de requêtes, réessayez dans une minute.');
  if (!res.ok) throw new Error(`Erreur ${res.status}.`);
  return res.json();
}
