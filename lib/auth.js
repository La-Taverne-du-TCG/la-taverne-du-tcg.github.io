import { API_URL } from './api.js';

/**
 * Polyfill : crypto.randomUUID n'existe que dans les contextes sécurisés
 * (https, localhost). En dev via l'IP LAN (http://192.168.1.130:3000), il est
 * absent et @neon/auth l'appelle au niveau module (CURRENT_TAB_CLIENT_ID) →
 * l'import dynamique du SDK échouerait. Ce polyfill tourne au chargement du
 * module, AVANT tout import('@neon/auth').
 */
export function ensureRandomUUID(target = globalThis.crypto) {
  if (target && typeof target.randomUUID !== 'function') {
    target.randomUUID = () =>
      'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
      });
  }
  return target;
}
ensureRandomUUID();

// URL publique de Neon Auth (même branche que l'app de bureau) — aucune valeur
// secrète ici : l'accès à l'API reste contrôlé par le jeton + la liste blanche.
export const NEON_AUTH_URL =
  'https://ep-muddy-unit-bhwrui53.neonauth.c-10.eu-central-1.aws.neon.tech/neondb/auth';

let clientPromise = null;

/**
 * Client Neon Auth (@neon/auth), chargé lazily : le site est exporté statiquement,
 * les modules des composants clients sont aussi importés au prerender (Node).
 */
export function getAuthClient() {
  if (!clientPromise) {
    clientPromise = import('@neon/auth').then(({ createAuthClient }) =>
      createAuthClient(NEON_AUTH_URL),
    );
  }
  return clientPromise;
}

/**
 * Retire le paramètre neon_auth_session_verifier de l'URL.
 * À appeler APRÈS le premier getSession() : c'est le SDK qui consomme le vérificateur
 * (lu depuis l'URL, envoyé au serveur avec le cookie de défi) et qui le retire de
 * l'URL en cas de succès. Ne pas l'appeler avant, sinon la session n'est jamais
 * établie. Ici c'est un filet de sécurité si l'échange a échoué.
 */
export function stripSessionVerifier() {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (!url.searchParams.has('neon_auth_session_verifier')) return;
  url.searchParams.delete('neon_auth_session_verifier');
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
}

/** Jeton JWT (15 min) de la session Neon Auth, ou null si déconnecté. */
export async function sessionToken() {
  const client = await getAuthClient();
  const { data } = await client.getSession();
  return data?.session?.token ?? null;
}

/**
 * Profil applicatif (rôle, liste blanche) via GET /api/me.
 * Renvoie null si déconnecté ; lève une erreur {status:403} si le profil Discord
 * n'est pas dans la liste blanche.
 */
export async function fetchMe() {
  const token = await sessionToken();
  if (!token) return null;
  const res = await fetch(`${API_URL}/api/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (res.status === 401) return null;
  if (res.status === 403) {
    const body = await res.json().catch(() => ({}));
    throw Object.assign(new Error(body.error || 'Accès réservé aux membres.'), {
      status: 403,
      discordId: body.discordId,
    });
  }
  if (!res.ok) throw new Error(`Erreur ${res.status}.`);
  return res.json();
}

/**
 * Consentement RGPD en self-service : PUT /api/me/rgpd ne modifie que l'adhérent
 * lié au compte Neon Auth de l'appelant. Renvoie { member_id, rgpd_consent }.
 */
export async function updateRgpd(consent) {
  const token = await sessionToken();
  if (!token) throw new Error('Session expirée : reconnectez-vous.');
  const res = await fetch(`${API_URL}/api/me/rgpd`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ consent }),
    cache: 'no-store',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Erreur ${res.status}.`);
  }
  return res.json();
}
