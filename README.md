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

## Publication (dépôt public dédié `app.sites`)

Ce dépôt (`app`) reste **privé** — ne le rend pas public (l'historique git contient
d'anciennes clés de chiffrement à nettoyer avant toute publication).

1. Le dépôt public `La-Taverne-du-TCG/app.sites` existe (créé manuellement).
2. **Une seule fois**, installer le workflow Pages dans `app.sites` (un PAT sans
   scope « Workflows » ne peut pas pousser `.github/workflows/`) :
   ```bash
   git clone https://github.com/La-Taverne-du-TCG/app.sites.git && cd app.sites
   mkdir -p .github/workflows
   cp /chemin/vers/app/SITE/.github/workflows/pages.yml .github/workflows/pages.yml
   git add -A && git commit -m "chore: workflow Pages officiel" && git push
   ```
   (Alternative : donner au PAT `SITES_PUSH_TOKEN` la permission **Workflows: Read
   and write** sur `app.sites`, et retirer l'exclusion `.github` de
   `publish-site.yml` pour tout pousser automatiquement.)
3. À chaque push sur `main` touchant `SITE/**`, le workflow racine
   `.github/workflows/publish-site.yml` pousse les **sources** de `SITE/` (hors
   `.github/`) vers `app.sites` (secret `SITES_PUSH_TOKEN` — PAT fine-grained
   **Contents: read/write** sur `app.sites` ; à défaut `RELEASES_TOKEN` s'il
   couvre aussi ce dépôt).
4. Dans `app.sites`, le workflow Pages officiel s'exécute à chaque push :
   `npm ci` → `next build` (export statique `out/`) → `deploy-pages`.
   Prérequis côté `app.sites` : Settings → Pages → Source = **GitHub Actions**.
5. URL publiée : `https://la-taverne-du-tcg.github.io/app.sites/`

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
