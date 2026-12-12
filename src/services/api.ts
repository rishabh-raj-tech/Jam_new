import { getLevelConfig, getRarityForOutcome, type CardRarity } from '../characters/roster';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export interface ApiPlayer {
  id: string;
  name: string;
  sessionId: string;
  avatarUrl: string | null;
  createdAt: string;
}

export interface ApiResult {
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
  cardRarity: CardRarity | null;
  attributes: {
    innovation: number;
    strategy: number;
    leadership: number;
  };
  createdAt: string;
}

export interface ApiChallenge {
  id: string;
  resultId: string | null;
  challengerName: string;
  targetScore: number;
  levelReached: number;
  founderReached: string;
  cardRarity: CardRarity | null;
  createdAt: string;
}

export interface ApiLeaderboardRow {
  id: string;
  playerName: string;
  founderReached: string;
  levelReached: number;
  totalScore: number;
  outcome: 'won' | 'lost';
  cardRarity: CardRarity | null;
  createdAt: string;
}

const LOCAL_STORE_KEY = 'lets_jam_offline_adapter_v1';

interface LocalStoreState {
  players: ApiPlayer[];
  results: ApiResult[];
  challenges: ApiChallenge[];
  waitlist: Array<{ id: string; name: string; email: string; createdAt: string }>;
}

function readLocalStore(): LocalStoreState {
  try {
    const raw = localStorage.getItem(LOCAL_STORE_KEY);
    if (!raw) return { players: [], results: [], challenges: [], waitlist: [] };
    const parsed = JSON.parse(raw) as Partial<LocalStoreState>;
    return {
      players: parsed.players || [],
      results: parsed.results || [],
      challenges: parsed.challenges || [],
      waitlist: parsed.waitlist || [],
    };
  } catch {
    return { players: [], results: [], challenges: [], waitlist: [] };
  }
}

