# ⚽ FoosTracker — Setup Guide

## 1. Appwrite Project Setup

1. Go to https://cloud.appwrite.io (or your self-hosted URL)
2. Create a new project → copy the **Project ID**
3. Settings → Platforms → Add **Web** platform with your domain (`localhost` for dev, your real domain for prod)

---

## 2. Database Schema

Create a **Database** → copy its **Database ID**.
Then create these 3 Collections:

---

### Collection ID: `players`
| Attribute        | Type    | Required | Default |
|------------------|---------|----------|---------|
| `name`           | String  | ✅       | —       |
| `wins`           | Integer | ✅       | 0       |
| `losses`         | Integer | ✅       | 0       |
| `goals_scored`   | Integer | ✅       | 0       |
| `goals_conceded` | Integer | ✅       | 0       |

**Permissions:** Any (read) · Users (create, update, delete)

---

### Collection ID: `rounds`  ← stores tournaments
| Attribute    | Type    | Required | Notes                    |
|--------------|---------|----------|--------------------------|
| `name`       | String  | ✅       | e.g. "Spring Cup 2025"   |
| `status`     | String  | ✅       | `ongoing` or `completed` |
| `team_count` | Integer | ✅       | Must be power of 2: 4/8/16 |

**Permissions:** Any (read) · Users (create, update, delete)

---

### Collection ID: `matches`  ← stores bracket match slots
| Attribute         | Type    | Required | Notes                           |
|-------------------|---------|----------|---------------------------------|
| `round_id`        | String  | ✅       | Tournament document ID          |
| `round_number`    | Integer | ✅       | 1=Final, 2=Semis, 3=QF, 4=R16  |
| `match_index`     | Integer | ✅       | Position within round (0-based) |
| `team1_player1`   | String  | ❌       | Player doc ID (null = TBD)      |
| `team1_player2`   | String  | ❌       | Optional second player          |
| `team2_player1`   | String  | ❌       | Player doc ID (null = TBD)      |
| `team2_player2`   | String  | ❌       | Optional second player          |
| `score1`          | Integer | ❌       | null = match not played yet     |
| `score2`          | Integer | ❌       | null = match not played yet     |
| `status`          | String  | ✅       | `pending` or `completed`        |

**Indexes:**
- `round_id` (key) — for filtering matches by tournament
- `match_index` (key) — for ordering

**Permissions:** Any (read) · Users (create, update, delete)

---

## 3. Auth Setup

- Appwrite → **Auth** → enable **Email/Password**
- Create your admin user manually via **Users** tab in Appwrite Console
- Optionally disable public sign-up (so only you can log in)

---

## 4. Configure the App

Edit `src/lib/appwrite.js`:

```js
export const APPWRITE_PROJECT_ID = 'paste-your-project-id';
export const DATABASE_ID         = 'paste-your-database-id';
export const COLLECTIONS = {
  PLAYERS: 'players',  // must match collection IDs you created
  MATCHES: 'matches',
  ROUNDS:  'rounds',
};
```

---

## 5. Run Locally

```bash
npm install
npm run dev
# → http://localhost:5173
```

---

## 6. Deploy

```bash
npm run build
# upload dist/ to Appwrite Hosting, Netlify, Vercel, etc.
```

---

## 7. How the bracket works

1. **Create a tournament** in Admin → pick team count (4, 8, or 16 teams)
   - All bracket slots are auto-created as empty matches
2. **Edit match slots** from outermost round inward:
   - Set the two teams (pairs of players) for each match
   - Set the score → save
   - **Winner auto-advances** to the next round slot
3. The public **Rounds** page shows the full SVG bracket with connectors

---

## 8. App Pages

| URL        | Access | Description                          |
|------------|--------|--------------------------------------|
| `/`        | Public | Live leaderboard with points & stats |
| `/rounds`  | Public | Tournament bracket viewer            |
| `/login`   | Public | Admin login                          |
| `/admin`   | Auth   | Manage players, tournaments, matches |
