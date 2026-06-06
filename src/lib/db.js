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

// ─── ROUNDS ─────────────────────────────────────────────────────────────────
export async function getRounds() {
  const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.ROUNDS, [
    Query.orderDesc('$createdAt'),
    Query.limit(50),
  ]);
  return res.documents;
}

export async function createRound(name) {
  return databases.createDocument(DATABASE_ID, COLLECTIONS.ROUNDS, ID.unique(), {
    name,
    status: 'ongoing', // 'ongoing' | 'completed'
  });
}

export async function updateRound(id, data) {
  return databases.updateDocument(DATABASE_ID, COLLECTIONS.ROUNDS, id, data);
}

export async function deleteRound(id) {
  return databases.deleteDocument(DATABASE_ID, COLLECTIONS.ROUNDS, id);
}

// ─── MATCHES ────────────────────────────────────────────────────────────────
export async function getMatchesByRound(roundId) {
  const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.MATCHES, [
    Query.equal('round_id', roundId),
    Query.orderDesc('$createdAt'),
    Query.limit(100),
  ]);
  return res.documents;
}

export async function getAllMatches() {
  const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.MATCHES, [
    Query.orderDesc('$createdAt'),
    Query.limit(200),
  ]);
  return res.documents;
}

export async function createMatch({ roundId, team1Players, team2Players, score1 = null, score2 = null }) {
  return databases.createDocument(DATABASE_ID, COLLECTIONS.MATCHES, ID.unique(), {
    round_id: roundId,
    team1_player1: team1Players[0] || null,
    team1_player2: team1Players[1] || null,
    team2_player1: team2Players[0] || null,
    team2_player2: team2Players[1] || null,
    score1: score1,
    score2: score2,
    status: score1 !== null && score2 !== null ? 'completed' : 'pending',
  });
}

export async function updateMatch(id, data) {
  return databases.updateDocument(DATABASE_ID, COLLECTIONS.MATCHES, id, data);
}

export async function deleteMatch(id) {
  return databases.deleteDocument(DATABASE_ID, COLLECTIONS.MATCHES, id);
}
