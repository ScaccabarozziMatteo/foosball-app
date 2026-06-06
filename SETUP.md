# ⚽ FoosTracker — Setup Guide

## 1. Appwrite Project Setup

### Create Project
1. Go to https://cloud.appwrite.io (or your self-hosted instance)
2. Create a new project — copy the **Project ID**
3. Go to **Settings → Platforms** → Add **Web** platform with your domain (e.g. `localhost` for dev)

---

## 2. Database Schema

Create a **Database** and copy the **Database ID**.
Then create these 3 Collections:

---

### Collection: `players`
| Attribute     | Type    | Required | Default |
|---------------|---------|----------|---------|
| `name`        | String  | ✅       | —       |
| `wins`        | Integer | ✅       | 0       |
| `losses`      | Integer | ✅       | 0       |
| `goals_scored`    | Integer | ✅   | 0       |
| `goals_conceded`  | Integer | ✅   | 0       |

**Permissions:** Any (read) · Users (create, update, delete)

---

### Collection: `rounds`
| Attribute  | Type   | Required | Default   |
|------------|--------|----------|-----------|
| `name`     | String | ✅       | —         |
| `status`   | String | ✅       | `ongoing` |

**Indexes:** none required

**Permissions:** Any (read) · Users (create, update, delete)

---

### Collection: `matches`
| Attribute         | Type    | Required | Notes                  |
|-------------------|---------|----------|------------------------|
| `round_id`        | String  | ✅       | ID of the round        |
| `team1_player1`   | String  | ✅       | Player document ID     |
| `team1_player2`   | String  | ❌       | Optional (2v2)         |
| `team2_player1`   | String  | ✅       | Player document ID     |
| `team2_player2`   | String  | ❌       | Optional (2v2)         |
| `score1`          | Integer | ❌       | null = pending         |
| `score2`          | Integer | ❌       | null = pending         |
| `status`          | String  | ✅       | `pending` / `completed`|

**Indexes:**
- `round_id` (key) — for filtering by round

**Permissions:** Any (read) · Users (create, update, delete)

---

## 3. Auth Setup

In Appwrite → **Auth**:
- Make sure **Email/Password** is enabled
- Create your admin user manually via **Users** tab in Appwrite Console
- (Optional) Disable public sign-up so only you can access admin

---

## 4. Configure the App

Edit `src/lib/appwrite.js`:

```js
export const APPWRITE_ENDPOINT = 'https://cloud.appwrite.io/v1';
export const APPWRITE_PROJECT_ID = 'YOUR_PROJECT_ID';   // ← paste here
export const DATABASE_ID        = 'YOUR_DATABASE_ID';   // ← paste here
export const COLLECTIONS = {
  PLAYERS: 'players',   // ← use the actual collection ID from Appwrite
  MATCHES: 'matches',
  ROUNDS:  'rounds',
};
```

> **Tip:** Collection IDs in Appwrite are set when you create the collection.
> You can use custom IDs like `players`, `matches`, `rounds` for clarity.

---

## 5. Local Development

```bash
npm install
npm run dev
```

Open http://localhost:5173

---

## 6. Deploy to Appwrite Hosting

```bash
npm run build
```

Then in Appwrite Console → **Hosting** → Deploy static site from `dist/` folder.

Or use the Appwrite CLI:
```bash
npm install -g appwrite-cli
appwrite login
appwrite deploy site --path dist
```

---

## 7. App Structure

```
src/
├── lib/
│   ├── appwrite.js     ← Appwrite client config
│   └── db.js           ← All DB queries (players, rounds, matches)
├── hooks/
│   └── useAuth.jsx     ← Auth context + hook
├── components/
│   └── Navbar.jsx      ← Navigation bar
├── pages/
│   ├── HomePage.jsx    ← Public leaderboard
│   ├── RoundsPage.jsx  ← Public rounds browser
│   ├── LoginPage.jsx   ← Admin login
│   └── AdminPage.jsx   ← CRUD for players, rounds, matches
├── index.css           ← Global retro styles
└── App.jsx             ← Router + providers
```

---

## 8. Features

### Public pages
- **/** — Live leaderboard with win/loss/goals stats & point ranking
- **/rounds** — Browse all rounds, filter by round, see match results

### Admin (auth-protected)
- **/admin → Players** — Add/delete players
- **/admin → Rounds** — Create rounds, open/close them
  - Add matches to each round (1v1 or 2v2)
  - Edit scores (leave blank for "pending")
  - Delete matches
