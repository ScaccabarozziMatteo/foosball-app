import { Client, Account, Databases, ID, Query } from 'appwrite';

// ─── CONFIGURE THESE VALUES ────────────────────────────────────────────────
export const APPWRITE_ENDPOINT   = 'https://fra.cloud.appwrite.io/v1';
export const APPWRITE_PROJECT_ID = '6a24346b001fa03fd024';
export const DATABASE_ID         = '6a2436140025107445cb';
export const COLLECTIONS = {
  PLAYERS: 'players',
  TEAMS: 'teams',
  MATCHES: 'matches',   // stores bracket matches — add round_number (Integer) and match_index (Integer) attributes
  ROUNDS:  'rounds',    // stores tournaments — add team_count (Integer) attribute
};
// ───────────────────────────────────────────────────────────────────────────

const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

export const account   = new Account(client);
export const databases = new Databases(client);
export { ID, Query };
export default client;
