import test from 'node:test';
import assert from 'node:assert/strict';
import { isBracketRound, bracketKind, splitBrackets, bracketRoundLabel, matchWinner, isDraw, buildLinks } from './bracket.js';

/* Fixture : 8 joueurs, simple élimination (Playoff Top 8 → Demies → Finale),
 * plus un round suisse qui ne doit PAS faire partie du bracket. */
const rounds = [
  { id: 10, round_number: 1, status: 'Terminé' }, // round suisse
  { id: 11, round_number: 2, status: 'Playoff - Top 8' },
  { id: 12, round_number: 3, status: 'Winners - Demi-finales' },
  { id: 13, round_number: 4, status: 'Winners - Finale' },
];
const matches = [
  { id: 100, round_id: 10, player1_id: 1, player2_id: 2, player1_wins: 2, player2_wins: 1, draws: 0, status: 'Terminé', next_match_id: null },
  { id: 1, round_id: 11, player1_id: 1, player2_id: 8, player1_wins: 2, player2_wins: 1, draws: 0, status: 'Terminé', next_match_id: 5 },
  { id: 2, round_id: 11, player1_id: 3, player2_id: null, player1_wins: 0, player2_wins: 0, draws: 0, status: 'Terminé', next_match_id: 5 }, // bye
  { id: 3, round_id: 11, player1_id: 4, player2_id: 5, player1_wins: 1, player2_wins: 1, draws: 1, status: 'Terminé', next_match_id: 6 }, // nul
  { id: 4, round_id: 11, player1_id: 6, player2_id: 7, player1_wins: 0, player2_wins: 0, draws: 0, status: 'En cours', next_match_id: 6 },
  { id: 5, round_id: 12, player1_id: 1, player2_id: 3, player1_wins: 0, player2_wins: 0, draws: 0, status: 'En cours', next_match_id: 7 },
  { id: 6, round_id: 12, player1_id: null, player2_id: null, player1_wins: 0, player2_wins: 0, draws: 0, status: 'À venir', next_match_id: 7 },
  { id: 7, round_id: 13, player1_id: null, player2_id: null, player1_wins: 0, player2_wins: 0, draws: 0, status: 'À venir', next_match_id: null },
];

test('isBracketRound / bracketKind', () => {
  assert.equal(isBracketRound({ status: 'Playoff - Top 8' }), true);
  assert.equal(isBracketRound({ status: 'Winners - Finale' }), true);
  assert.equal(isBracketRound({ status: 'Losers - R1' }), true);
  assert.equal(isBracketRound({ status: 'Grande finale' }), true);
  assert.equal(isBracketRound({ status: 'Terminé' }), false);
  assert.equal(bracketKind({ status: 'Winners - Top 8' }), 'winners');
  assert.equal(bracketKind({ status: 'Losers - R2' }), 'losers');
  assert.equal(bracketKind({ status: 'Grande finale' }), 'finale');
});

test('splitBrackets : le round suisse est exclu, les colonnes sont triées', () => {
  const { winners, losers, finale } = splitBrackets(rounds, matches);
  assert.equal(winners.length, 3);
  assert.deepEqual(winners.map((c) => c.round.id), [11, 12, 13]);
  assert.deepEqual(winners[0].matches.map((m) => m.id), [1, 2, 3, 4]);
  assert.equal(losers.length, 0);
  assert.equal(finale.length, 0);
});

test('bracketRoundLabel retire le préfixe Winners/Losers', () => {
  assert.equal(bracketRoundLabel({ status: 'Winners - Demi-finales' }), 'Demi-finales');
  assert.equal(bracketRoundLabel({ status: 'Playoff - Top 8' }), 'Playoff - Top 8');
});

test('matchWinner : victoire, bye, nul, non joué', () => {
  assert.equal(matchWinner(matches[1]), 1); // 2-1
  assert.equal(matchWinner(matches[2]), 1); // bye
  assert.equal(matchWinner(matches[3]), null); // 1-1 nul
  assert.equal(matchWinner(matches[4]), null); // en cours
  assert.equal(isDraw(matches[3]), true);
  assert.equal(isDraw(matches[1]), false);
});

test('buildLinks : via next_match_id, puis repli positionnel', () => {
  const { winners } = splitBrackets(rounds, matches);
  const links = buildLinks(winners);
  assert.equal(links.get(1), 5);
  assert.equal(links.get(2), 5);
  assert.equal(links.get(3), 6);
  assert.equal(links.get(4), 6);
  assert.equal(links.get(5), 7);
  assert.equal(links.get(6), 7);
  assert.equal(links.has(7), false);

  // Sans next_match_id : repli positionnel i -> floor(i/2)
  const noLinks = matches.map((m) => ({ ...m, next_match_id: null }));
  const { winners: w2 } = splitBrackets(rounds, noLinks);
  const links2 = buildLinks(w2);
  assert.equal(links2.get(1), 5);
  assert.equal(links2.get(2), 5);
  assert.equal(links2.get(3), 6);
  assert.equal(links2.get(4), 6);
});
