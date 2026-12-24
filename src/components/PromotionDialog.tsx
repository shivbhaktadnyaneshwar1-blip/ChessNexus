import type { Color, PieceSymbol } from 'chess.js'
import { pieceGlyph } from '../chess/pieces'
import './PromotionDialog.css'

const OPTIONS: PieceSymbol[] = ['q', 'r', 'b', 'n']

interface PromotionDialogProps {
  color: Color
  onPick: (piece: PieceSymbol) => void
  onCancel: () => void
}

export function PromotionDialog({ color, onPick, onCancel }: PromotionDialogProps) {
  return (
    <div className="promotion-overlay" role="dialog" aria-modal="true" aria-labelledby="promotion-title">
      <div className="promotion-card">
        <h2 id="promotion-title">Promote pawn</h2>
        <p>Choose a piece</p>
        <div className="promotion-options">
          {OPTIONS.map((piece) => (
            <button
              key={piece}
              type="button"
              className="promotion-piece"
              onClick={() => onPick(piece)}
            >
              <span
                className={color === 'w' ? 'promotion-glyph white-piece' : 'promotion-glyph black-piece'}
                aria-hidden
              >
                {pieceGlyph(color, piece)}
              </span>
            </button>
          ))}
        </div>
        <button type="button" className="promotion-cancel" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  )
}