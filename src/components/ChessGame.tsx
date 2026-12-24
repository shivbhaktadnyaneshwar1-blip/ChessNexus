import { useEffect, useState } from 'react'
import { initChessSounds } from '../audio/chessSounds'
import {
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'
import {
  COMPUTER_LEVELS,
  DEFAULT_COMPUTER_LEVEL,
  type ComputerLevel,
} from '../chess/computerLevels'
import {
  DEFAULT_TIME_CONTROL_ID,
  TIME_CONTROLS,
  type TimeControlId,
} from '../chess/timeControls'
import { ChessClock } from './ChessClock'
import { useChessGame, type GameMode } from '../hooks/useChessGame'
import { theme } from '../theme'
import { ChessBoard } from './ChessBoard'
import { MoveHistory } from './MoveHistory'
import { PromotionDialog } from './PromotionDialog'
import { GameOverDialog } from './GameOverDialog'

function thinkingLabel(ms: number): string {
  const s = (ms / 1000).toFixed(1)
  if (ms < 800) return `Computer thinking… ${s}s`
  if (ms < 1800) return `Computer is calculating… ${s}s`
  if (ms < 3500) return `Computer going deep… ${s}s`
  return `Computer still thinking… ${s}s (hang tight)`
}

export function ChessGame() {
  const [mode, setMode] = useState<GameMode>('pvp')
  const [computerLevel, setComputerLevel] = useState<ComputerLevel>(DEFAULT_COMPUTER_LEVEL)
  const [timeControlId, setTimeControlId] = useState<TimeControlId>(DEFAULT_TIME_CONTROL_ID)
  const [orientation] = useState<'white' | 'black'>('white')
  const [playBoardArea, setPlayBoardArea] = useState({ width: 0, height: 0 })

  const { width: windowWidth } = useWindowDimensions()
  const game = useChessGame({ mode, computerLevel, timeControlId })

  useEffect(() => {
    void initChessSounds()
  }, [])

  const changeMode = (next: GameMode) => {
    setMode(next)
    game.resetGame()
  }

  const choosingMode = game.history.length === 0
  const levelMeta = COMPUTER_LEVELS.find((l) => l.level === computerLevel)

  const onPlayBoardAreaLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout
    setPlayBoardArea({ width, height })
  }

  const playBoardSize =
    playBoardArea.width > 0 && playBoardArea.height > 0
      ? Math.floor(Math.min(playBoardArea.width, playBoardArea.height))
      : Math.floor(Math.min(windowWidth - 8, windowWidth - 8))

  const boardProps = {
    chess: game.chess,
    orientation,
    selected: game.selected,
    legalTargets: game.legalTargets,
    lastMove: game.lastMove,
    interactive: game.playerCanMove,
    onSquareClick: game.onSquareClick,
  }

  const dialogs = (
    <>
      {game.pendingPromotion && (
        <PromotionDialog
          visible
          color={game.chess.get(game.pendingPromotion.from)?.color ?? 'w'}
          onPick={game.completePromotion}
          onCancel={game.cancelPromotion}
        />
      )}
      <GameOverDialog
        visible={game.isGameOver}
        status={game.status}
        onNewGame={game.resetGame}
      />
    </>
  )

  if (!choosingMode) {
    return (
      <View style={styles.playRoot}>
        {game.timed && (
          <ChessClock
            whiteMs={game.clock.w}
            blackMs={game.clock.b}
            activeColor={game.chess.turn()}
            lowTime
          />
        )}
        <View style={styles.playBoardSlot} onLayout={onPlayBoardAreaLayout}>
          <ChessBoard {...boardProps} boardSize={playBoardSize} />
        </View>
        {game.isThinking && (
          <Text style={styles.thinkingOverlay}>
            {thinkingLabel(game.thinkingMs)}
          </Text>
        )}
        <View style={styles.playFooter}>
          <Pressable
            style={[styles.undoBtn, game.history.length === 0 && styles.undoBtnDisabled]}
            onPress={game.undo}
            disabled={game.history.length === 0}
          >
            <Text style={styles.undoLabel}>Undo</Text>
          </Pressable>
          <MoveHistory history={game.history} compact />
        </View>
        {dialogs}
      </View>
    )
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.setupContent}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.setupTitle}>Chess</Text>
      <Text style={styles.setupLead}>Pick mode, time control, then play the first move.</Text>

      <ChessBoard {...boardProps} />

      <View style={styles.panel}>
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
        <Text style={styles.sectionLabel}>Time control</Text>
        <View style={styles.timeList}>
          {TIME_CONTROLS.map((tc) => (
            <Pressable
              key={tc.id}
              style={[styles.timeRow, timeControlId === tc.id && styles.timeRowActive]}
              onPress={() => {
                setTimeControlId(tc.id)
                game.resetGame()
              }}
            >
              <Text style={[styles.timeCategory, timeControlId === tc.id && styles.timeTextActive]}>
                {tc.category}
              </Text>
              <Text style={[styles.timeLabel, timeControlId === tc.id && styles.timeTextActive]}>
                {tc.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {mode === 'computer' && (
          <>
            <Text style={styles.sectionLabel}>Engine strength</Text>
            <Text style={styles.hint}>Levels 1–8 · you play White.</Text>
            <View style={styles.levelGrid}>
              {COMPUTER_LEVELS.map((lvl) => (
                <Pressable
                  key={lvl.level}
                  style={[styles.levelChip, computerLevel === lvl.level && styles.levelChipActive]}
                  onPress={() => setComputerLevel(lvl.level)}
                >
                  <Text
                    style={[
                      styles.levelChipNum,
                      computerLevel === lvl.level && styles.levelChipNumActive,
                    ]}
                  >
                    {lvl.level}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.levelDetail}>
              {levelMeta?.label} · {levelMeta?.hint}
            </Text>
          </>
        )}
      </View>

      {dialogs}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  playRoot: {
    flex: 1,
    backgroundColor: theme.bg,
    paddingHorizontal: 4,
    paddingBottom: 8,
  },
  playBoardSlot: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 0,
  },
  thinkingOverlay: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    color: theme.muted,
    fontSize: 13,
    backgroundColor: theme.panel,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  playFooter: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
    paddingHorizontal: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.border,
  },
  undoBtn: {
    justifyContent: 'center',
    paddingHorizontal: 18,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.panel,
  },
  undoBtnDisabled: {
    opacity: 0.4,
  },
  undoLabel: {
    color: theme.text,
    fontWeight: '700',
    fontSize: 15,
  },
  screen: {
    flex: 1,
    backgroundColor: theme.bg,
  },
  setupContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  setupTitle: {
    color: theme.text,
    fontSize: 28,
    fontWeight: '700',
  },
  setupLead: {
    color: theme.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: -8,
  },
  panel: {
    backgroundColor: theme.panel,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 16,
    padding: 14,
    gap: 10,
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
  levelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  levelChip: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.bg,
  },
  levelChipActive: {
    borderColor: theme.accent,
    backgroundColor: theme.accentSoft,
  },
  levelChipNum: {
    color: theme.muted,
    fontWeight: '700',
    fontSize: 16,
  },
  levelChipNumActive: {
    color: theme.accent,
  },
  levelDetail: {
    color: theme.muted,
    fontSize: 12,
    lineHeight: 17,
  },
  sectionLabel: {
    color: theme.muted,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  timeList: {
    gap: 6,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.bg,
  },
  timeRowActive: {
    borderColor: theme.accent,
    backgroundColor: theme.accentSoft,
  },
  timeCategory: {
    color: theme.text,
    fontWeight: '600',
    fontSize: 14,
  },
  timeLabel: {
    color: theme.muted,
    fontWeight: '700',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  timeTextActive: {
    color: theme.accent,
  },
})