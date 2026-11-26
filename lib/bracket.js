/**
 * Logique pure du bracket (arbre d'élimination) côté site public.
 * Les rounds de playoff sont libellés dans `round.status` :
 *   "Playoff - Top N", "Winners - …", "Losers - R…", "Grande finale".
 * Les matchs sont chaînés par `next_match_id` (vainqueur) / `loser_next_match_id`.
 */

const BRACKET_RE = /winners|losers|grande|playoff/i;

/** Vrai si le round fait partie d'un arbre à élimination. */
export function isBracketRound(round) {
  return BRACKET_RE.test(round.status ?? '');
}

/** Catégorie d'un round de bracket : 'winners' | 'losers' | 'finale' | 'autre'. */
export function bracketKind(round) {
  const s = (round.status ?? '').toLowerCase();
  if (s.includes('grande')) return 'finale';
  if (s.includes('losers')) return 'losers';
  if (s.includes('winners') || s.includes('playoff')) return 'winners';
  return 'autre';
}

/**
 * Découpe les rounds en arbre(s) : { winners: RoundCol[], losers: RoundCol[], finale: RoundCol[] }.
 * RoundCol = { round, matches } trié par round_number puis id de match.
 * `matches` est la liste complète des matchs du tournoi (avec round_id).
 */
export function splitBrackets(rounds, matches) {
  const byRound = new Map((matches ?? []).map((m) => [m.id, m]));
  const cols = (rs) =>
    rs
      .slice()
      .sort((a, b) => a.round_number - b.round_number)
      .map((round) => ({
        round,
        matches: (matches ?? [])
          .filter((m) => m.round_id === round.id)
          .sort((a, b) => a.id - b.id),
      }));
  const bracket = (rounds ?? []).filter(isBracketRound);
  const out = { winners: [], losers: [], finale: [] };
  for (const r of bracket) {
    const k = bracketKind(r);
    if (k === 'losers') out.losers.push(r);
    else if (k === 'finale') out.finale.push(r);
    else out.winners.push(r);
  }
  out.winners = cols(out.winners);
  out.losers = cols(out.losers);
  out.finale = cols(out.finale);
  return { ...out, byMatch: byRound };
}

/** Libellé court d'un round de bracket (sans préfixe Winners/Losers redondant). */
export function bracketRoundLabel(round) {
  return (round.status ?? '')
    .replace(/^Winners\s*[-–—]?\s*/i, '')
    .replace(/^Losers\s*[-–—]?\s*/i, '')
    .trim() || round.status || `Round ${round.round_number}`;
}

/**
 * Vainqueur d'un match terminé : 1, 2, ou null (match nul / non joué / bye).
 * Un bye (un seul joueur) est gagné d'office par le joueur présent.
 */
export function matchWinner(m) {
  if (m.status !== 'Terminé') return null;
  const p1 = m.player1_id != null;
  const p2 = m.player2_id != null;
  if (p1 && !p2) return 1;
  if (p2 && !p1) return 2;
  if (m.player1_wins > m.player2_wins) return 1;
  if (m.player2_wins > m.player1_wins) return 2;
  return null; // nul
}

/** Vrai si le match terminé est un nul. */
export function isDraw(m) {
  return m.status === 'Terminé' && m.player1_id != null && m.player2_id != null && m.player1_wins === m.player2_wins;
}

/**
 * Liens du bracket : pour chaque match, le match où va son vainqueur, s'il est
 * dans l'ensemble affiché. Renvoie une Map<matchId, nextMatchId>.
 * Repli positionnel si next_match_id est absent : match i → match floor(i/2) du round suivant.
 */
export function buildLinks(cols) {
  const all = cols.flatMap((c) => c.matches);
  const ids = new Set(all.map((m) => m.id));
  const colOf = new Map(all.map((m) => [m.id, cols.findIndex((c) => c.matches.some((x) => x.id === m.id))]));
  const links = new Map();
  cols.forEach((col, ci) => {
    col.matches.forEach((m, i) => {
      let next = m.next_match_id != null && ids.has(m.next_match_id) ? m.next_match_id : null;
      if (next == null && ci + 1 < cols.length) {
        const target = cols[ci + 1].matches[Math.floor(i / 2)];
        if (target) next = target.id;
      }
      if (next != null) links.set(m.id, next);
    });
  });
  return links;
}
