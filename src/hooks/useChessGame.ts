import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js'
import { chooseComputerMove } from '../chess/computer'

export type GameMode = 'pvp' | 'computer'
export type BoardOrientation = 'white' | 'black'

export interface PendingPromotion {
  from: Square
  to: Square
}

export interface LastMoveHighlight {
  from: Square
  to: Square
}

export interface UseChessGameOptions {
  mode: GameMode
}

export function useChessGame({ mode }: UseChessGameOptions) {
  const chessRef = useRef(new Chess())
  const [revision, setRevision] = useState(0)
  const bump = useCallback(() => setRevision((r) => r + 1), [])

  const chess = useMemo(() => {
    void revision
    return chessRef.current
    // eslint-disable-next-line react-hooks/exhaustive-deps -- revision invalidates chess reads
  }, [revision])

  const [selected, setSelected] = useState<Square | null>(null)
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null)
  const [lastMove, setLastMove] = useState<LastMoveHighlight | null>(null)
  const [isThinking, setIsThinking] = useState(false)
  const computerLock = useRef(false)

  const history = chess.history()
  const turn = chess.turn()

  const playerCanMove =
    mode === 'pvp'
      ? !chess.isGameOver() && !pendingPromotion
      : !chess.isGameOver() && !pendingPromotion && turn === 'w' && !isThinking

  const legalTargets = useMemo(() => {
    if (!selected) return new Set<Square>()
    const moves = chess.moves({ square: selected, verbose: true })
    return new Set(moves.map((m) => m.to as Square))
  }, [chess, selected])

  const status = useMemo(() => {
    if (chess.isCheckmate()) {
      const winner = chess.turn() === 'w' ? 'Black' : 'White'
      return { kind: 'checkmate' as const, message: `Checkmate — ${winner} wins` }
    }
    if (chess.isStalemate()) {
      return { kind: 'draw' as const, message: 'Stalemate — draw' }
    }
    if (chess.isThreefoldRepetition()) {
      return { kind: 'draw' as const, message: 'Draw by threefold repetition' }
    }
    if (chess.isInsufficientMaterial()) {
      return { kind: 'draw' as const, message: 'Draw — insufficient material' }
    }
    if (chess.isDraw()) {
      return { kind: 'draw' as const, message: 'Draw' }
    }
    if (chess.inCheck()) {
      return { kind: 'check' as const, message: `${chess.turn() === 'w' ? 'White' : 'Black'} is in check` }
    }
    return {
      kind: 'playing' as const,
      message: `${chess.turn() === 'w' ? 'White' : 'Black'} to move`,
    }
  }, [chess])

  const syncLastMoveFromHistory = useCallback(() => {
    const moves = chessRef.current.history({ verbose: true })
    const last = moves[moves.length - 1] as Move | undefined
    setLastMove(last ? { from: last.from, to: last.to } : null)
  }, [])

  const applyMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      const move = chessRef.current.move({ from, to, promotion: promotion ?? 'q' })
      if (!move) return false
      setLastMove({ from, to })
      setSelected(null)
      bump()
      return true
    },
    [bump],
  )

  const tryMove = useCallback(
    (from: Square, to: Square) => {
      if (!playerCanMove) return

      const board = chessRef.current
      const piece = board.get(from)
      if (!piece) return

      if (mode === 'computer' && piece.color !== 'w') return
      if (mode === 'pvp' && piece.color !== board.turn()) return

      const targets = board.moves({ square: from, verbose: true }).map((m) => m.to)
      if (!targets.includes(to)) {
        if (board.get(to)?.color === piece.color) setSelected(to)
        return
      }

      const isPromotion =
        piece.type === 'p' &&
        ((piece.color === 'w' && to[1] === '8') || (piece.color === 'b' && to[1] === '1'))

      if (isPromotion) {
        setPendingPromotion({ from, to })
        return
      }

      applyMove(from, to)
    },
    [applyMove, mode, playerCanMove],
  )

  const onSquareClick = useCallback(
    (square: Square) => {
      if (!playerCanMove) return

      const board = chessRef.current

      if (selected && legalTargets.has(square)) {
        tryMove(selected, square)
        return
      }

      const piece = board.get(square)
      if (!piece) {
        setSelected(null)
        return
      }
      if (mode === 'computer' && piece.color !== 'w') return
      if (mode === 'pvp' && piece.color !== board.turn()) return
      setSelected(square)
    },
    [legalTargets, mode, playerCanMove, selected, tryMove],
  )

  const completePromotion = useCallback(
    (piece: PieceSymbol) => {
      if (!pendingPromotion) return
      applyMove(pendingPromotion.from, pendingPromotion.to, piece)
      setPendingPromotion(null)
    },
    [applyMove, pendingPromotion],
  )

  const cancelPromotion = useCallback(() => {
    setPendingPromotion(null)
    setSelected(null)
  }, [])

  const resetGame = useCallback(() => {
    computerLock.current = false
    chessRef.current = new Chess()
    setSelected(null)
    setPendingPromotion(null)
    setLastMove(null)
    setIsThinking(false)
    bump()
  }, [bump])

  const undo = useCallback(() => {
    const board = chessRef.current
    if (board.history().length === 0) return

    let pops = 1
    if (mode === 'computer' && board.turn() === 'w') {
      // Your turn again: peel off engine reply and your move when possible.
      pops = Math.min(2, board.history().length)
    }

    for (let i = 0; i < pops; i++) {
      board.undo()
    }

    setSelected(null)
    setPendingPromotion(null)
    syncLastMoveFromHistory()
    computerLock.current = false
    setIsThinking(false)
    bump()
  }, [bump, mode, syncLastMoveFromHistory])

  useEffect(() => {
    if (mode !== 'computer') return
    if (chessRef.current.isGameOver()) return
    if (chessRef.current.turn() !== 'b') return
    if (pendingPromotion) return
    if (computerLock.current) return

    computerLock.current = true
    setIsThinking(true)
    const timer = window.setTimeout(() => {
      const move = chooseComputerMove(chessRef.current, 3)
      if (move) {
        chessRef.current.move(move)
        setLastMove({ from: move.from, to: move.to })
        bump()
      }
      setIsThinking(false)
      computerLock.current = false
    }, 400)

    return () => {
      window.clearTimeout(timer)
      setIsThinking(false)
    }
  }, [revision, mode, pendingPromotion, bump])

  const pgn = chess.pgn()

  return {
    chess,
    revision,
    selected,
    legalTargets,
    pendingPromotion,
    lastMove,
    history,
    status,
    mode,
    isThinking,
    playerCanMove,
    onSquareClick,
    makeMove: tryMove,
    completePromotion,
    cancelPromotion,
    resetGame,
    undo,
    pgn,
  }
}