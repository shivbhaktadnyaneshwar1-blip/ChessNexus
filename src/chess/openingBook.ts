import type { Chess, Move } from 'chess.js'

/** SAN replies for common opening positions (Black to move unless noted). */
const BLACK_REPLIES: Record<string, string[]> = {
  '': ['e5', 'c5', 'e6', 'Nf6', 'd5'],
  e4: ['e5', 'c5', 'e6', 'c6', 'Nf6', 'd5', 'g6'],
  d4: ['d5', 'Nf6', 'e6', 'f5', 'c5', 'g6'],
  Nf3: ['Nf6', 'd5', 'Nc6'],
  c4: ['e5', 'c5', 'Nf6', 'e6', 'g6'],
  'e4 e5': ['Nf6', 'Nc6', 'd5'],
  'e4 c5': ['Nf3', 'd4', 'Nc3'],
  'e4 e6': ['d4', 'Nf3', 'c4'],
  'e4 c6': ['d4', 'Nf3', 'c4'],
  'e4 d5': ['exd5', 'Nc3', 'd4'],
  'e4 Nf6': ['e5', 'Nc3', 'c4'],
  'd4 d5': ['c4', 'Nf3', 'e3'],
  'd4 Nf6': ['c4', 'Nf3', 'Bg5'],
  'd4 f5': ['c4', 'Nf3', 'g3'],
  'e4 e5 Nf3': ['Nc6', 'Nf6', 'd6'],
  'e4 e5 Nf3 Nc6': ['Bb5', 'Bc4', 'd4', 'Nc3'],
  'e4 e5 Nf3 Nc6 Bb5': ['a6', 'Nf6', 'd6'],
  'e4 e5 Nf3 Nc6 Bc4': ['Bc5', 'Nf6', 'd6', 'Be7'],
  'e4 e5 Nf3 Nc6 d4': ['exd4', 'Nxd4', 'd5'],
  'e4 e5 Nf3 Nc6 d4 exd4': ['Nxd4', 'Bc4', 'c3'],
  'e4 c5 Nf3': ['d6', 'Nc6', 'e6', 'Nf6'],
  'e4 c5 Nf3 d6': ['d4', 'Nc3', 'Be2'],
  'e4 c5 Nf3 Nc6': ['d4', 'Bb5', 'Nc3'],
  'e4 c5 Nf3 e6': ['d4', 'Nc3', 'Be2'],
  'e4 e6 d4': ['d5', 'Nf6', 'c5'],
  'e4 c6 d4': ['d5', 'Nf6', 'g6'],
  'e4 d5 exd5': ['Qxd5', 'Nf6', 'e6'],
  'c4 e5': ['Nc3', 'Nf3', 'g3'],
  'c4 c5': ['Nc3', 'Nf3', 'g3'],
  'Nf3 d5': ['d4', 'c4', 'g3'],
  'g3': ['e5', 'd5', 'Nf6'],
  'b3': ['e5', 'd5', 'Nf6'],
}

const WHITE_REPLIES: Record<string, string[]> = {
  'e4 c5': ['Nf3', 'd4', 'Nc3'],
  'e4 e5 Nf3 Nc6 Bc4': ['Bc5', 'Nf6'],
  'd4 d5 c4': ['e6', 'dxc4', 'c6'],
  'd4 Nf6 c4 e6': ['Nc3', 'g3', 'Bg5'],
}

function pickMove(chess: Chess, table: Record<string, string[]>): Move | null {
  const key = chess.history().join(' ')
  const candidates = table[key]
  if (!candidates?.length) return null

  const legal = chess.moves({ verbose: true })
  const legalSans = new Set(legal.map((m) => m.san))

  const viable = candidates.filter((san) => legalSans.has(san))
  if (viable.length === 0) return null

  const san = viable[Math.floor(Math.random() * viable.length)]
  return legal.find((m) => m.san === san) ?? null
}

export function chooseBookMove(chess: Chess): Move | null {
  const ply = chess.history().length
  if (ply > 14) return null

  if (chess.turn() === 'b') {
    return pickMove(chess, BLACK_REPLIES)
  }
  return pickMove(chess, WHITE_REPLIES)
}