'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  CalendarDays,
  FileText,
  Info,
  MessageCircle,
  Share2,
  Swords,
  Trophy,
} from 'lucide-react';
import { api, countAnonymized } from '../lib/api';
import { isBracketRound, splitBrackets } from '../lib/bracket';
import Logo from '../components/Logo';
import Bracket, { MatchCard } from '../components/Bracket';
import { EventCard, LeagueCard, ResultCard, Table } from '../components/Cards';

/* ─── Accueil ──────────────────────────────────────────────────────────── */

function Hero() {
  return (
    <section className="border-b border-border bg-panel2">
      <div className="mx-auto flex max-w-5xl flex-col items-center px-4 py-16 text-center sm:py-20">
        <Logo className="h-20 w-20 drop-shadow-[0_0_24px_rgba(251,191,36,0.25)]" />
        <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-accent sm:text-4xl">
          La Taverne du TCG
        </h1>
        <p className="mt-3 max-w-xl text-muted">
          Tournois, ligues et soirées jeux de cartes de l’association — suivez les résultats
          publiés, les classements et le calendrier des prochains événements.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#results"
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 font-semibold text-bg transition-opacity hover:opacity-90"
          >
            <Trophy className="h-4 w-4" aria-hidden="true" />
            Voir les résultats
          </a>
          <a
            href="#upcoming"
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-panel px-5 py-2.5 font-semibold text-text transition-colors hover:border-accent/60 hover:text-accent"
          >
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            Prochains événements
          </a>
        </div>
      </div>
    </section>
  );
}

function Home() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([api('/api/public/tournaments'), api('/api/public/leagues')])
      .then(([tournaments, leagues]) => setData({ tournaments, leagues }))
      .catch((e) => setError(String(e.message ?? e)));
  }, []);

  if (error) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-16">
        <p className="rounded-xl border border-red-800 bg-red-950 p-4 text-red-200">
          Impossible de joindre l’API ({error}).
        </p>
      </section>
    );
  }
  if (!data) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-16 text-center text-muted">Chargement…</section>
    );
  }

  const { tournaments, leagues } = data;
  const upcoming = tournaments
    .filter((t) => t.status !== 'Terminé')
    .sort((a, b) => a.date.localeCompare(b.date));
  const finished = tournaments
    .filter((t) => t.status === 'Terminé')
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  return (
    <>
      <Hero />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <section id="upcoming" className="mb-12 scroll-mt-20">
          <h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-text">
            <CalendarDays className="h-5 w-5 text-accent" aria-hidden="true" />
            Prochains événements
          </h2>
          {upcoming.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {upcoming.map((t) => <EventCard key={t.id} t={t} />)}
            </div>
          ) : (
            <p className="rounded-xl border border-border bg-panel p-4 text-sm text-muted">
              Aucun événement publié pour le moment.
            </p>
          )}
        </section>

        <section id="results" className="mb-12 scroll-mt-20">
          <h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-text">
            <Trophy className="h-5 w-5 text-accent" aria-hidden="true" />
            Derniers résultats
          </h2>
          {finished.length || leagues.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {finished.map((t) => (
                <ResultCard
                  key={`t-${t.id}`}
                  href={`#/tournament/${t.id}`}
                  title={t.name}
                  subtitle={`${t.date} · ${t.format}`}
                  icon={Trophy}
                />
              ))}
              {leagues.map((l) => (
                <LeagueCard key={`l-${l.id}`} l={l} />
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-border bg-panel p-4 text-sm text-muted">
              Aucun résultat publié pour le moment.
            </p>
          )}
        </section>
      </main>
    </>
  );
}

/* ─── Tournoi ──────────────────────────────────────────────────────────── */

