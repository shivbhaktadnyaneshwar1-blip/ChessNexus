import { Chess, type Move, type PieceSymbol } from 'chess.js'

const VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
}

function materialBalance(chess: Chess): number {
  const board = chess.board()
  let score = 0
  for (const row of board) {
    for (const cell of row) {
      if (!cell) continue
      const value = VALUES[cell.type]
      score += cell.color === 'w' ? value : -value
    }
  }
  return score
}

function sortMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => {
    const aCap = a.captured ? VALUES[a.captured] : 0
    const bCap = b.captured ? VALUES[b.captured] : 0
    return bCap - aCap
  })
}

function negamax(chess: Chess, depth: number, alpha: number, beta: number): number {
  if (depth === 0 || chess.isGameOver()) {
    if (chess.isCheckmate()) {
      return chess.turn() === 'w' ? -99999 : 99999
    }
    if (chess.isDraw()) return 0
    return materialBalance(chess)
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

export function chooseComputerMove(chess: Chess, depth = 3): Move | null {
  const moves = chess.moves({ verbose: true })
  if (moves.length === 0) return null

  let bestMove = moves[0]
  let bestScore = -Infinity

  for (const move of sortMoves(moves)) {
    chess.move(move)
    const score = -negamax(chess, depth - 1, -Infinity, Infinity)
    chess.undo()
    if (score > bestScore) {
      bestScore = score
      bestMove = move
    }
  }

  return bestMove
}