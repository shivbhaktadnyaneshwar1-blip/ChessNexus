import { useState } from 'react'
import { useChessGame, type GameMode } from '../hooks/useChessGame'
import { ChessBoard } from './ChessBoard'
import { MoveHistory } from './MoveHistory'
import { PromotionDialog } from './PromotionDialog'
import './ChessGame.css'

export function ChessGame() {
  const [mode, setMode] = useState<GameMode>('pvp')
  const [orientation, setOrientation] = useState<'white' | 'black'>('white')
  const [copied, setCopied] = useState(false)

  const game = useChessGame({ mode })

  const copyPgn = async () => {
    try {
      await navigator.clipboard.writeText(game.pgn)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const changeMode = (next: GameMode) => {
    setMode(next)
    game.resetGame()
  }

  return (
    <div className="chess-app">
      <header className="chess-header">
        <div>
          <h1>Chess</h1>
          <p className="tagline">Local play · full rules · optional engine opponent</p>
        </div>
        <div className={`status-pill status-${game.status.kind}`}>{game.status.message}</div>
      </header>

      <div className="chess-layout">
        <section className="board-panel">
          {game.isThinking && <div className="thinking-badge">Computer is thinking…</div>}
          <ChessBoard
            chess={game.chess}
            orientation={orientation}
            selected={game.selected}
            legalTargets={game.legalTargets}
            lastMove={game.lastMove}
            interactive={game.playerCanMove}
            onSquareClick={game.onSquareClick}
            onMove={game.makeMove}
          />
        </section>

        <aside className="side-panel">
          <div className="controls">
            <h3>Game</h3>
            <div className="mode-toggle" role="group" aria-label="Game mode">
              <button
                type="button"
                className={mode === 'pvp' ? 'active' : ''}
                onClick={() => changeMode('pvp')}
              >
                2 players
              </button>
              <button
                type="button"
                className={mode === 'computer' ? 'active' : ''}
                onClick={() => changeMode('computer')}
              >
                vs computer
              </button>
            </div>
            {mode === 'computer' && (
              <p className="hint">You play as White. The engine plays Black.</p>
            )}
            <div className="control-actions">
              <button type="button" onClick={game.resetGame}>
                New game
              </button>
              <button type="button" onClick={game.undo} disabled={game.history.length === 0}>
                Undo
              </button>
              <button
                type="button"
                onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
              >
                Flip board
              </button>
              <button type="button" onClick={copyPgn}>
                {copied ? 'PGN copied' : 'Copy PGN'}
              </button>
            </div>
          </div>
          <MoveHistory history={game.history} />
        </aside>
      </div>

      {game.pendingPromotion && (
        <PromotionDialog
          color={game.chess.get(game.pendingPromotion.from)?.color ?? 'w'}
          onPick={game.completePromotion}
          onCancel={game.cancelPromotion}
        />
      )}
    </div>
  )
}