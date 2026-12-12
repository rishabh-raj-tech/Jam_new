import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import cors from 'cors';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Authoritative Founder metadata (matches frontend characters)
const FOUNDER_BY_LEVEL: Record<number, {
  id: string;
  name: string;
  attributes: { innovation: number; strategy: number; leadership: number };
}> = {
  1: { id: 'mark-zuckerberg', name: 'Mark Zuckerberg', attributes: { innovation: 84, strategy: 78, leadership: 74 } },
  2: { id: 'jeff-bezos', name: 'Jeff Bezos', attributes: { innovation: 86, strategy: 90, leadership: 82 } },
  3: { id: 'mukesh-ambani', name: 'Mukesh Ambani', attributes: { innovation: 85, strategy: 94, leadership: 89 } },
  4: { id: 'jensen-huang', name: 'Jensen Huang', attributes: { innovation: 96, strategy: 88, leadership: 91 } },
  5: { id: 'elon-musk', name: 'Elon Musk', attributes: { innovation: 98, strategy: 92, leadership: 95 } },
};

type CardRarity = 'COMMON' | 'NORMAL' | 'UNIQUE' | 'RARE' | 'LEGENDARY_GOLD' | null;

function computeCardRarity(levelReached: number, outcome: 'won' | 'lost'): CardRarity {
  if (outcome === 'won' && levelReached >= 5) return 'LEGENDARY_GOLD';
  if (levelReached <= 1) return null;
  if (levelReached === 2) return 'COMMON';
  if (levelReached === 3) return 'NORMAL';
  if (levelReached === 4) return 'UNIQUE';
  return 'RARE';
}

interface PlayerRecord {
  id: string;
  name: string;
  sessionId: string;
  avatarUrl: string | null;
  createdAt: string;
}

interface GameResultRecord {
  id: string;
  playerId: string | null;
  playerName: string;
  founderId: string;
  founderReached: string;
  levelReached: number;
  totalScore: number;
  villainsDefeated: number;
  successfulHits: number;
  outcome: 'won' | 'lost';
  cardRarity: CardRarity;
  attributes: { innovation: number; strategy: number; leadership: number };
  createdAt: string;
}

interface ChallengeRecord {
  id: string;
  resultId: string | null;
  challengerName: string;
  targetScore: number;
  levelReached: number;
  founderReached: string;
  cardRarity: CardRarity;
  createdAt: string;
}

interface WaitlistRecord {
  id: string;
  name: string;
  email: string;
  sourceResultId: string | null;
  createdAt: string;
}

interface LocalDbStore {
  players: PlayerRecord[];
  results: GameResultRecord[];
  challenges: ChallengeRecord[];
  waitlist: WaitlistRecord[];
}

const supabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

