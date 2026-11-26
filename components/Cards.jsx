import { CalendarDays, ChevronRight, Trophy, Users } from 'lucide-react';

/** Tableau stylé Tailwind. */
export function Table({ headers, rows }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-panel">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-panel2 text-left text-xs uppercase tracking-wide text-muted">
            {headers.map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-border">
              {r.map((c, j) => <td key={j} className="px-4 py-2.5">{c ?? '—'}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Carte d'un tournoi à venir (accueil). */
export function EventCard({ t }) {
  return (
    <a
      href={`#/tournament/${t.id}`}
      className="group flex items-center gap-3 rounded-xl border border-border bg-panel p-4 transition-colors hover:border-accent/60"
    >
      <div className="rounded-lg bg-accent/10 p-2.5 text-accent">
        <Trophy className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-text group-hover:text-accent">{t.name}</p>
        <p className="flex items-center gap-1.5 text-xs text-muted">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          {t.date} · {t.format} · {t.status}
        </p>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden="true" />
    </a>
  );
}

/** Carte d'un résultat publié (tournoi terminé ou ligue). */
export function ResultCard({ href, title, subtitle, icon: Icon = Trophy }) {
  return (
    <a
      href={href}
      className="group flex items-center gap-3 rounded-xl border border-border bg-panel p-4 transition-colors hover:border-accent/60"
    >
      <div className="rounded-lg bg-panel2 p-2.5 text-accent">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-text group-hover:text-accent">{title}</p>
        <p className="truncate text-xs text-muted">{subtitle}</p>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden="true" />
    </a>
  );
}

/** Carte ligue (section accueil). */
export function LeagueCard({ l }) {
  return (
    <a
      href={`#/league/${l.id}`}
      className="group flex items-center gap-3 rounded-xl border border-border bg-panel p-4 transition-colors hover:border-accent/60"
    >
      <div className="rounded-lg bg-accent/10 p-2.5 text-accent">
        <Users className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-text group-hover:text-accent">{l.league_name}</p>
        <p className="truncate text-xs text-muted">Saison {l.name} · {l.start_date} → {l.end_date} · {l.status}</p>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden="true" />
    </a>
  );
}
