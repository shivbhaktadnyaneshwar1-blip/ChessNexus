import { useMemo } from 'react'
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import type { Chess, Square } from 'chess.js'
import { pieceGlyph } from '../chess/pieces'
import type { LastMoveHighlight } from '../hooks/useChessGame'
import { theme } from '../theme'

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const

interface ChessBoardProps {
  chess: Chess
  orientation: 'white' | 'black'
  selected: Square | null
  legalTargets: Set<Square>
  lastMove: LastMoveHighlight | null
  interactive: boolean
  onSquareClick: (square: Square) => void
  /** When set, board uses this square size (full-screen play mode). */
  boardSize?: number
}

export function ChessBoard({
  chess,
  orientation,
  selected,
  legalTargets,
  lastMove,
  interactive,
  onSquareClick,
  boardSize: boardSizeProp,
}: ChessBoardProps) {
  const { width } = useWindowDimensions()
  const boardSize = boardSizeProp ?? Math.min(width - 32, 400)
  const squareSize = boardSize / 8

  const displayFiles = useMemo(
    () => (orientation === 'white' ? [...FILES] : [...FILES].reverse()),
    [orientation],
  )
  const displayRanks = useMemo(
    () => (orientation === 'white' ? [...RANKS] : [...RANKS].reverse()),
    [orientation],
  )

  const kingInCheck = useMemo(() => {
    if (!chess.inCheck()) return null
    const board = chess.board()
    const color = chess.turn()
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const cell = board[r][f]
        if (cell && cell.type === 'k' && cell.color === color) {
          return `${FILES[f]}${RANKS[r]}` as Square
        }
      }
    }
    return null
  }, [chess])

  return (
    <View style={[styles.wrap, { width: boardSize }]}>
      <View style={[styles.board, { width: boardSize, height: boardSize }]}>
        {displayRanks.map((rank) => (
          <View key={rank} style={styles.row}>
            {displayFiles.map((file) => {
              const square = `${file}${rank}` as Square
              const piece = chess.get(square)
              const fileIndex = FILES.indexOf(file)
              const rankIndex = RANKS.indexOf(rank)
              const isLight = (fileIndex + rankIndex) % 2 === 0
              const isSelected = selected === square
              const isTarget = legalTargets.has(square)
              const isLast =
                lastMove && (lastMove.from === square || lastMove.to === square)
              const isCheck = kingInCheck === square

              return (
                <Pressable
                  key={square}
                  disabled={!interactive}
                  onPress={() => onSquareClick(square)}
                  style={[
                    styles.square,
                    { width: squareSize, height: squareSize },
                    isLight ? styles.light : styles.dark,
                    isSelected && styles.selected,
                    isLast && styles.lastMove,
                    isCheck && styles.inCheck,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={
                    piece
                      ? `${piece.color === 'w' ? 'White' : 'Black'} ${piece.type} on ${square}`
                      : `Empty ${square}`
                  }
                >
                  {isTarget && (
                    <View
                      style={[
                        styles.hint,
                        {
                          width: squareSize * 0.28,
                          height: squareSize * 0.28,
                          borderRadius: squareSize * 0.14,
                        },
                      ]}
                    />
                  )}
                  {piece && (
                    <Text
                      style={[
                        styles.piece,
                        { fontSize: squareSize * 0.72 },
                        piece.color === 'w' ? styles.whitePiece : styles.blackPiece,
                      ]}
                    >
                      {pieceGlyph(piece.color, piece.type)}
                    </Text>
                  )}
                </Pressable>
              )
            })}
          </View>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'center',
  },
  board: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: theme.borderStrong,
  },
  row: {
    flexDirection: 'row',
  },
  square: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  light: {
    backgroundColor: theme.squareLight,
  },
  dark: {
    backgroundColor: theme.squareDark,
  },
  selected: {
    borderWidth: 3,
    borderColor: theme.accent,
  },
  lastMove: {
    backgroundColor: 'rgba(109, 212, 168, 0.35)',
  },
  inCheck: {
    borderWidth: 3,
    borderColor: theme.danger,
  },
  hint: {
    position: 'absolute',
    backgroundColor: 'rgba(109, 212, 168, 0.55)',
  },
  piece: {
    textAlign: 'center',
    includeFontPadding: false,
  },
  whitePiece: {
    color: theme.whitePiece,
    textShadowColor: theme.whitePieceStroke,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 2,
  },
  blackPiece: {
    color: theme.blackPiece,
  },
})