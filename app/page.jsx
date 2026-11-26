'use client';

import { useEffect, useState } from 'react';
import { api } from '../lib/api';

function Table({ headers, rows }) {
  return (
    <table className="table">
      <thead>
        <tr>{headers.map((h) => <th key={h}>{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>{r.map((c, j) => <td key={j}>{c ?? '—'}</td>)}</tr>
        ))}
      </tbody>
    </table>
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
  if (error) return <p className="error">Impossible de joindre l'API ({error}).</p>;
  if (!data) return <p className="muted">Chargement…</p>;
  const { tournaments, leagues } = data;
  if (!tournaments.length && !leagues.length) {
    return <p className="muted">Aucun résultat publié pour le moment.</p>;
  }
  return (
    <>
      {!!tournaments.length && (
        <>
          <h2>Tournois</h2>
          <ul className="list">
            {tournaments.map((t) => (
              <li key={t.id}>
                <a href={`#/tournament/${t.id}`}>{t.name} — {t.date}{t.format ? ` (${t.format})` : ''}</a>
              </li>
            ))}
          </ul>
        </>
      )}
      {!!leagues.length && (
        <>
          <h2>Ligues</h2>
          <ul className="list">
            {leagues.map((l) => (
              <li key={l.id}>
                <a href={`#/league/${l.id}`}>{l.league_name} — saison {l.name}</a>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function Tournament({ id }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    api(`/api/public/tournaments/${encodeURIComponent(id)}`)
      .then(setData)
      .catch((e) => setError(e.message === 'Non publié.' ? 'Les résultats de ce tournoi ne sont pas publiés.' : `Impossible de charger le tournoi (${e.message}).`));
  }, [id]);
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Chargement…</p>;
  const players = [...(data.players ?? [])].sort((a, b) => (b.score - a.score) || (b.buchholz - a.buchholz));
  const byId = new Map((data.players ?? []).map((p) => [p.id, p]));
  return (
    <>
      <h1>{data.name}</h1>
      <p className="muted">{data.date} · {data.format} · {data.status}</p>
      {!!players.length && (
        <>
          <h2>Classement</h2>
          <Table
            headers={['Rang', 'Joueur', 'Code', 'Points', 'Buchholz', 'Statut']}
            rows={players.map((p, i) => [i + 1, p.name, p.player_code, p.score, p.buchholz, p.player_status])}
          />
        </>
      )}
      {(data.rounds ?? []).map((round) => {
        const matches = (data.matches ?? []).filter((m) => m.round_id === round.id);
        return (
          <section key={round.id}>
            <h2>Round {round.round_number}</h2>
            {!matches.length ? (
              <p className="muted">Aucun match.</p>
            ) : (
              <Table
                headers={['Joueur 1', 'Score', 'Joueur 2', 'Statut']}
                rows={matches.map((m) => [
                  byId.get(m.player1_id)?.name ?? '—',
                  `${m.player1_wins} — ${m.player2_wins}`,
                  byId.get(m.player2_id)?.name ?? '—',
                  m.status,
                ])}
              />
            )}
          </section>
        );
      })}
    </>
  );
}

function League({ id }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    api(`/api/public/leagues/${encodeURIComponent(id)}/standings`)
      .then(setData)
      .catch((e) => setError(e.message === 'Non publié.' ? 'Le classement de cette saison n’est pas publié.' : `Impossible de charger la ligue (${e.message}).`));
  }, [id]);
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Chargement…</p>;
  const rows = [...(data.rows ?? [])].sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
  return (
    <>
      <h1>{data.league_name} — saison {data.name}</h1>
      <p className="muted">Du {data.start_date} au {data.end_date} · {data.status}</p>
      <h2>Classement</h2>
      <Table
        headers={['Rang', 'Joueur', 'Points', 'Matchs', 'V-D']}
        rows={rows.map((r) => [r.rank, r.name, r.points, r.matches_played, `${r.wins}-${r.losses}`])}
      />
    </>
  );
}

export default function Page() {
  const [hash, setHash] = useState('');
  useEffect(() => {
    const onChange = () => setHash(window.location.hash.replace(/^#\/?/, ''));
    onChange();
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  const [kind, id] = hash.split('/');
  return (
    <main className="page">
      <h1>Résultats publiés — La Taverne du TCG</h1>
      {!kind && <Home />}
      {kind === 'tournament' && id && <Tournament id={id} />}
      {kind === 'league' && id && <League id={id} />}
      {kind && kind !== 'tournament' && kind !== 'league' && <p className="error">Page introuvable.</p>}
    </main>
  );
}
