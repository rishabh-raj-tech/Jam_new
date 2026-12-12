export type CardRarity = 'COMMON' | 'NORMAL' | 'UNIQUE' | 'RARE' | 'LEGENDARY_GOLD';

export interface LevelConfig {
  level: number;
  scoreBudget: number;
  founder: {
    id: string;
    name: string;
    shortName: string;
    affiliation: string;
    specialName: string;
    tagline: string;
    skills: [string, string, string];
    attributes: {
      innovation: number;
      strategy: number;
      leadership: number;
    };
    visualVariant: 'zuck' | 'bezos' | 'ambani' | 'huang' | 'musk';
  };
  villain: {
    id: string;
    name: string;
    subtitle: string;
    maxHp: number;
    attackDamage: number;
    attackIntervalMs: [number, number];
    visualVariant: 'attention' | 'supply' | 'market' | 'glitch' | 'doom';
  };
}

export const LEVELS: LevelConfig[] = [
  {
    level: 1,
    scoreBudget: 1000,
    founder: {
      id: 'mark-zuckerberg',
      name: 'Mark Zuckerberg',
      shortName: 'Zuck',
      affiliation: 'Social Horizon Lab',
      specialName: 'VR Ring Shockwave',
      tagline: 'Moved fast, broke the Attention Thief into pixel dust.',
      skills: ['Grapple Lock', 'Hoodie Dash', 'VR Counter'],
      attributes: { innovation: 84, strategy: 78, leadership: 74 },
      visualVariant: 'zuck',
    },
    villain: {
      id: 'attention-thief',
      name: 'The Attention Thief',
      subtitle: 'Doomscroll Phantom',
      maxHp: 110,
      attackDamage: 9,
      attackIntervalMs: [1850, 2500],
      visualVariant: 'attention',
    },
  },
  {
    level: 2,
    scoreBudget: 1500,
    founder: {
      id: 'jeff-bezos',
      name: 'Jeff Bezos',
      shortName: 'Bezos',
      affiliation: 'Prime Orbital',
      specialName: 'Same-Day Crate Drop',
      tagline: 'Delivered an express knockout before two-day shipping.',
      skills: ['Prime Strike', 'Orbital Drop', 'Two-Day Rush'],
      attributes: { innovation: 86, strategy: 90, leadership: 82 },
      visualVariant: 'bezos',
    },
    villain: {
      id: 'supply-chain-beast',
      name: 'The Supply Chain Beast',
      subtitle: 'Bottleneck Golem',
      maxHp: 145,
      attackDamage: 12,
      attackIntervalMs: [1550, 2150],
      visualVariant: 'supply',
    },
  },
  {
    level: 3,
    scoreBudget: 2000,
    founder: {
      id: 'mukesh-ambani',
      name: 'Mukesh Ambani',
      shortName: 'Ambani',
      affiliation: 'MegaGrid Corp',
      specialName: '5G Signal Surge',
      tagline: 'Zero latency, maximum bandwidth, total arena coverage.',
      skills: ['Telecom Surge', 'Titan Guard', 'Grid Impact'],
      attributes: { innovation: 85, strategy: 94, leadership: 89 },
      visualVariant: 'ambani',
    },
    villain: {
      id: 'market-crusher',
      name: 'The Market Crusher',
      subtitle: 'Bear-Spike Titan',
      maxHp: 175,
      attackDamage: 14,
      attackIntervalMs: [1350, 1900],
      visualVariant: 'market',
    },
  },
  {
    level: 4,
    scoreBudget: 2500,
    founder: {
      id: 'jensen-huang',
      name: 'Jensen Huang',
      shortName: 'Jensen',
      affiliation: 'Silicon Core',
      specialName: 'Tensor Blade Matrix',
      tagline: 'The more GPUs you stack, the harder the jam hits.',
      skills: ['Tensor Slash', 'Leather Armor', 'CUDA Overclock'],
      attributes: { innovation: 96, strategy: 88, leadership: 91 },
      visualVariant: 'huang',
    },
    villain: {
      id: 'glitch-overlord',
      name: 'The Glitch Overlord',
      subtitle: 'Corrupted Kernel',
      maxHp: 210,
      attackDamage: 17,
      attackIntervalMs: [1150, 1650],
      visualVariant: 'glitch',
    },
  },
  {
    level: 5,
    scoreBudget: 3000,
    founder: {
      id: 'elon-musk',
      name: 'Elon Musk',
      shortName: 'Elon',
      affiliation: 'Orbital Forge',
      specialName: 'Starship Ignition',
      tagline: 'To Mars, to the moon, and straight into the ultimate jam.',
      skills: ['First Principles', 'Orbital Strike', 'X-Counter'],
      attributes: { innovation: 98, strategy: 92, leadership: 95 },
      visualVariant: 'musk',
    },
    villain: {
      id: 'doom-engine',
      name: 'The Doom Engine',
      subtitle: 'Final Boss Reactor',
      maxHp: 260,
      attackDamage: 20,
      attackIntervalMs: [950, 1450],
      visualVariant: 'doom',
    },
  },
];

export function getLevelConfig(level: number): LevelConfig {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, level - 1))];
}

export function getRarityForOutcome(levelReached: number, outcome: 'won' | 'lost'): CardRarity | null {
  if (outcome === 'won' && levelReached >= 5) return 'LEGENDARY_GOLD';
  if (levelReached <= 1) return null;
  if (levelReached === 2) return 'COMMON';
  if (levelReached === 3) return 'NORMAL';
  if (levelReached === 4) return 'UNIQUE';
  return 'RARE';
}

export function formatRarityLabel(rarity: CardRarity | null): string {
  if (!rarity) return 'NO CARD';
  if (rarity === 'LEGENDARY_GOLD') return 'LEGENDARY GOLD';
  return rarity;
}
