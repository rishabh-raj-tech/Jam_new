# LET'S JAM — Jammie.ai 2D Arcade Fighting Game

Five founders. Five villains. One ultimate jam.

A full-stack, mobile-and-desktop-ready 2D arcade fighting game built with React, Phaser 3, Tailwind CSS, Express, html2canvas, and Supabase (with automatic local JSON persistence fallback for instant local development).

## Project Structure

- `src/game/` — Phaser engine bootstrap & game configuration
- `src/scenes/` — Phaser 2D arena fighting scene (`FightScene.ts`)
- `src/characters/` — 5 founders, 5 villains, attributes, special attacks, and monochrome SVG portraits
- `src/components/` — Landing screen, responsive arena HUD/touch controls, Jam Jar level transitions, Power Card generator, Waitlist & Leaderboard
- `src/services/api.ts` — REST API client with `VITE_API_URL` support and offline local fallback adapter
- `src/styles/` — Centralized CSS design tokens (`tokens.css`)
- `server.ts` — Express REST API server + Vite dev / production static server
- `supabase/schema.sql` — PostgreSQL schema for Supabase
- `docs/API.md` — Full REST API contract

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` (optional for local dev; local JSON fallback works automatically):
   ```bash
   cp .env.example .env
   ```
3. Start the full-stack server on port 3000:
   ```bash
   npm run dev
   ```

## Local API Testing

```bash
curl http://localhost:3000/api/health
curl -X POST http://localhost:3000/api/players -H "Content-Type: application/json" -d '{"name":"Aditya"}'
curl http://localhost:3000/api/leaderboard
```

## Supabase Setup

1. Create a Supabase project and run `supabase/schema.sql` in the SQL Editor.
2. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in your server environment (never prefix with `VITE_`).

## Render Deployment

- **Build Command**: `npm install && npm run build`
- **Start Command**: `npm start`
- **Environment Variables**: `NODE_ENV=production`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CORS_ORIGIN`
