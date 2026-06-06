import { Client, Account, Databases, ID, Query } from 'appwrite';

// ─── CONFIGURE THESE VALUES ────────────────────────────────────────────────
export const APPWRITE_ENDPOINT = 'https://cloud.appwrite.io/v1'; // or your self-hosted URL
export const APPWRITE_PROJECT_ID = 'YOUR_PROJECT_ID';
export const DATABASE_ID = 'YOUR_DATABASE_ID';
export const COLLECTIONS = {
  PLAYERS: 'players',
  MATCHES: 'matches',
  ROUNDS: 'rounds',
};
// ───────────────────────────────────────────────────────────────────────────

const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

export const account = new Account(client);
export const databases = new Databases(client);
export { ID, Query };
export default client;