function Tournament({ id }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api(`/api/public/tournaments/${encodeURIComponent(id)}`)
      .then(setData)
      .catch((e) =>
        setError(
          e.message === 'Non publié.'
            ? 'Tournoi introuvable.'
            : `Impossible de charger le tournoi (${e.message}).`,
        ),
      );
  }, [id]);

  if (error) return <PageError message={error} />;
  if (!data) return <PageLoading />;

  const players = [...(data.players ?? [])].sort(
    (a, b) => b.score - a.score || b.buchholz - a.buchholz,
  );
  const byId = new Map((data.players ?? []).map((p) => [p.id, p]));
  const live = data.status !== 'Terminé';
  const medals = ['🥇', '🥈', '🥉'];
  const rounds = data.rounds ?? [];
  const allMatches = data.matches ?? [];
  const bracket = splitBrackets(rounds, allMatches);
  const swissRounds = rounds.filter((r) => !isBracketRound(r));
  const hasBracket =
    bracket.winners.length + bracket.losers.length + bracket.finale.length > 0;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch { /* presse-papiers indisponible */ }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-accent sm:text-3xl">{data.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            {data.date} · {data.format}
            {live ? (
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-400">
                En cours
              </span>
            ) : (
              <span className="rounded-full border border-border bg-panel px-2 py-0.5 text-xs text-muted">
                {data.status}
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-panel px-3 py-2 text-sm text-muted transition-colors hover:border-accent/60 hover:text-accent"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" /> Partager
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-panel px-3 py-2 text-sm text-muted transition-colors hover:border-accent/60 hover:text-accent"
          >
            <ArrowDownToLine className="h-4 w-4" aria-hidden="true" /> Imprimer
          </button>
        </div>
      </header>

      <AnonymizedBanner count={countAnonymized(players)} />

      {!!players.length && (
        <section className="mb-8">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-text">
            <Trophy className="h-5 w-5 text-accent" aria-hidden="true" /> Classement
          </h2>
          <Table
            headers={['Rang', 'Joueur', 'Code', 'Points', 'Buchholz', 'Statut']}
            rows={players.map((p, i) => [
              `${medals[i] ?? ''} ${i + 1}`,
              p.name,
              p.player_code,
              p.score,
              p.buchholz,
              p.player_status,
            ])}
          />
        </section>
      )}

      {hasBracket && (
        <>
          {!!bracket.winners.length && (
            <section className="mb-8">
              <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-text">
                <Swords className="h-5 w-5 text-accent" aria-hidden="true" /> Tableau principal
              </h2>
              <Bracket cols={bracket.winners} byId={byId} />
            </section>
          )}
          {!!bracket.losers.length && (
            <section className="mb-8">
              <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-text">
                <Swords className="h-5 w-5 text-accent" aria-hidden="true" /> Losers bracket
              </h2>
              <Bracket cols={bracket.losers} byId={byId} />
            </section>
          )}
          {!!bracket.finale.length && (
            <section className="mb-8">
              <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-text">
                <Trophy className="h-5 w-5 text-accent" aria-hidden="true" /> Grande finale
              </h2>
              <Bracket cols={bracket.finale} byId={byId} />
            </section>
          )}
        </>
      )}

      {swissRounds.map((round) => {
        const matches = allMatches.filter((m) => m.round_id === round.id);
        return (
          <section key={round.id} className="mb-8">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-text">
              <Swords className="h-5 w-5 text-accent" aria-hidden="true" /> Round {round.round_number}
              <span className="text-xs font-normal text-muted">({round.status})</span>
            </h2>
            {!matches.length ? (
              <p className="rounded-xl border border-border bg-panel p-4 text-sm text-muted">Aucun match.</p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {matches.map((m) => (
                  <MatchCard key={m.id} m={m} byId={byId} />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </main>
  );
}

/* ─── Ligue ────────────────────────────────────────────────────────────── */

function League({ id }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api(`/api/public/leagues/${encodeURIComponent(id)}/standings`)
      .then(setData)
      .catch((e) =>
        setError(
          e.message === 'Non publié.'
            ? 'Saison introuvable.'
            : `Impossible de charger la ligue (${e.message}).`,
        ),
      );
  }, [id]);

  if (error) return <PageError message={error} />;
  if (!data) return <PageLoading />;

  const rows = [...(data.rows ?? [])].sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
  const medals = ['🥇', '🥈', '🥉'];

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-extrabold text-accent sm:text-3xl">
        {data.league_name} — saison {data.name}
      </h1>
      <p className="mt-1 text-sm text-muted">
        Du {data.start_date} au {data.end_date} · {data.status}
        {data.evenings_played != null && ` · ${data.evenings_played} soirée(s) jouée(s)`}
      </p>
      <AnonymizedBanner count={countAnonymized(rows)} />
      <section className="mt-6">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-text">
          <Trophy className="h-5 w-5 text-accent" aria-hidden="true" /> Classement
        </h2>
        <Table
          headers={['Rang', 'Joueur', 'Points', 'Matchs', 'V-D']}
          rows={rows.map((r) => [
            `${medals[(r.rank ?? 1) - 1] ?? ''} ${r.rank}`,
            r.name,
            r.points,
            r.matches_played,
            `${r.wins}-${r.losses}`,
          ])}
        />
      </section>
    </main>
  );
}

/* ─── Pages statiques ──────────────────────────────────────────────────── */

/** Lien d'invitation Discord de l'association (vide = non communiqué). */
const DISCORD_INVITE_URL = '';

/** Enveloppe commune des pages statiques : titre + sections en cartes. */
function StaticPage({ icon: Icon, title, children }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-accent/10 p-3 text-accent">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-extrabold text-accent sm:text-3xl">{title}</h1>
      </div>
      <div className="mt-6 space-y-4">{children}</div>
    </main>
  );
}

function Section({ title, children }) {
  return (
    <section className="rounded-xl border border-border bg-panel p-6">
      <h2 className="mb-2 text-lg font-bold text-text">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-muted">{children}</div>
    </section>
  );
}

function AboutPage() {
  return (
    <StaticPage icon={Info} title="L’association">
      <Section title="Qui sommes-nous ?">
        <p>
          La Taverne du TCG est une association de joueurs de jeux de cartes à collectionner
          (Yu-Gi-Oh!, Magic, Pokémon…). Nous organisons des soirées régulières, des tournois
          hebdomadaires et des ligues sur la saison.
        </p>
        <p>
          Les résultats des tournois et les classements des ligues sont publiés sur ce site,
          alimentés par l’application de gestion de l’association.
        </p>
      </Section>
      <Section title="Nos activités">
        <ul className="list-disc space-y-1 pl-5">
          <li>Soirées jeux libres et tournois amicaux chaque semaine ;</li>
          <li>tournois officiels en formats Suisse, Hybride (suisses + top cut) ou Élimination ;</li>
          <li>ligues saisonnières avec classement cumulé ;</li>
          <li>soirées spéciales (avant-premières, drafts, échanges).</li>
        </ul>
      </Section>
      <Section title="Vos données personnelles (RGPD)">
        <p>
          Vos résultats peuvent être publiés sur ce site. Si vous ne souhaitez pas que votre nom
          apparaisse, votre consentement RGPD est refusé : vous apparaissez alors comme
          « Anonyme ». Vous pouvez changer ce choix à tout moment : connectez-vous avec Discord,
          puis menu <strong className="text-text">Mon compte</strong> (en haut à droite), ou demandez
          à un responsable via l’application.
        </p>
      </Section>
    </StaticPage>
  );
}

function RulesPage() {
  const articles = [
    ['Article 1 — Objet', 'Le présent règlement complète les statuts et précise le fonctionnement quotidien de La Taverne du TCG. En cas de contradiction, les statuts prévalent.'],
    ['Article 2 — Adhésion', 'La cotisation annuelle est de 20 €. L’adhésion implique l’acceptation des statuts et du présent règlement.'],
    ['Article 3 — Réductions sur les tournois', 'Les adhérents à jour peuvent bénéficier d’un tarif préférentiel sur les tournois. Le tarif membre et le tarif applicable aux autres participants sont annoncés avant l’inscription. Le Bureau détermine la réduction selon les contraintes de chaque événement.'],
    ['Article 4 — Tournois et fair-play', 'Les participants respectent les règles du jeu, le règlement de l’événement et les décisions des organisateurs ou arbitres. Tricherie, fraude, manipulation volontaire des résultats ou comportement antisportif peuvent entraîner l’exclusion.'],
    ['Article 5 — Comportement', 'Le respect des personnes et des biens est obligatoire. Violence, menaces, intimidation, harcèlement, discrimination, vol et dégradation volontaire sont interdits.'],
    ['Article 6 — Cartes, échanges et transactions', 'Chaque participant reste responsable de ses cartes, accessoires et effets personnels. L’association n’est pas partie aux transactions privées. Toute pratique trompeuse, pression abusive ou fraude dans le cadre des activités peut donner lieu à une sanction.'],
    ['Article 7 — Matériel et locaux', 'Le matériel et les espaces mis à disposition doivent être utilisés avec soin. Toute dégradation volontaire peut entraîner une sanction et une demande de réparation.'],
    ['Article 8 — Sanctions', 'Selon la gravité : rappel aux règles, avertissement, exclusion d’un événement, suspension temporaire ou procédure de radiation, dans le respect des statuts.'],
    ['Article 9 — Modification', 'Le règlement intérieur peut être modifié par le Bureau, sous réserve d’en informer les membres. Il ne peut contredire les statuts.'],
  ];
  return (
    <StaticPage icon={FileText} title="Règlement">
      <Section title="Règlement intérieur de l’association">
        <p className="text-xs text-subtle">Dernière mise à jour : 22/07/2026</p>
        <div className="space-y-3">
          {articles.map(([title, text]) => (
            <div key={title}>
              <h3 className="text-sm font-bold uppercase tracking-wide text-text">{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Tournois : formats et barème">
        <ul className="list-disc space-y-1 pl-5">
          <li><strong className="text-text">Suisse</strong> : rounds en appariement suisse (jusqu’à 5), pas de re-match quand c’est possible ;</li>
          <li><strong className="text-text">Hybride</strong> : phase suisse puis top cut (8 joueurs par défaut) en élimination ;</li>
          <li><strong className="text-text">Élimination directe / double</strong> : tableau à élimination (simple ou double).</li>
        </ul>
        <p>Par défaut : victoire 3 points, match nul 1 point, défaite 0 point. Départage au Buchholz puis critères secondaires. Le règlement exact de chaque compétition (nombre de rounds, taille du top cut, barème) est affiché dans l’application.</p>
      </Section>
      <Section title="Vos données (RGPD)">
        <p>
          Les résultats publiés sur ce site peuvent contenir votre nom de joueur. Votre consentement
          RGPD est gérable à tout moment (compte connecté → Mon compte sur ce site, ou case RGPD dans
          l’application). Vous pouvez aussi demander l’accès, la rectification ou la suppression de vos
          données auprès d’un responsable.
        </p>
      </Section>
    </StaticPage>
  );
}

function JoinPage() {
  return (
    <StaticPage icon={MessageCircle} title="Nous rejoindre">
      <Section title="1. Rejoignez notre Discord">
        {DISCORD_INVITE_URL ? (
          <p>
            <a
              href={DISCORD_INVITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 font-semibold text-bg transition-opacity hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" /> Rejoindre le Discord
            </a>
          </p>
        ) : (
          <p>
            Le lien d’invitation Discord est communiqué lors des soirées et sur nos réseaux.
            Passez nous voir, ou écrivez-nous via le formulaire de contact de l’association.
          </p>
        )}
        <p>C’est sur le Discord que sont annoncés lieux, horaires et tournois.</p>
      </Section>
      <Section title="2. Venez à une soirée">
        <p>Ouvert à tous, débutants comme joueurs confirmés : on vous explique les règles et on vous prête un deck si besoin.</p>
      </Section>
      <Section title="3. Inscrivez-vous aux tournois">
        <p>
          L’inscription se fait depuis l’application de l’association, avec votre compte Discord
          (membre de l’association requis).
        </p>
      </Section>
      <Section title="4. Adhésion et consentement RGPD">
        <p>
          L’adhésion se règle en soirée (la case « Adhésion » de l’espace association). Le
          consentement RGPD — publier ou non votre nom sur le site public — se gère dans
          l’application (case « RGPD ») ou ici même, connecté : menu <strong className="text-text">Mon compte</strong>.
        </p>
      </Section>
    </StaticPage>
  );
}
/**
 * Bandeau d'alerte orange : affiché uniquement s'il y a PLUS D'UN joueur
 * anonymisé (RGPD) — explique pourquoi des « Anonyme » apparaissent.
 */
function AnonymizedBanner({ count }) {
  if (count <= 1) return null;
  return (
    <p
      className="mb-6 flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200"
      role="alert"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
      <span>
        {count} joueur{count > 1 ? 's' : ''} apparaî{count > 1 ? 'ssent' : 'ît'} comme « Anonyme » : sans
        consentement RGPD (case « RGPD » dans l’espace association de l’app), leur nom n’est pas publié
        publiquement.
      </span>
    </p>
  );
}

function PageError({ message }) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-16">
      <p className="rounded-xl border border-red-800 bg-red-950 p-4 text-red-200">{message}</p>
    </main>
  );
}

function PageLoading() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-16 text-center text-muted">Chargement…</main>
  );
}

/* ─── Routeur (hash) ──────────────────────────────────────────────────── */

export default function Page() {
  const [hash, setHash] = useState('');
  useEffect(() => {
    const onChange = () => {
      setHash(window.location.hash.replace(/^#\/?/, ''));
      window.scrollTo({ top: 0 });
    };
    onChange();
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const [kind, id] = hash.split('/');
  if (!kind) return <Home />;
  if (kind === 'tournament' && id) return <Tournament id={id} />;
  if (kind === 'league' && id) return <League id={id} />;
  if (kind === 'about') return <AboutPage />;
  if (kind === 'rules') return <RulesPage />;
  if (kind === 'join') return <JoinPage />;
  return <PageError message="Page introuvable." />;
}
