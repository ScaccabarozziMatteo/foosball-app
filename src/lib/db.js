import { databases, ID, Query, DATABASE_ID, COLLECTIONS } from './appwrite';

// ─── PLAYERS ────────────────────────────────────────────────────────────────
export async function getPlayers() {
  const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.PLAYERS, [
    Query.orderAsc('name'),
    Query.limit(100),
  ]);
  return res.documents;
}

export async function createPlayer(name) {
  return databases.createDocument(DATABASE_ID, COLLECTIONS.PLAYERS, ID.unique(), {
    name,
    wins: 0,
    losses: 0,
    goals_scored: 0,
    goals_conceded: 0,
  });
}

export async function updatePlayer(id, data) {
  return databases.updateDocument(DATABASE_ID, COLLECTIONS.PLAYERS, id, data);
}

export async function deletePlayer(id) {
  return databases.deleteDocument(DATABASE_ID, COLLECTIONS.PLAYERS, id);
}

// ─── TOURNAMENTS ─────────────────────────────────────────────────────────────
// A "tournament" is a bracket event. It contains bracket_matches (not plain matches).
// Stored in the ROUNDS collection with type = 'tournament' | 'league'
export async function getTournaments() {
  const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.ROUNDS, [
    Query.orderDesc('$createdAt'),
    Query.limit(50),
  ]);
  return res.documents;
}

export async function createTournament(name, teamCount) {
  // teamCount must be power of 2: 4, 8, 16
  return databases.createDocument(DATABASE_ID, COLLECTIONS.ROUNDS, ID.unique(), {
    name,
    status: 'ongoing',
    team_count: teamCount,
  });
}

export async function updateTournament(id, data) {
  return databases.updateDocument(DATABASE_ID, COLLECTIONS.ROUNDS, id, data);
}

export async function deleteTournament(id) {
  return databases.deleteDocument(DATABASE_ID, COLLECTIONS.ROUNDS, id);
}

// ─── BRACKET MATCHES ─────────────────────────────────────────────────────────
// Each bracket match has:
//   tournament_id, round_number (1=final, 2=semis, 3=quarters…),
//   match_index (position in the round, 0-based),
//   team1_player1, team1_player2, team2_player1, team2_player2 (player IDs or null = TBD)
//   score1, score2, status ('pending'|'completed')
export async function getBracketMatches(tournamentId) {
  const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.MATCHES, [
    Query.equal('round_id', tournamentId),
    Query.orderAsc('match_index'),
    Query.limit(200),
  ]);
  return res.documents;
}

export async function createBracketMatch({ tournamentId, roundNumber, matchIndex, team1 = [], team2 = [] }) {
  return databases.createDocument(DATABASE_ID, COLLECTIONS.MATCHES, ID.unique(), {
    round_id: tournamentId,
    round_number: roundNumber,
    match_index: matchIndex,
    team1_player1: team1[0] || null,
    team1_player2: team1[1] || null,
    team2_player1: team2[0] || null,
    team2_player2: team2[1] || null,
    score1: null,
    score2: null,
    status: 'pending',
  });
}

export async function updateBracketMatch(id, data) {
  return databases.updateDocument(DATABASE_ID, COLLECTIONS.MATCHES, id, data);
}

export async function deleteBracketMatch(id) {
  return databases.deleteDocument(DATABASE_ID, COLLECTIONS.MATCHES, id);
}

// ─── Legacy helpers (leaderboard still uses these) ──────────────────────────
export async function getRounds() { return getTournaments(); }

export async function getAllMatches() {
  const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.MATCHES, [
    Query.orderDesc('$createdAt'),
    Query.limit(200),
  ]);
  return res.documents;
}

export async function getMatchesByRound(roundId) {
  return getBracketMatches(roundId);
}

// ─── Bracket logic helpers (pure JS, no DB) ──────────────────────────────────

// Given teamCount (power of 2), returns total rounds count
// e.g. 8 teams → 3 rounds (QF, SF, F)
export function totalRounds(teamCount) {
  return Math.log2(teamCount);
}

// Round label: roundNumber 1 = Final, 2 = Semis, 3 = Quarters, 4 = R16, etc.
export function roundLabel(roundNumber, totalRoundsCount) {
  if (roundNumber === 1) return 'FINAL';
  if (roundNumber === 2) return 'SEMI-FINALS';
  if (roundNumber === 3) return 'QUARTER-FINALS';
  return `ROUND OF ${Math.pow(2, roundNumber)}`;
}

// Organise flat match list into rounds: { [roundNumber]: match[] }
export function organiseBracket(matches, teamCount) {
  const numRounds = totalRounds(teamCount);
  const rounds = {};
  for (let r = numRounds; r >= 1; r--) {
    const matchesInRound = Math.pow(2, r - 1);
    rounds[r] = Array(matchesInRound).fill(null);
  }
  matches.forEach(m => {
    const r = m.round_number;
    const idx = m.match_index;
    if (rounds[r]) rounds[r][idx] = m;
  });
  return rounds;
}

// Determine the winner team players of a completed match
export function matchWinner(match) {
  if (!match || match.status !== 'completed') return null;
  if (match.score1 > match.score2) {
    return { p1: match.team1_player1, p2: match.team1_player2 };
  } else if (match.score2 > match.score1) {
    return { p1: match.team2_player1, p2: match.team2_player2 };
  }
  return null; // draw — shouldn't happen in elimination
}
