/** Lichess-style 1–8 strength (local engine — not Stockfish ratings). */
export type ComputerLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

export interface ComputerLevelConfig {
  level: ComputerLevel
  label: string
  hint: string
  depth: number
  /** 0 = never use book, 1 = always when a line exists */
  openingBookChance: number
  /** Chance to play a weaker move instead of the engine’s best */
  mistakeChance: number
  thinkMs: number
  /** Hard cap on search CPU time (ms) — prevents 30s+ hangs in tactics */
  maxSearchMs: number
  maxSearchNodes: number
  maxRootMoves: number
}

export const COMPUTER_LEVELS: ComputerLevelConfig[] = [
  {
    level: 1,
    label: 'Level 1',
    hint: '~Beginner',
    depth: 1,
    openingBookChance: 0,
    mistakeChance: 0.45,
    thinkMs: 250,
    maxSearchMs: 500,
    maxSearchNodes: 6_000,
    maxRootMoves: 14,
  },
  {
    level: 2,
    label: 'Level 2',
    hint: '~Casual',
    depth: 2,
    openingBookChance: 0.25,
    mistakeChance: 0.32,
    thinkMs: 300,
    maxSearchMs: 700,
    maxSearchNodes: 9_000,
    maxRootMoves: 13,
  },
  {
    level: 3,
    label: 'Level 3',
    hint: '~Club',
    depth: 3,
    openingBookChance: 0.45,
    mistakeChance: 0.18,
    thinkMs: 350,
    maxSearchMs: 950,
    maxSearchNodes: 14_000,
    maxRootMoves: 12,
  },
  {
    level: 4,
    label: 'Level 4',
    hint: '~Intermediate',
    depth: 3,
    openingBookChance: 0.7,
    mistakeChance: 0.08,
    thinkMs: 400,
    maxSearchMs: 1_200,
    maxSearchNodes: 18_000,
    maxRootMoves: 11,
  },
  {
    level: 5,
    label: 'Level 5',
    hint: '~Strong club',
    depth: 4,
    openingBookChance: 0.9,
    mistakeChance: 0.03,
    thinkMs: 450,
    maxSearchMs: 1_600,
    maxSearchNodes: 24_000,
    maxRootMoves: 10,
  },
  {
    level: 6,
    label: 'Level 6',
    hint: '~Advanced',
    depth: 5,
    openingBookChance: 1,
    mistakeChance: 0,
    thinkMs: 500,
    maxSearchMs: 2_200,
    maxSearchNodes: 34_000,
    maxRootMoves: 9,
  },
  {
    level: 7,
    label: 'Level 7',
    hint: '~Expert',
    depth: 5,
    openingBookChance: 1,
    mistakeChance: 0,
    thinkMs: 550,
    maxSearchMs: 2_800,
    maxSearchNodes: 44_000,
    maxRootMoves: 8,
  },
  {
    level: 8,
    label: 'Level 8',
    hint: '~Max (on device)',
    depth: 6,
    openingBookChance: 1,
    mistakeChance: 0,
    thinkMs: 600,
    maxSearchMs: 3_200,
    maxSearchNodes: 52_000,
    maxRootMoves: 7,
  },
]

export const DEFAULT_COMPUTER_LEVEL: ComputerLevel = 4

export function getComputerLevelConfig(level: ComputerLevel): ComputerLevelConfig {
  return COMPUTER_LEVELS.find((c) => c.level === level) ?? COMPUTER_LEVELS[3]
}