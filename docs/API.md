# LET'S JAM — REST API Contract (`docs/API.md`)

Base URL configuration:
- Frontend reads `VITE_API_URL` (e.g. `https://lets-jam-api.onrender.com`). If unset/empty, it defaults to same-origin `/api`.
- CORS: Configured via server environment variable `CORS_ORIGIN` (comma-separated allowed origins, e.g. `https://lets-jam.vercel.app,http://localhost:3000`).

---

## Card Rarity Rules (Server-Authoritative)
- Lost at Level 1 → `null` (No Power Card)
- Lost at Level 2 → `"COMMON"`
- Lost at Level 3 → `"NORMAL"`
- Lost at Level 4 → `"UNIQUE"`
- Lost at Level 5 → `"RARE"`
- Won Level 5 → `"LEGENDARY_GOLD"`

Maximum allowed `totalScore` is `10000`.

---

## Endpoints

### 1. `GET /api/health`
Returns service health and active persistence backend (`supabase` or `local-file`).

**Response (`200 OK`)**
```json
{
  "ok": true,
  "service": "lets-jam-api",
  "storage": "local-file",
  "timestamp": "2026-12-12T12:00:00.000Z"
}
```

---

### 2. `POST /api/players`
Creates or registers a guest player session.

**Request Body**
```json
{
  "name": "Aditya",
  "sessionId": "sess_9f2k1x",
  "avatarUrl": null
}
```
Required fields: `name` (1–50 characters). Optional: `sessionId`, `avatarUrl` (`http(s):` URL).

**Response (`201 Created`)**
```json
{
  "player": {
    "id": "b6a7c8d9-1234-4abc-9def-0123456789ab",
    "name": "Aditya",
    "sessionId": "sess_9f2k1x",
    "avatarUrl": null,
    "createdAt": "2026-12-12T12:00:00.000Z"
  }
}
```

---

### 3. `POST /api/results`
Saves a completed or failed game run and computes the authoritative card rarity and power card metadata.

**Request Body**
```json
{
  "playerId": "b6a7c8d9-1234-4abc-9def-0123456789ab",
  "playerName": "Aditya",
  "levelReached": 5,
  "totalScore": 9450,
  "villainsDefeated": 5,
  "successfulHits": 48,
  "outcome": "won"
}
```
Required fields: `playerName`, `levelReached` (`1..5`), `totalScore` (`0..10000`), `villainsDefeated` (`0..5`), `outcome` (`"won"` | `"lost"`).

**Response (`201 Created`)**
```json
{
  "result": {
    "id": "e1f2a3b4-5678-4cde-9012-abcdef123456",
    "playerId": "b6a7c8d9-1234-4abc-9def-0123456789ab",
    "playerName": "Aditya",
    "founderId": "elon-musk",
    "founderReached": "Elon Musk",
    "levelReached": 5,
    "totalScore": 9450,
    "villainsDefeated": 5,
    "successfulHits": 48,
    "outcome": "won",
    "cardRarity": "LEGENDARY_GOLD",
    "attributes": {
      "innovation": 98,
      "strategy": 92,
      "leadership": 95
    },
    "createdAt": "2026-12-12T12:05:00.000Z"
  }
}
```

**Error (`400 Bad Request`)**
```json
{
  "error": "totalScore must be an integer between 0 and 10000"
}
```

---

### 4. `GET /api/results/:id`
Retrieves a saved game result and its Power Card data.

**Response (`200 OK`)**
```json
{
  "result": {
    "id": "e1f2a3b4-5678-4cde-9012-abcdef123456",
    "playerName": "Aditya",
    "founderId": "elon-musk",
    "founderReached": "Elon Musk",
    "levelReached": 5,
    "totalScore": 9450,
    "villainsDefeated": 5,
    "successfulHits": 48,
    "outcome": "won",
    "cardRarity": "LEGENDARY_GOLD",
    "attributes": {
      "innovation": 98,
      "strategy": 92,
      "leadership": 95
    },
    "createdAt": "2026-12-12T12:05:00.000Z"
  }
}
```

---

### 5. `POST /api/challenges`
Creates a shareable challenge link for a friend to beat the player's score.

**Request Body**
```json
{
  "resultId": "e1f2a3b4-5678-4cde-9012-abcdef123456",
  "challengerName": "Aditya",
  "targetScore": 9450,
  "levelReached": 5,
  "founderReached": "Elon Musk",
  "cardRarity": "LEGENDARY_GOLD"
}
```
Required fields: `challengerName`, `targetScore` (`0..10000`), `levelReached` (`1..5`).

**Response (`201 Created`)**
```json
{
  "challenge": {
    "id": "c7d8e9f0-1122-4334-8556-6677889900aa",
    "resultId": "e1f2a3b4-5678-4cde-9012-abcdef123456",
    "challengerName": "Aditya",
    "targetScore": 9450,
    "levelReached": 5,
    "founderReached": "Elon Musk",
    "cardRarity": "LEGENDARY_GOLD",
    "createdAt": "2026-12-12T12:06:00.000Z"
  }
}
```

---

### 6. `GET /api/challenges/:id`
Retrieves challenge metadata when a friend opens `/?challenge=<id>`.

**Response (`200 OK`)**
```json
{
  "challenge": {
    "id": "c7d8e9f0-1122-4334-8556-6677889900aa",
    "challengerName": "Aditya",
    "targetScore": 9450,
    "levelReached": 5,
    "founderReached": "Elon Musk",
    "cardRarity": "LEGENDARY_GOLD",
    "createdAt": "2026-12-12T12:06:00.000Z"
  }
}
```

---

### 7. `POST /api/waitlist`
Registers a player on the Jammie.ai waitlist.

**Request Body**
```json
{
  "name": "Aditya",
  "email": "aditya@example.com",
  "sourceResultId": "e1f2a3b4-5678-4cde-9012-abcdef123456"
}
```
Required fields: `name`, `email` (valid email format).

**Response (`201 Created`)**
```json
{
  "entry": {
    "id": "w1a2b3c4-9988-4776-b554-33221100ffee",
    "name": "Aditya",
    "email": "aditya@example.com",
    "createdAt": "2026-12-12T12:07:00.000Z"
  }
}
```

**Error (`409 Conflict`)**
```json
{
  "error": "This email is already on the Jammie waitlist."
}
```

---

### 8. `GET /api/leaderboard`
Returns top scores ordered by `totalScore` descending.

**Response (`200 OK`)**
```json
{
  "leaderboard": [
    {
      "id": "e1f2a3b4-5678-4cde-9012-abcdef123456",
      "playerName": "Aditya",
      "founderReached": "Elon Musk",
      "levelReached": 5,
      "totalScore": 9450,
      "outcome": "won",
      "cardRarity": "LEGENDARY_GOLD",
      "createdAt": "2026-12-12T12:05:00.000Z"
    }
  ]
}
```
