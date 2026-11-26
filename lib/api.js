// En dev, NEXT_PUBLIC_API_URL permet de pointer vers un mock local (tests manuels).
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ??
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

/** Nom servi par l'API publique pour un joueur sans consentement RGPD. */
export const ANONYMOUS_NAME = 'Anonyme';

/** Nombre de joueurs/lignes anonymisés (RGPD) dans une liste. */
export function countAnonymized(rows) {
  return (rows ?? []).filter((r) => r?.name === ANONYMOUS_NAME).length;
}
