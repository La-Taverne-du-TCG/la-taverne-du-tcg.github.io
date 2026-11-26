'use client';

import { useEffect, useRef, useState } from 'react';

import { buildLinks, bracketRoundLabel, isDraw, matchWinner } from '../lib/bracket';

/**
 * Carte de match : deux lignes joueur + score, vainqueur surligné,
 * « TBD » pour une place non décidée, pastille « Nul » si match nul.
 */
export function MatchCard({ m, byId }) {
  const winner = matchWinner(m);
  const draw = isDraw(m);
  const decided = m.status === 'Terminé';

  const rows = [
    { side: 1, id: m.player1_id, name: byId.get(m.player1_id)?.name, score: m.player1_wins },
    { side: 2, id: m.player2_id, name: byId.get(m.player2_id)?.name, score: m.player2_wins },
  ];

  return (
    <div
      data-match-id={m.id}
      className={`w-full overflow-hidden rounded-lg border ${
        decided ? 'border-border bg-panel' : 'border-border/70 bg-panel/80'
      }`}
    >
      {rows.map((r, idx) => {
        const isWinner = winner === r.side;
        return (
          <div
            key={r.side}
            className={`flex items-center gap-2 px-2.5 py-2 ${idx === 0 ? 'border-b border-border/60' : ''} ${
              isWinner ? 'bg-emerald-500/15' : ''
            }`}
          >
            <span
              className={`min-w-0 flex-1 truncate text-sm leading-tight ${
                !r.name
                  ? 'font-medium italic text-muted'
                  : isWinner
                    ? 'font-semibold text-emerald-200'
                    : decided
                      ? 'font-medium text-muted'
                      : 'font-semibold text-text'
              }`}
            >
              {r.name ?? 'TBD'}
            </span>
            <span
              className={`inline-flex h-6 min-w-7 shrink-0 items-center justify-center rounded-md px-1.5 text-xs font-bold tabular-nums ${
                isWinner
                  ? 'bg-emerald-500 text-emerald-950'
                  : decided
                    ? 'bg-panel2 text-muted'
                    : 'border border-border/70 bg-panel2 text-muted'
              }`}
            >
              {r.id == null && !decided ? '—' : r.score}
            </span>
          </div>
        );
      })}
      {draw && (
        <p className="border-t border-border/60 bg-panel2 px-2.5 py-1 text-right text-[11px] font-semibold text-accent">
          Match nul
        </p>
      )}
    </div>
  );
}

/**
 * Arbre à élimination : une colonne par round, cartes de match réparties en hauteur,
 * liaisons vainqueur → match suivant tracées en SVG d'après les positions réelles
 * (comme BracketTree de l'app) via next_match_id, avec repli positionnel.
 */
export default function Bracket({ cols, byId }) {
  const canvasRef = useRef(null);
  const [links, setLinks] = useState([]);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const root = canvasRef.current;
    if (!root) return;
    const draw = () => {
      const origin = root.getBoundingClientRect();
      const cards = new Map();
      root.querySelectorAll('[data-match-id]').forEach((el) => {
        cards.set(Number(el.dataset.matchId), el.getBoundingClientRect());
      });
      const nextOf = buildLinks(cols);
      const out = [];
      for (const [fromId, toId] of nextOf) {
        const from = cards.get(fromId);
        const to = cards.get(toId);
        if (!from || !to) continue;
        const x1 = from.right - origin.left;
        const y1 = from.top + from.height / 2 - origin.top;
        const x2 = to.left - origin.left;
        const y2 = to.top + to.height / 2 - origin.top;
        const mid = Math.round((x1 + x2) / 2) + 0.5;
        const src = cols.flatMap((c) => c.matches).find((m) => m.id === fromId);
        out.push({ key: `${fromId}-${toId}`, d: `M ${x1} ${y1} H ${mid} V ${y2} H ${x2}`, done: src?.status === 'Terminé' });
      }
      setLinks(out);
      setSize({ w: root.scrollWidth, h: root.scrollHeight });
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(root);
    return () => ro.disconnect();
  }, [cols]);

  if (!cols.length) return null;

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-panel2/60 px-6 py-8">
      <div ref={canvasRef} className="relative flex min-w-max items-stretch gap-12">
        <svg
          className="pointer-events-none absolute inset-0 z-0 overflow-visible"
          width={size.w}
          height={size.h}
          aria-hidden="true"
        >
          {links.map((l) => (
            <path
              key={l.key}
              d={l.d}
              fill="none"
              strokeWidth="1.5"
              className={l.done ? 'stroke-emerald-500/50' : 'stroke-border'}
            />
          ))}
        </svg>
        {cols.map((col) => (
          <div key={col.round.id} className="relative flex min-w-60 flex-1 flex-col justify-around gap-5">
            <div className="absolute -top-7 left-0 w-full text-center">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                {bracketRoundLabel(col.round)}
              </span>
            </div>
            {col.matches.map((m) => (
              <MatchCard key={m.id} m={m} byId={byId} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
