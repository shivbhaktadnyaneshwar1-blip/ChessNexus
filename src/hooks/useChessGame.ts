import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js'
import { chooseComputerMoveAsync } from '../chess/computer'
import {
  type ComputerLevel,
  getComputerLevelConfig,
} from '../chess/computerLevels'
import { playGameEndSound, playMoveSound } from '../audio/chessSounds'
import {
  getTimeControl,
  type TimeControlId,
} from '../chess/timeControls'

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
  computerLevel: ComputerLevel
  timeControlId: TimeControlId
}

export type GameStatus =
  | { kind: 'checkmate'; message: string }
  | { kind: 'draw'; message: string }
  | { kind: 'check'; message: string }
  | { kind: 'playing'; message: string }
  | { kind: 'timeout'; message: string }

function buildStatus(chess: Chess): GameStatus {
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
    return { kind: 'draw' as const, message: 'Draw — 50-move rule or agreement' }
  }
  if (chess.inCheck()) {
    return {
      kind: 'check' as const,
      message: `${chess.turn() === 'w' ? 'White' : 'Black'} is in check`,
    }
  }
  return {
    kind: 'playing' as const,
    message: `${chess.turn() === 'w' ? 'White' : 'Black'} to move`,
  }
}

export function useChessGame({ mode, computerLevel, timeControlId }: UseChessGameOptions) {
  const timeControl = useMemo(() => getTimeControl(timeControlId), [timeControlId])
  const timed = timeControl.initialMs > 0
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
  const [thinkingMs, setThinkingMs] = useState(0)
  const computerLock = useRef(false)
  const computerRunId = useRef(0)
  const thinkStartRef = useRef<number | null>(null)
  const clockRunRef = useRef({
    timed: false,
    flagged: false,
    gameOver: false,
    pendingPromotion: false,
    historyLength: 0,
    active: 'w' as 'w' | 'b',
  })
  const [clock, setClock] = useState({ w: timeControl.initialMs, b: timeControl.initialMs })
  const clockSnapshotsRef = useRef<{ w: number; b: number }[]>([
    { w: timeControl.initialMs, b: timeControl.initialMs },
  ])
  const [flaggedByTime, setFlaggedByTime] = useState<'w' | 'b' | null>(null)

  const resetClocks = useCallback(() => {
    const start = { w: timeControl.initialMs, b: timeControl.initialMs }
    setClock(start)
    clockSnapshotsRef.current = [start]
    setFlaggedByTime(null)
  }, [timeControl.initialMs])

  const applyIncrement = useCallback(() => {
    if (!timed || timeControl.incrementMs <= 0) return
    const mover = chessRef.current.turn() === 'w' ? 'b' : 'w'
    setClock((c) => {
      const next =
        mover === 'w'
          ? { w: c.w + timeControl.incrementMs, b: c.b }
          : { w: c.w, b: c.b + timeControl.incrementMs }
      clockSnapshotsRef.current.push(next)
      return next
    })
  }, [timed, timeControl.incrementMs])

  const snapshotClock = useCallback(() => {
    setClock((c) => {
      clockSnapshotsRef.current.push(c)
      return c
    })
  }, [])

  const emitMoveSounds = useCallback(() => {
    const board = chessRef.current
    const verbose = board.history({ verbose: true })
    const last = verbose[verbose.length - 1] as Move | undefined
    if (last) {
      playMoveSound(last, board)
    }
    if (board.isGameOver()) {
      playGameEndSound(board)
    }
  }, [])

  const history = chess.history()
  const turn = chess.turn()

  const flaggedOut = flaggedByTime !== null

  const playerCanMove =
    !flaggedOut &&
    (mode === 'pvp'
      ? !chess.isGameOver() && !pendingPromotion
      : !chess.isGameOver() && !pendingPromotion && turn === 'w' && !isThinking)

  const legalTargets = useMemo(() => {
    if (!selected) return new Set<Square>()
    const moves = chess.moves({ square: selected, verbose: true })
    return new Set(moves.map((m) => m.to as Square))
  }, [chess, selected])

  const status = useMemo(() => {
    if (flaggedByTime === 'w') {
      return { kind: 'timeout' as const, message: 'White wins on time' }
    }
    if (flaggedByTime === 'b') {
      return { kind: 'timeout' as const, message: 'Black wins on time' }
    }
    return buildStatus(chess)
  }, [chess, revision, flaggedByTime])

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
      emitMoveSounds()
      if (timed) {
        if (timeControl.incrementMs > 0) applyIncrement()
        else snapshotClock()
      }
      bump()
      return true
    },
    [applyIncrement, bump, emitMoveSounds, snapshotClock, timed, timeControl.incrementMs],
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
    computerRunId.current += 1
    computerLock.current = false
    chessRef.current = new Chess()
    setSelected(null)
    setPendingPromotion(null)
    setLastMove(null)
    setIsThinking(false)
    setThinkingMs(0)
    resetClocks()
    bump()
  }, [bump, resetClocks])

  const stopThinkTimer = useCallback(() => {
    thinkStartRef.current = null
    setThinkingMs(0)
  }, [])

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

    const snapIdx = board.history().length
    const snap = clockSnapshotsRef.current[snapIdx]
    if (snap) {
      setClock(snap)
      clockSnapshotsRef.current = clockSnapshotsRef.current.slice(0, snapIdx + 1)
    } else {
      resetClocks()
    }
    setFlaggedByTime(null)

    setSelected(null)
    setPendingPromotion(null)
    syncLastMoveFromHistory()
    computerRunId.current += 1
    computerLock.current = false
    setIsThinking(false)
    stopThinkTimer()
    bump()
  }, [bump, mode, resetClocks, syncLastMoveFromHistory, stopThinkTimer])

  useEffect(() => {
    resetClocks()
  }, [timeControlId, resetClocks])

  clockRunRef.current = {
    timed,
    flagged: flaggedByTime !== null,
    gameOver: chess.isGameOver() || flaggedByTime !== null,
    pendingPromotion: pendingPromotion !== null,
    historyLength: history.length,
    active: turn,
  }

  useEffect(() => {
    let last = Date.now()
    const id = setInterval(() => {
      const thinkStart = thinkStartRef.current
      if (thinkStart !== null) {
        setThinkingMs(Date.now() - thinkStart)
      }

      const run = clockRunRef.current
      if (!run.timed || run.flagged || run.gameOver || run.pendingPromotion || run.historyLength === 0) {
        last = Date.now()
        return
      }

      const now = Date.now()
      const delta = now - last
      last = now
      const active = run.active
      setClock((c) => {
        const key = active === 'w' ? 'w' : 'b'
        const remaining = Math.max(0, c[key] - delta)
        if (remaining === 0 && c[key] > 0) {
          setFlaggedByTime(active === 'w' ? 'b' : 'w')
        }
        return key === 'w' ? { w: remaining, b: c.b } : { w: c.w, b: remaining }
      })
    }, 100)

    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (mode !== 'computer') return
    if (chessRef.current.isGameOver()) return
    if (chessRef.current.turn() !== 'b') return
    if (pendingPromotion) return

    const levelConfig = getComputerLevelConfig(computerLevel)
    const runId = ++computerRunId.current
    const positionFen = chessRef.current.fen()

    setIsThinking(true)
    thinkStartRef.current = Date.now()
    setThinkingMs(0)

    let cancelled = false
    let finishDelay: ReturnType<typeof setTimeout> | null = null

    const applyComputerMove = (move: Move | null) => {
      if (cancelled || runId !== computerRunId.current) return
      const live = chessRef.current
      if (live.fen() !== positionFen || live.turn() !== 'b') return

      if (move) {
        const played = live.move({
          from: move.from,
          to: move.to,
          promotion: move.promotion,
        })
        if (!played) return
        setLastMove({ from: move.from, to: move.to })
        emitMoveSounds()
        if (timed) {
          if (timeControl.incrementMs > 0) applyIncrement()
          else snapshotClock()
        }
        bump()
      }
      stopThinkTimer()
      setIsThinking(false)
      computerLock.current = false
    }

    computerLock.current = true
    const calcStarted = Date.now()

    void (async () => {
      const searchBoard = new Chess(positionFen)
      const searchDeadline = levelConfig.maxSearchMs + 900
      const move = await Promise.race([
        chooseComputerMoveAsync(searchBoard, levelConfig),
        new Promise<Move | null>((resolve) => {
          setTimeout(() => {
            const fallback = searchBoard.moves({ verbose: true })
            resolve(fallback[0] ?? null)
          }, searchDeadline)
        }),
      ])
      if (cancelled || runId !== computerRunId.current) return

      const calcMs = Date.now() - calcStarted
      const waitMore = Math.max(0, levelConfig.thinkMs - calcMs)
      finishDelay = setTimeout(() => applyComputerMove(move), waitMore)
    })()

    return () => {
      cancelled = true
      computerRunId.current += 1
      if (finishDelay) clearTimeout(finishDelay)
      stopThinkTimer()
      setIsThinking(false)
      computerLock.current = false
    }
  }, [
    revision,
    mode,
    computerLevel,
    pendingPromotion,
    bump,
    emitMoveSounds,
    stopThinkTimer,
    timed,
    timeControl.incrementMs,
    applyIncrement,
    snapshotClock,
  ])

  const pgn = chess.pgn()
  const isGameOver = chess.isGameOver() || flaggedByTime !== null

  return {
    chess,
    revision,
    selected,
    legalTargets,
    pendingPromotion,
    lastMove,
    history,
    status,
    isGameOver,
    mode,
    isThinking,
    thinkingMs,
    clock,
    timed,
    timeControl,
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