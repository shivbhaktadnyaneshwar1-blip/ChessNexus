import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js'
import { type ComputerLevelConfig, getComputerLevelConfig } from './computerLevels'
import { chooseBookMove } from './openingBook'

const VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
}

const PST: Record<PieceSymbol, number[]> = {
  p: [
    0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, -20, -20, 10, 10, 5, 5, -5, -10, 0, 0, -10, -5, 5, 0, 0,
    0, 20, 20, 0, 0, 0, 5, 5, 10, 25, 25, 10, 5, 5, 10, 10, 20, 30, 30, 20, 10, 10, 50, 50, 50,
    50, 50, 50, 50, 50, 0, 0, 0, 0, 0, 0, 0, 0,
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 5, 5, 0, -20, -40, -30, 5, 10, 15, 15,
    10, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 10, 15,
    15, 10, 0, -30, -40, -20, 0, 0, 0, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20, -10, 5, 0, 0, 0, 0, 5, -10, -10, 0, 5, 10, 10, 5,
    0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10,
    10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  r: [
    0, 0, 5, 10, 10, 5, 0, 0, 0, 0, 5, 10, 10, 5, 0, 0, 0, 0, 5, 10, 10, 5, 0, 0, 0, 0, 5, 10,
    10, 5, 0, 0, 0, 0, 5, 10, 10, 5, 0, 0, 5, 10, 15, 20, 20, 15, 10, 5, 0, 0, 5, 10, 10, 5,
    0, 0, 0, 0, 5, 10, 10, 5, 0, 0,
  ],
  q: [
    -20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 5, 0, 0, 0, 0, -10, -10, 5, 5, 5, 5, 5, 0,
    -10, 0, 0, 5, 5, 5, 5, 0, -5, -5, 0, 5, 5, 5, 5, 0, -5, -10, 0, 5, 5, 5, 5, 0, -10, -10,
    0, 0, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20,
  ],
  k: [
    20, 30, 10, 0, 0, 10, 30, 20, 20, 20, 0, 0, 0, 0, 20, 20, -10, -20, -20, -20, -20, -20,
    -20, -10, -20, -30, -30, -40, -40, -30, -30, -20, -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30,
  ],
}

const MAX_QUIESCENCE_PLIES = 4
const MAX_QUIESCENCE_CAPTURES = 6
const MAX_ROOT_MOVES = 10
const MAX_NEGAMAX_MOVES = 14
const YIELD_EVERY_NODES = 80

function squareIndex(square: Square, color: 'w' | 'b'): number {
  const file = square.charCodeAt(0) - 97
  const rank = Number(square[1]) - 1
  const row = 7 - rank
  const col = file
  const idx = row * 8 + col
  return color === 'w' ? idx : 63 - idx
}

function positionalScore(chess: Chess): number {
  const board = chess.board()
  let score = 0
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c]
      if (!cell) continue
      const material = VALUES[cell.type]
      const pst = PST[cell.type][squareIndex(`${String.fromCharCode(97 + c)}${8 - r}` as Square, cell.color)]
      const total = material + pst
      score += cell.color === 'w' ? total : -total
    }
  }
  const mobility = chess.moves().length
  score += (chess.turn() === 'w' ? mobility : -mobility) * 4
  if (chess.inCheck()) {
    score += chess.turn() === 'w' ? -35 : 35
  }
  return score
}

function mvvLva(move: Move): number {
  const victim = move.captured ? VALUES[move.captured] : 0
  const attacker = VALUES[move.piece]
  return victim * 10 - attacker
}

function moveOrderScore(move: Move): number {
  let score = 0
  if (move.promotion) score += 9_500
  if (move.captured) score += VALUES[move.captured] * 12
  else if (move.flags?.includes('p')) score += 8_000
  score += mvvLva(move)
  return score
}

function sortMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => moveOrderScore(b) - moveOrderScore(a))
}

function quiescence(chess: Chess, alpha: number, beta: number, qDepth = 0): number {
  const standPat = positionalScore(chess)
  if (standPat >= beta) return beta
  if (alpha < standPat) alpha = standPat
  if (qDepth >= MAX_QUIESCENCE_PLIES) return alpha

  const captures = sortMoves(chess.moves({ verbose: true }).filter((m) => m.captured))
  for (const move of captures) {
    chess.move(move)
    const score = -quiescence(chess, -beta, -alpha, qDepth + 1)
    chess.undo()
    if (score >= beta) return beta
    if (score > alpha) alpha = score
  }
  return alpha
}

function negamax(chess: Chess, depth: number, alpha: number, beta: number): number {
  if (chess.isGameOver()) {
    if (chess.isCheckmate()) {
      return chess.turn() === 'w' ? -99999 : 99999
    }
    return 0
  }

  if (depth === 0) {
    return quiescence(chess, alpha, beta)
  }

  let value = -Infinity
  const moves = sortMoves(chess.moves({ verbose: true }))

  for (const move of moves) {
    chess.move(move)
    value = Math.max(value, -negamax(chess, depth - 1, -beta, -alpha))
    chess.undo()
    alpha = Math.max(alpha, value)
    if (alpha >= beta) break
  }
  return value
}

interface ScoredMove {
  move: Move
  score: number
}

function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0)
  })
}

class SearchBudget {
  private nodes = 0
  private readonly started = Date.now()

  constructor(
    private readonly maxMs: number,
    private readonly maxNodes: number,
  ) {}