let supabase: SupabaseClient | null =
  supabaseUrl && supabaseServiceKey
    ? createClient(supabaseUrl, supabaseServiceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

function readLocalDb(): LocalDbStore {
  try {
    if (!fs.existsSync(DB_FILE)) {
      return { players: [], results: [], challenges: [], waitlist: [] };
    }
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalDbStore>;
    return {
      players: Array.isArray(parsed.players) ? parsed.players : [],
      results: Array.isArray(parsed.results) ? parsed.results : [],
      challenges: Array.isArray(parsed.challenges) ? parsed.challenges : [],
      waitlist: Array.isArray(parsed.waitlist) ? parsed.waitlist : [],
    };
  } catch {
    return { players: [], results: [], challenges: [], waitlist: [] };
  }
}

function writeLocalDb(store: LocalDbStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function isValidHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function startServer(): Promise<void> {
  if (supabase) {
    try {
      const { error } = await supabase.from('game_results').select('id').limit(1);
      if (error) {
        console.warn('Supabase schema not ready; falling back to local JSON storage.');
        supabase = null;
      }
    } catch {
      console.warn('Supabase unreachable; falling back to local JSON storage.');
      supabase = null;
    }
  }

  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (process.env.APP_URL) {
    try {
      allowedOrigins.push(new URL(process.env.APP_URL).origin);
    } catch {
      // Ignore invalid APP_URL placeholder
    }
  }

  app.use((req, res, next) => {
    const reqHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
    const middleware = cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        try {
          const originHost = new URL(origin).host;
          if (reqHost && originHost === reqHost) {
            return callback(null, true);
          }
        } catch {
          return callback(null, false);
        }
        if (allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        if (!IS_PROD && (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:'))) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    });
    middleware(req, res, next);
  });

  app.use(express.json({ limit: '256kb' }));

  // 1. Health Check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'lets-jam-api',
      storage: supabase ? 'supabase' : 'local-file',
      timestamp: new Date().toISOString(),
    });
  });

  // 2. Create Player
  app.post('/api/players', async (req: Request, res: Response) => {
    try {
      const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      if (!rawName || rawName.length > 50) {
        res.status(400).json({ error: 'Player name must be 1 to 50 characters.' });
        return;
      }

      const sessionId =
        typeof req.body?.sessionId === 'string' && req.body.sessionId.trim()
          ? req.body.sessionId.trim().slice(0, 80)
          : `sess_${crypto.randomBytes(6).toString('hex')}`;

      const avatarUrl = isValidHttpUrl(req.body?.avatarUrl) ? req.body.avatarUrl : null;
      const now = new Date().toISOString();

      if (supabase) {
        const { data, error } = await supabase
          .from('players')
          .insert({ name: rawName, session_id: sessionId, avatar_url: avatarUrl })
          .select()
          .single();

        if (error) {
          res.status(500).json({ error: 'Failed to create player record.' });
          return;
        }

        res.status(201).json({
          player: {
            id: data.id,
            name: data.name,
            sessionId: data.session_id,
            avatarUrl: data.avatar_url,
            createdAt: data.created_at,
          },
        });
        return;
      }

      const store = readLocalDb();
      const player: PlayerRecord = {
        id: crypto.randomUUID(),
        name: rawName,
        sessionId,
        avatarUrl,
        createdAt: now,
      };
      store.players.push(player);
      writeLocalDb(store);
      res.status(201).json({ player });
    } catch {
      res.status(500).json({ error: 'Unexpected server error while creating player.' });
    }
  });

  // 3. Save Game Result
  app.post('/api/results', async (req: Request, res: Response) => {
    try {
      const playerName = typeof req.body?.playerName === 'string' ? req.body.playerName.trim() : '';
      if (!playerName || playerName.length > 50) {
        res.status(400).json({ error: 'playerName must be 1 to 50 characters.' });
        return;
      }

      const levelReached = Number(req.body?.levelReached);
      if (!Number.isInteger(levelReached) || levelReached < 1 || levelReached > 5) {
        res.status(400).json({ error: 'levelReached must be an integer between 1 and 5.' });
        return;
      }

      const totalScore = Number(req.body?.totalScore);
      if (!Number.isInteger(totalScore) || totalScore < 0 || totalScore > 10000) {
        res.status(400).json({ error: 'totalScore must be an integer between 0 and 10000.' });
        return;
      }

      const villainsDefeated = Number(req.body?.villainsDefeated ?? 0);
      if (!Number.isInteger(villainsDefeated) || villainsDefeated < 0 || villainsDefeated > 5) {
        res.status(400).json({ error: 'villainsDefeated must be an integer between 0 and 5.' });
        return;
      }

      const successfulHits = Math.max(0, Math.min(9999, Math.floor(Number(req.body?.successfulHits ?? 0))));
      const outcome = req.body?.outcome === 'won' ? 'won' : req.body?.outcome === 'lost' ? 'lost' : null;
      if (!outcome) {
        res.status(400).json({ error: 'outcome must be "won" or "lost".' });
        return;
      }

      const playerId = typeof req.body?.playerId === 'string' && req.body.playerId.trim() ? req.body.playerId.trim() : null;
      const founder = FOUNDER_BY_LEVEL[levelReached] || FOUNDER_BY_LEVEL[1];
      const cardRarity = computeCardRarity(levelReached, outcome);
      const now = new Date().toISOString();

      if (supabase) {
        const { data, error } = await supabase
          .from('game_results')
          .insert({
            player_id: playerId,
            player_name: playerName,
            founder_id: founder.id,
            founder_reached: founder.name,
            level_reached: levelReached,
            total_score: totalScore,
            villains_defeated: villainsDefeated,
            successful_hits: successfulHits,
            outcome,
            card_rarity: cardRarity,
          })
          .select()
          .single();

        if (error) {
          res.status(500).json({ error: 'Failed to save game result.' });
          return;
        }

        res.status(201).json({
          result: {
            id: data.id,
            playerId: data.player_id,
            playerName: data.player_name,
            founderId: data.founder_id,
            founderReached: data.founder_reached,
            levelReached: data.level_reached,
            totalScore: data.total_score,
            villainsDefeated: data.villains_defeated,
            successfulHits: data.successful_hits,
            outcome: data.outcome,
            cardRarity: data.card_rarity,
            attributes: founder.attributes,
            createdAt: data.created_at,
          },
        });
        return;
      }

      const store = readLocalDb();
      const result: GameResultRecord = {
        id: crypto.randomUUID(),
        playerId,
        playerName,
        founderId: founder.id,
        founderReached: founder.name,
        levelReached,
        totalScore,
        villainsDefeated,
        successfulHits,
        outcome,
        cardRarity,
        attributes: founder.attributes,
        createdAt: now,
      };
      store.results.push(result);
      writeLocalDb(store);
      res.status(201).json({ result });
    } catch {
      res.status(500).json({ error: 'Unexpected server error while saving result.' });
    }
  });

  // 4. Get Result by ID
  app.get('/api/results/:id', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id) {
        res.status(400).json({ error: 'Missing result ID.' });
        return;
      }

      if (supabase) {
        const { data, error } = await supabase.from('game_results').select('*').eq('id', id).maybeSingle();
        if (error || !data) {
          res.status(404).json({ error: 'Result not found.' });
          return;
        }
        const founder = FOUNDER_BY_LEVEL[data.level_reached] || FOUNDER_BY_LEVEL[1];
        res.json({
          result: {
            id: data.id,
            playerId: data.player_id,
            playerName: data.player_name,
            founderId: data.founder_id,
            founderReached: data.founder_reached,
            levelReached: data.level_reached,
            totalScore: data.total_score,
            villainsDefeated: data.villains_defeated,
            successfulHits: data.successful_hits,
            outcome: data.outcome,
            cardRarity: data.card_rarity,
            attributes: founder.attributes,
            createdAt: data.created_at,
          },
        });
        return;
      }

      const store = readLocalDb();
      const found = store.results.find((r) => r.id === id);
      if (!found) {
        res.status(404).json({ error: 'Result not found.' });
        return;
      }
      res.json({ result: found });
    } catch {
      res.status(500).json({ error: 'Unexpected server error while fetching result.' });
    }
  });

  // 5. Create Challenge
  app.post('/api/challenges', async (req: Request, res: Response) => {
    try {
      const challengerName =
        typeof req.body?.challengerName === 'string' ? req.body.challengerName.trim() : '';
      if (!challengerName || challengerName.length > 50) {
        res.status(400).json({ error: 'challengerName must be 1 to 50 characters.' });
        return;
      }

      const targetScore = Number(req.body?.targetScore);
      if (!Number.isInteger(targetScore) || targetScore < 0 || targetScore > 10000) {
        res.status(400).json({ error: 'targetScore must be an integer between 0 and 10000.' });
        return;
      }

      const levelReached = Number(req.body?.levelReached ?? 1);
      if (!Number.isInteger(levelReached) || levelReached < 1 || levelReached > 5) {
        res.status(400).json({ error: 'levelReached must be between 1 and 5.' });
        return;
      }

      const founder = FOUNDER_BY_LEVEL[levelReached] || FOUNDER_BY_LEVEL[1];
      const founderReached =
        typeof req.body?.founderReached === 'string' && req.body.founderReached.trim()
          ? req.body.founderReached.trim().slice(0, 60)
          : founder.name;
      const cardRarity = typeof req.body?.cardRarity === 'string' ? (req.body.cardRarity as CardRarity) : null;
      const resultId = typeof req.body?.resultId === 'string' && req.body.resultId.trim() ? req.body.resultId.trim() : null;
      const now = new Date().toISOString();

      if (supabase) {
        const { data, error } = await supabase
          .from('challenges')
          .insert({
            result_id: resultId,
            challenger_name: challengerName,
            target_score: targetScore,
            level_reached: levelReached,
            founder_reached: founderReached,
            card_rarity: cardRarity,
          })
          .select()
          .single();

        if (error) {
          res.status(500).json({ error: 'Failed to create challenge.' });
          return;
        }

        res.status(201).json({
          challenge: {
            id: data.id,
            resultId: data.result_id,
            challengerName: data.challenger_name,
            targetScore: data.target_score,
            levelReached: data.level_reached,
            founderReached: data.founder_reached,
            cardRarity: data.card_rarity,
            createdAt: data.created_at,
          },
        });
        return;
      }

      const store = readLocalDb();
      const challenge: ChallengeRecord = {
        id: crypto.randomUUID(),
        resultId,
        challengerName,
        targetScore,
        levelReached,
        founderReached,
        cardRarity,
        createdAt: now,
      };
      store.challenges.push(challenge);
      writeLocalDb(store);
      res.status(201).json({ challenge });
    } catch {
      res.status(500).json({ error: 'Unexpected server error while creating challenge.' });
    }
  });

  // 6. Get Challenge by ID
  app.get('/api/challenges/:id', async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id) {
        res.status(400).json({ error: 'Missing challenge ID.' });
        return;
      }

      if (supabase) {
        const { data, error } = await supabase.from('challenges').select('*').eq('id', id).maybeSingle();
        if (error || !data) {
          res.status(404).json({ error: 'Challenge not found.' });
          return;
        }
        res.json({
          challenge: {
            id: data.id,
            resultId: data.result_id,
            challengerName: data.challenger_name,
            targetScore: data.target_score,
            levelReached: data.level_reached,
            founderReached: data.founder_reached,
            cardRarity: data.card_rarity,
            createdAt: data.created_at,
          },
        });
        return;
      }

      const store = readLocalDb();
      const found = store.challenges.find((c) => c.id === id);
      if (!found) {
        res.status(404).json({ error: 'Challenge not found.' });
        return;
      }
      res.json({ challenge: found });
    } catch {
      res.status(500).json({ error: 'Unexpected server error while fetching challenge.' });
    }
  });

  // 7. Join Waitlist
  app.post('/api/waitlist', async (req: Request, res: Response) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const sourceResultId =
        typeof req.body?.sourceResultId === 'string' && req.body.sourceResultId.trim()
          ? req.body.sourceResultId.trim()
          : null;

      if (!name || name.length > 80) {
        res.status(400).json({ error: 'Please enter a valid name (1–80 characters).' });
        return;
      }

      if (!email || !EMAIL_REGEX.test(email) || email.length > 160) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }

      if (supabase) {
        const { data: existing } = await supabase
          .from('waitlist')
          .select('id')
          .ilike('email', email)
          .maybeSingle();

        if (existing) {
          res.status(409).json({ error: 'This email is already on the Jammie waitlist.' });
          return;
        }

        const { data, error } = await supabase
          .from('waitlist')
          .insert({ name, email, source_result_id: sourceResultId })
          .select()
          .single();

        if (error) {
          if (error.code === '23505') {
            res.status(409).json({ error: 'This email is already on the Jammie waitlist.' });
            return;
          }
          res.status(500).json({ error: 'Failed to join waitlist.' });
          return;
        }

        res.status(201).json({
          entry: {
            id: data.id,
            name: data.name,
            email: data.email,
            createdAt: data.created_at,
          },
        });
        return;
      }

      const store = readLocalDb();
      if (store.waitlist.some((w) => w.email.toLowerCase() === email)) {
        res.status(409).json({ error: 'This email is already on the Jammie waitlist.' });
        return;
      }

      const entry: WaitlistRecord = {
        id: crypto.randomUUID(),
        name,
        email,
        sourceResultId,
        createdAt: new Date().toISOString(),
      };
      store.waitlist.push(entry);
      writeLocalDb(store);

      res.status(201).json({
        entry: {
          id: entry.id,
          name: entry.name,
          email: entry.email,
          createdAt: entry.createdAt,
        },
      });
    } catch {
      res.status(500).json({ error: 'Unexpected server error while joining waitlist.' });
    }
  });

  // 8. Leaderboard
  app.get('/api/leaderboard', async (_req: Request, res: Response) => {
    try {
      if (supabase) {
        const { data, error } = await supabase
          .from('game_results')
          .select('id, player_name, founder_reached, level_reached, total_score, outcome, card_rarity, created_at')
          .order('total_score', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(20);

        if (error) {
          res.status(500).json({ error: 'Failed to load leaderboard.' });
          return;
        }

        res.json({
          leaderboard: (data || []).map((row) => ({
            id: row.id,
            playerName: row.player_name,
            founderReached: row.founder_reached,
            levelReached: row.level_reached,
            totalScore: row.total_score,
            outcome: row.outcome,
            cardRarity: row.card_rarity,
            createdAt: row.created_at,
          })),
        });
        return;
      }

      const store = readLocalDb();
      const sorted = [...store.results]
        .sort((a, b) => b.totalScore - a.totalScore || b.createdAt.localeCompare(a.createdAt))
        .slice(0, 20)
        .map((row) => ({
          id: row.id,
          playerName: row.playerName,
          founderReached: row.founderReached,
          levelReached: row.levelReached,
          totalScore: row.totalScore,
          outcome: row.outcome,
          cardRarity: row.cardRarity,
          createdAt: row.createdAt,
        }));

      res.json({ leaderboard: sorted });
    } catch {
      res.status(500).json({ error: 'Unexpected server error while fetching leaderboard.' });
    }
  });

  // Mount Vite dev middleware or serve static production build
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Let's Jam server running at http://0.0.0.0:${PORT} (${supabase ? 'Supabase' : 'Local JSON fallback'})`);
  });
}

startServer();
