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
  actions épinglées par SHA ; poussé tel quel à la racine de `app.sites`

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

## Développement local

```bash
cd SITE
npm ci
npm run dev      # http://localhost:3000
npm run build    # export statique dans out/
```

## Contrat de l'API publique (côté Neon, APP/neon/functions/api/public.ts)

| Route | Description |
|---|---|
| `GET /api/public/tournaments` | Tournois dont les résultats sont publiés |
| `GET /api/public/tournaments/:id` | Détail + rounds + matchs + classement (404 si non publié) |
| `GET /api/public/leagues` | Saisons de ligue publiées |
| `GET /api/public/leagues/:id/standings` | Classement (404 si non publié) |

- Lecture seule (GET), rate limiting par IP, CORS limité au domaine Pages.
- Aucune donnée personnelle servie (`member.phone`, `birth_date`, `auth_user_id`,
  `member_id`, `association_uid`… exclus).
- Un élément non publié répond **404** (on ne divulgue pas son existence).
