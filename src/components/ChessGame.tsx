import { useState } from 'react'
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import * as Clipboard from 'expo-clipboard'
import { useChessGame, type GameMode } from '../hooks/useChessGame'
import { theme } from '../theme'
import { ChessBoard } from './ChessBoard'
import { MoveHistory } from './MoveHistory'
import { PromotionDialog } from './PromotionDialog'

export function ChessGame() {
  const [mode, setMode] = useState<GameMode>('pvp')
  const [orientation, setOrientation] = useState<'white' | 'black'>('white')
  const [copied, setCopied] = useState(false)

  const game = useChessGame({ mode })

  const copyPgn = async () => {
    await Clipboard.setStringAsync(game.pgn)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const changeMode = (next: GameMode) => {
    setMode(next)
    game.resetGame()
  }

  const statusStyle =
    game.status.kind === 'checkmate'
      ? styles.statusCheckmate
      : game.status.kind === 'check'
        ? styles.statusCheck
        : styles.statusPlaying

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Chess</Text>
          <Text style={styles.tagline}>Android & iOS · local & vs computer</Text>
        </View>
        <View style={[styles.statusPill, statusStyle]}>
          <Text style={styles.statusText}>{game.status.message}</Text>
        </View>
      </View>

      {game.isThinking && (
        <Text style={styles.thinking}>Computer is thinking…</Text>
      )}

      <ChessBoard
        chess={game.chess}
        orientation={orientation}
        selected={game.selected}
        legalTargets={game.legalTargets}
        lastMove={game.lastMove}
        interactive={game.playerCanMove}
        onSquareClick={game.onSquareClick}
      />

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Game</Text>
        <View style={styles.modeRow}>
          <Pressable
            style={[styles.modeBtn, mode === 'pvp' && styles.modeBtnActive]}
            onPress={() => changeMode('pvp')}
          >
            <Text style={[styles.modeLabel, mode === 'pvp' && styles.modeLabelActive]}>2 players</Text>
          </Pressable>
          <Pressable
            style={[styles.modeBtn, mode === 'computer' && styles.modeBtnActive]}
            onPress={() => changeMode('computer')}
          >
            <Text style={[styles.modeLabel, mode === 'computer' && styles.modeLabelActive]}>vs computer</Text>
          </Pressable>
        </View>
        {mode === 'computer' && (
          <Text style={styles.hint}>You play as White. The engine plays Black.</Text>
        )}
        <View style={styles.actions}>
          <ActionButton label="New game" onPress={game.resetGame} />
          <ActionButton label="Undo" onPress={game.undo} disabled={game.history.length === 0} />
          <ActionButton
            label={`Flip board (${orientation === 'white' ? 'white' : 'black'} bottom)`}
            onPress={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
          />
          <ActionButton label={copied ? 'PGN copied' : 'Copy PGN'} onPress={copyPgn} />
        </View>
      </View>

      <MoveHistory history={game.history} />

      {game.pendingPromotion && (
        <PromotionDialog
          visible
          color={game.chess.get(game.pendingPromotion.from)?.color ?? 'w'}
          onPick={game.completePromotion}
          onCancel={game.cancelPromotion}
        />
      )}
    </ScrollView>
  )
}

function ActionButton({
  label,
  onPress,
  disabled,
}: {
  label: string
  onPress: () => void
  disabled?: boolean
}) {
  return (
    <Pressable
      style={[styles.actionBtn, disabled && styles.actionBtnDisabled]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.bg,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  header: {
    gap: 12,
  },
  headerText: {
    gap: 4,
  },
  title: {
    color: theme.text,
    fontSize: 28,
    fontWeight: '700',
  },
  tagline: {
    color: theme.muted,
    fontSize: 14,
  },
  statusPill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: theme.panel,
  },
  statusPlaying: {
    borderColor: theme.accent,
  },
  statusCheck: {
    borderColor: '#e8a35d',
  },
  statusCheckmate: {
    borderColor: theme.danger,
  },
  statusText: {
    color: theme.text,
    fontWeight: '600',
    fontSize: 14,
  },
  thinking: {
    textAlign: 'center',
    color: theme.muted,
    fontSize: 13,
  },
  panel: {
    backgroundColor: theme.panel,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  panelTitle: {
    color: theme.muted,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  modeRow: {
    flexDirection: 'row',
    backgroundColor: theme.bg,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: theme.accent,
  },
  modeLabel: {
    fontWeight: '600',
    color: theme.muted,
    fontSize: 14,
  },
  modeLabelActive: {
    color: '#0c1118',
  },
  hint: {
    color: theme.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  actions: {
    gap: 8,
  },
  actionBtn: {
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: theme.bg,
  },
  actionBtnDisabled: {
    opacity: 0.45,
  },
  actionLabel: {
    color: theme.text,
    fontWeight: '500',
    textAlign: 'center',
  },
})