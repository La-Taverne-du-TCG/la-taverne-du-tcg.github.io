# SITE — site public des résultats (Next.js + Neon + GitHub Pages)

Site **Next.js** (App Router, export statique `output: 'export'` → `out/`) qui interroge
l'API publique lecture seule de Neon : `GET {API_URL}/api/public/*` (résultats des
tournois et classements des ligues marqués « publiés » par un responsable).

Aucun secret côté client : l'API publique est servie sans authentification Discord,
uniquement pour les éléments publiés, et filtrée (aucune donnée personnelle).

## Contenu

- `app/` — pages (layout + accueil/tournoi/ligue en routage hash côté client)
- `lib/api.js` — client de l'API publique Neon (`API_URL` en dur, publique)
- `next.config.mjs` — `output: 'export'` pour Pages
- `.github/workflows/pages.yml` — **workflow Pages officiel Next.js** (starter-workflows),
  actions épinglées par SHA ; poussé tel quel à la racine de `la-taverne-du-tcg.github.io`

## Publication (site Pages à la racine de l'org)

Ce dépôt (`app`) reste **privé** — ne le rend pas public (l'historique git contient
d'anciennes clés de chiffrement à nettoyer avant toute publication).

Le site est publié sur le dépôt public **`La-Taverne-du-TCG/la-taverne-du-tcg.github.io`**
(nom réservé GitHub : sert le site à la **racine** de l'org) :
**https://la-taverne-du-tcg.github.io/**

1. Le dépôt `la-taverne-du-tcg.github.io` est créé, avec Pages activé en mode
   **GitHub Actions** (Settings → Pages → Source, ou
   `gh api -X POST repos/La-Taverne-du-TCG/la-taverne-du-tcg.github.io/pages -f build_type=workflow`).
2. **Une seule fois**, le workflow Pages officiel y est installé
   (`.github/workflows/pages.yml` — un PAT sans scope « Workflows » ne peut pas
   pousser les workflows, d'où l'installation manuelle) :
   ```bash
   gh api -X PUT repos/La-Taverne-du-TCG/la-taverne-du-tcg.github.io/contents/.github/workflows/pages.yml \
     -F message="chore: workflow Pages officiel" -F content="$(base64 -w0 SITE/.github/workflows/pages.yml)"
   ```
3. À chaque push sur `main` touchant `SITE/**`, le workflow racine
   `.github/workflows/publish-site.yml` pousse les **sources** de `SITE/` (hors
   `.github/`) vers ce dépôt. Secret : `SITES_PUSH_TOKEN` — PAT fine-grained
   **Contents: read/write** sur `la-taverne-du-tcg.github.io` (à défaut
   `RELEASES_TOKEN` s'il couvre ce dépôt).
4. Le workflow Pages s'exécute à chaque push : `npm ci` → `next build`
   (export statique `out/`) → `deploy-pages`.

## Contenu & SEO

- Pages statiques en hash-routing : `#/about` (l’association), `#/rules` (règlement :
  formats, barème V3/N1/D0, fair-play, RGPD), `#/join` (rejoindre : Discord, soirées,
  inscription, adhésion + RGPD). Le lien d'invitation Discord se règle via
  `DISCORD_INVITE_URL` en haut de `app/page.jsx`.
- SEO : `public/robots.txt`, `public/sitemap.xml`, canonical + OpenGraph/Twitter
  (`public/og-image.png` = logo 1024×1024) + `theme-color` dans `app/layout.jsx`.
  Le routage étant en hash, toutes les vues partagent `/` : le sitemap ne liste que la racine.

## Développement local

```bash
cd SITE
npm ci
npm run dev      # http://localhost:3000 (un seul serveur dev à la fois !)
npm run build    # export statique dans out/
npm test         # tests unitaires (lib/bracket.js)
```

### Mock de l'API (démo sans données publiées) — cross-platform, Windows inclus

```bash
npm run mock        # terminal 1 : mock API sur http://localhost:3999 (mock/fixture.json)
npm run dev:mock    # terminal 2 : next dev avec NEXT_PUBLIC_API_URL=localhost:3999
```

(`dev:mock` passe par `mock/dev.mjs` : la syntaxe `VAR=... npm run dev` ne marche
pas sous cmd/PowerShell.)

### Contexte non sécurisé (IP LAN en http)

`crypto.randomUUID` n'existe que dans les contextes sécurisés (https, localhost).
Accéder au dev via `http://192.168.1.130:3000` le rend absent, et `@neon/auth`
l'appelle au niveau module → `lib/auth.js` installe un polyfill au chargement
(voir `ensureRandomUUID`, testé dans `lib/auth.test.mjs`).

Le fixture simule un tournoi « Hybride » terminé avec un playoff Top 4 (bracket
« Playoff - Top 4 » → « Winners - Finale ») : utile pour voir le rendu du bracket
visuel (`components/Bracket.jsx`) et des cartes de match.

## Contrat de l'API publique (côté Neon, APP/neon/functions/api/public.ts)

| Route | Description |
|---|---|
| `GET /api/public/tournaments` | Tournois dont les résultats sont publiés |
| `GET /api/public/tournaments/:id` | Détail + rounds + matchs + classement (404 si non publié) |
| `GET /api/public/leagues` | Saisons de ligue publiées |
| `GET /api/public/leagues/:id/standings` | Classement (404 si non publié) |

- Lecture seule (GET), rate limiting par IP, CORS limité au domaine Pages
  (+ origines de dev local : loopback / IPs privées).
- **Tout est public par défaut** (plus de système « publié / non publié ») ;
  un élément inexistant répond 404.
- **RGPD** : un joueur sans consentement (`member.rgpd_consent = false`, ou invité
  sans adhérent) est servi comme « Anonyme » (sans `player_code`) ; les lignes de
  classement des adhérents non-consentis sont anonymisées de la même façon.
- Aucune donnée personnelle servie (`member.phone`, `birth_date`, `auth_user_id`,
  `member_id`, `association_uid`… exclus).

## Connexion « espace membre » (Neon Auth, bouton « Connexion » dans le header)

Le site réutilise **Neon Auth** (même branche que l'app de bureau) via le client
`@neon/auth` (`lib/auth.js`, chargé lazily car le site est prerenderé en statique) :

- `signIn.social({ provider: 'discord', callbackURL: <origine du site>/ })` ;
- au retour, le SDK consomme `neon_auth_session_verifier`, puis `getSession()`
  fournit le JWT (15 min) envoyé en `Authorization: Bearer` à `GET /api/me` ;
- l'API vérifie le jeton (JWKS Neon Auth) **et** la liste blanche `app_access`
  (403 + `discordId` si le profil Discord n'est pas autorisé).

Origines autorisées (trusted domains Neon Auth, branche production) :

```bash
cd APP
neon neon-auth domain add https://la-taverne-du-tcg.github.io   # prod Pages
neon neon-auth domain add http://192.168.1.130:3000             # dev local via IP LAN
neon neon-auth domain list                                       # localhost pré-approuvé par défaut
```

Côté API, le CORS des routes authentifiées `/api/*` accepte Tauri + le domaine
Pages + les origines de dev (voir `APP/neon/functions/api/app-origin.ts`) —
uniquement avec un Bearer valide (pas de cookie ambient → pas de CSRF). La CSP
du site autorise `connect-src`/`frame-src https://*.aws.neon.tech` (API + domaine
Neon Auth `…neonauth….aws.neon.tech`).

### Mon compte — consentement RGPD en self-service

Connecté, le bouton du header ouvre un sous-menu « Mon compte »
(`components/AccountMenu.jsx`) avec un **switch « Mon consentement RGPD »** :
l'adhérent lié au compte Discord (`member.auth_user_id`) coche/décoche lui-même
sa case RGPD via `PUT /api/me/rgpd` (ne modifie que sa propre ligne, 404 si aucun
adhérent n'est lié). Lien CNIL « données personnelles » :
https://www.cnil.fr/fr/identifier-les-donnees-personnelles. `GET /api/me`
renvoie désormais `member_id` et `rgpd_consent`.
