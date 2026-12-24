import type { Color, PieceSymbol } from 'chess.js'

/** Filled glyph shapes (same set for both colors; CSS tints white vs black). */
const FILLED: Record<PieceSymbol, string> = {
  p: '♟',
  n: '♞',
  b: '♝',
  r: '♜',
  q: '♛',
  k: '♚',
}

export function pieceGlyph(_color: Color, type: PieceSymbol): string {
  return FILLED[type]
}

export const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
}