  exhausted(): boolean {
    return this.nodes >= this.maxNodes || Date.now() - this.started >= this.maxMs
  }

  async tick(chess: Chess): Promise<number | null> {
    this.nodes++
    if (this.nodes % YIELD_EVERY_NODES === 0) {
      await yieldToMainThread()
    }
    if (this.exhausted()) return positionalScore(chess)
    return null
  }
}

async function quiescenceAsync(
  chess: Chess,
  alpha: number,
  beta: number,
  budget: SearchBudget,
  qDepth = 0,
): Promise<number> {
  const cut = await budget.tick(chess)
  if (cut !== null) return cut

  const standPat = positionalScore(chess)
  if (standPat >= beta) return beta
  if (alpha < standPat) alpha = standPat
  if (qDepth >= MAX_QUIESCENCE_PLIES) return alpha

  const captures = sortMoves(chess.moves({ verbose: true }).filter((m) => m.captured)).slice(
    0,
    MAX_QUIESCENCE_CAPTURES,
  )
  for (const move of captures) {
    if (budget.exhausted()) return alpha
    chess.move(move)
    const score = -await quiescenceAsync(chess, -beta, -alpha, budget, qDepth + 1)
    chess.undo()
    if (score >= beta) return beta
    if (score > alpha) alpha = score
  }
  return alpha
}

async function negamaxAsync(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  budget: SearchBudget,
): Promise<number> {
  const cut = await budget.tick(chess)
  if (cut !== null) return cut

  if (chess.isGameOver()) {
    if (chess.isCheckmate()) {
      return chess.turn() === 'w' ? -99999 : 99999
    }
    return 0
  }

  if (depth === 0) {
    return quiescenceAsync(chess, alpha, beta, budget)
  }

  let value = -Infinity
  const moves = sortMoves(chess.moves({ verbose: true })).slice(0, MAX_NEGAMAX_MOVES)

  for (const move of moves) {
    if (budget.exhausted()) break
    chess.move(move)
    value = Math.max(value, -await negamaxAsync(chess, depth - 1, -beta, -alpha, budget))
    chess.undo()
    alpha = Math.max(alpha, value)
    if (alpha >= beta) break
  }
  return value === -Infinity ? positionalScore(chess) : value
}

function rankMoves(chess: Chess, depth: number): ScoredMove[] {
  const moves = chess.moves({ verbose: true })
  const ranked: ScoredMove[] = []

  for (const move of sortMoves(moves)) {
    chess.move(move)
    const score = -negamax(chess, depth - 1, -Infinity, Infinity)
    chess.undo()
    ranked.push({ move, score })
  }

  ranked.sort((a, b) => b.score - a.score)
  return ranked
}

async function rankMovesAsync(
  chess: Chess,
  depth: number,
  budget: SearchBudget,
  rootMoveLimit: number,
): Promise<ScoredMove[]> {
  const sorted = sortMoves(chess.moves({ verbose: true }))
  const ranked: ScoredMove[] = []
  const rootLimit = Math.min(sorted.length, rootMoveLimit, MAX_ROOT_MOVES)

  for (let i = 0; i < rootLimit; i++) {
    if (budget.exhausted()) break
    const move = sorted[i]
    chess.move(move)
    const score = -await negamaxAsync(chess, depth - 1, -Infinity, Infinity, budget)
    chess.undo()
    ranked.push({ move, score })
    await yieldToMainThread()
  }

  if (ranked.length === 0 && sorted.length > 0) {
    ranked.push({ move: sorted[0], score: positionalScore(chess) })
  }

  ranked.sort((a, b) => b.score - a.score)
  return ranked
}

function pickWithMistakes(ranked: ScoredMove[], mistakeChance: number): Move {
  if (ranked.length === 0) throw new Error('no moves')
  if (ranked.length === 1 || mistakeChance <= 0) return ranked[0].move

  if (Math.random() >= mistakeChance) return ranked[0].move

  const pool = ranked.slice(1, Math.min(4, ranked.length))
  return pool[Math.floor(Math.random() * pool.length)].move
}

export function chooseComputerMove(
  chess: Chess,
  config: ComputerLevelConfig = getComputerLevelConfig(4),
): Move | null {
  const book = chooseBookMove(chess)
  if (book && Math.random() < config.openingBookChance) return book

  const moves = chess.moves({ verbose: true })
  if (moves.length === 0) return null

  const ranked = rankMoves(chess, config.depth)
  return pickWithMistakes(ranked, config.mistakeChance)
}

export async function chooseComputerMoveAsync(
  chess: Chess,
  config: ComputerLevelConfig = getComputerLevelConfig(4),
): Promise<Move | null> {
  const book = chooseBookMove(chess)
  if (book && Math.random() < config.openingBookChance) return book

  const moves = chess.moves({ verbose: true })
  if (moves.length === 0) return null

  const budget = new SearchBudget(config.maxSearchMs, config.maxSearchNodes)
  let ranked: ScoredMove[] = [
    { move: sortMoves(moves)[0], score: positionalScore(chess) },
  ]

  for (let depth = 1; depth <= config.depth; depth++) {
    const pass = await rankMovesAsync(chess, depth, budget, config.maxRootMoves)
    if (pass.length > 0) ranked = pass
    if (budget.exhausted()) break
  }

  return pickWithMistakes(ranked, config.mistakeChance)
}