function writeLocalStore(next: LocalStoreState): void {
  try {
    localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

function generateLocalId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `loc_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<{ data: T | null; status: number; errorMessage?: string; networkFailed?: boolean }> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
    });
    const body = (await res.json().catch(() => ({}))) as { error?: string } & T;
    if (!res.ok) {
      return { data: null, status: res.status, errorMessage: body.error || `Request failed (${res.status})` };
    }
    return { data: body, status: res.status };
  } catch {
    return { data: null, status: 0, networkFailed: true, errorMessage: 'Backend unreachable' };
  }
}

export const jamApi = {
  async createPlayer(name: string): Promise<{ player: ApiPlayer; fromMock: boolean }> {
    const cleanName = name.trim().slice(0, 50) || 'Jammer';
    const sessionId = `sess_${Math.random().toString(36).slice(2, 10)}`;

    const res = await requestJson<{ player: ApiPlayer }>('/api/players', {
      method: 'POST',
      body: JSON.stringify({ name: cleanName, sessionId }),
    });
    if (res.data?.player) {
      return { player: res.data.player, fromMock: false };
    }

    // Separated local fallback adapter
    const store = readLocalStore();
    const player: ApiPlayer = {
      id: generateLocalId(),
      name: cleanName,
      sessionId,
      avatarUrl: null,
      createdAt: new Date().toISOString(),
    };
    store.players.push(player);
    writeLocalStore(store);
    return { player, fromMock: true };
  },

  async saveResult(payload: {
    playerId: string | null;
    playerName: string;
    levelReached: number;
    totalScore: number;
    villainsDefeated: number;
    successfulHits: number;
    outcome: 'won' | 'lost';
  }): Promise<{ result: ApiResult; fromMock: boolean }> {
    const res = await requestJson<{ result: ApiResult }>('/api/results', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.data?.result) {
      return { result: res.data.result, fromMock: false };
    }

    const levelCfg = getLevelConfig(payload.levelReached);
    const store = readLocalStore();
    const result: ApiResult = {
      id: generateLocalId(),
      playerId: payload.playerId,
      playerName: payload.playerName,
      founderId: levelCfg.founder.id,
      founderReached: levelCfg.founder.name,
      levelReached: payload.levelReached,
      totalScore: Math.min(10000, Math.max(0, Math.round(payload.totalScore))),
      villainsDefeated: payload.villainsDefeated,
      successfulHits: payload.successfulHits,
      outcome: payload.outcome,
      cardRarity: getRarityForOutcome(payload.levelReached, payload.outcome),
      attributes: levelCfg.founder.attributes,
      createdAt: new Date().toISOString(),
    };
    store.results.push(result);
    writeLocalStore(store);
    return { result, fromMock: true };
  },

  async getResult(id: string): Promise<ApiResult | null> {
    const res = await requestJson<{ result: ApiResult }>(`/api/results/${encodeURIComponent(id)}`);
    if (res.data?.result) return res.data.result;
    const store = readLocalStore();
    return store.results.find((r) => r.id === id) || null;
  },

  async createChallenge(payload: {
    resultId: string | null;
    challengerName: string;
    targetScore: number;
    levelReached: number;
    founderReached: string;
    cardRarity: CardRarity | null;
  }): Promise<{ challenge: ApiChallenge; fromMock: boolean }> {
    const res = await requestJson<{ challenge: ApiChallenge }>('/api/challenges', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.data?.challenge) {
      return { challenge: res.data.challenge, fromMock: false };
    }

    const store = readLocalStore();
    const challenge: ApiChallenge = {
      id: generateLocalId(),
      resultId: payload.resultId,
      challengerName: payload.challengerName,
      targetScore: payload.targetScore,
      levelReached: payload.levelReached,
      founderReached: payload.founderReached,
      cardRarity: payload.cardRarity,
      createdAt: new Date().toISOString(),
    };
    store.challenges.push(challenge);
    writeLocalStore(store);
    return { challenge, fromMock: true };
  },

  async getChallenge(id: string): Promise<ApiChallenge | null> {
    const res = await requestJson<{ challenge: ApiChallenge }>(`/api/challenges/${encodeURIComponent(id)}`);
    if (res.data?.challenge) return res.data.challenge;
    const store = readLocalStore();
    return store.challenges.find((c) => c.id === id) || null;
  },

  async joinWaitlist(payload: {
    name: string;
    email: string;
    sourceResultId?: string | null;
  }): Promise<{ ok: boolean; message: string }> {
    const res = await requestJson<{ entry: { id: string } }>('/api/waitlist', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.data?.entry) {
      return { ok: true, message: "You're on the Jammie.ai waitlist!" };
    }
    if (!res.networkFailed && res.errorMessage) {
      return { ok: false, message: res.errorMessage };
    }

    const email = payload.email.trim().toLowerCase();
    const store = readLocalStore();
    if (store.waitlist.some((w) => w.email === email)) {
      return { ok: false, message: 'This email is already on the Jammie waitlist.' };
    }
    store.waitlist.push({
      id: generateLocalId(),
      name: payload.name.trim(),
      email,
      createdAt: new Date().toISOString(),
    });
    writeLocalStore(store);
    return { ok: true, message: "Saved locally! You're queued for the Jammie.ai waitlist." };
  },

  async getLeaderboard(): Promise<ApiLeaderboardRow[]> {
    const res = await requestJson<{ leaderboard: ApiLeaderboardRow[] }>('/api/leaderboard');
    if (res.data?.leaderboard) return res.data.leaderboard;
    const store = readLocalStore();
    return [...store.results]
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, 15)
      .map((r) => ({
        id: r.id,
        playerName: r.playerName,
        founderReached: r.founderReached,
        levelReached: r.levelReached,
        totalScore: r.totalScore,
        outcome: r.outcome,
        cardRarity: r.cardRarity,
        createdAt: r.createdAt,
      }));
  },
};
