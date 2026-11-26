'use client';

import { useEffect, useState } from 'react';
import {
  ArrowDownToLine,
  CalendarDays,
  FileText,
  Info,
  MessageCircle,
  Share2,
  Swords,
  Trophy,
} from 'lucide-react';
import { api } from '../lib/api';
import Logo from '../components/Logo';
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
            ? 'Les résultats de ce tournoi ne sont pas publiés.'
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

      {!!players.length && (
        <section className="mb-8">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-text">
            <Trophy className="h-5 w-5 text-accent" aria-hidden="true" /> Classement
          </h2>
          <Table
            headers={['Rang', 'Joueur', 'Code', 'Points', 'Buchholz', 'Statut']}
            rows={players.map((p, i) => [
              i + 1,
              p.name,
              p.player_code,
              p.score,
              p.buchholz,
              p.player_status,
            ])}
          />
        </section>
      )}

      {(data.rounds ?? []).map((round) => {
        const matches = (data.matches ?? []).filter((m) => m.round_id === round.id);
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
                  <div key={m.id} className="rounded-xl border border-border bg-panel p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-text">{byId.get(m.player1_id)?.name ?? '—'}</span>
                      <span className="rounded-md bg-panel2 px-2 py-0.5 font-mono text-sm font-bold text-accent">
                        {m.player1_wins}
                      </span>
                    </div>
                    <div className="my-1 text-center text-xs text-muted">contre</div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-text">{byId.get(m.player2_id)?.name ?? '—'}</span>
                      <span className="rounded-md bg-panel2 px-2 py-0.5 font-mono text-sm font-bold text-accent">
                        {m.player2_wins}
                      </span>
                    </div>
                    <p className="mt-2 text-right text-xs text-muted">{m.status}</p>
                  </div>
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
            ? 'Le classement de cette saison n’est pas publié.'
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

/* ─── Pages statiques (placeholders) ───────────────────────────────────── */

function PlaceholderPage({ icon: Icon, title, children }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-accent/10 p-3 text-accent">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-extrabold text-accent sm:text-3xl">{title}</h1>
      </div>
      <div className="mt-6 rounded-xl border border-dashed border-border bg-panel p-6 text-muted">
        {children}
      </div>
    </main>
  );
}

/* ─── Divers ───────────────────────────────────────────────────────────── */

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
  if (kind === 'about') {
    return (
      <PlaceholderPage icon={Info} title="L’association">
        <p>Page en cours de rédaction — placeholder.</p>
        <p className="mt-2 text-sm">La Taverne du TCG organise des tournois et des ligues de jeux de cartes.</p>
      </PlaceholderPage>
    );
  }
  if (kind === 'rules') {
    return (
      <PlaceholderPage icon={FileText} title="Règlement">
        <p>Page en cours de rédaction — placeholder.</p>
        <p className="mt-2 text-sm">Le règlement des tournois et ligues sera publié ici.</p>
      </PlaceholderPage>
    );
  }
  if (kind === 'join') {
    return (
      <PlaceholderPage icon={MessageCircle} title="Nous rejoindre">
        <p>Page en cours de rédaction — placeholder.</p>
        <p className="mt-2 text-sm">Lien vers le Discord de l’association à venir.</p>
      </PlaceholderPage>
    );
  }
  return <PageError message="Page introuvable." />;
}
