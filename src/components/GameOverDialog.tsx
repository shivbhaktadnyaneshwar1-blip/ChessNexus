import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { theme } from '../theme'
import type { GameStatus } from '../hooks/useChessGame'

type Props = {
  visible: boolean
  status: GameStatus
  onNewGame: () => void
}

export function GameOverDialog({ visible, status, onNewGame }: Props) {
  if (!visible) return null

  const title =
    status.kind === 'checkmate'
      ? 'Checkmate'
      : status.kind === 'timeout'
        ? 'Time'
      : status.kind === 'draw'
        ? 'Draw'
        : 'Game over'

  const subtitle =
    status.kind === 'checkmate'
      ? status.message.replace(/^Checkmate — /, '')
      : status.message

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onNewGame}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          <Pressable style={styles.primaryBtn} onPress={onNewGame}>
            <Text style={styles.primaryLabel}>New game</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: theme.panel,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.border,
    padding: 24,
    gap: 12,
    alignItems: 'center',
  },
  title: {
    color: theme.text,
    fontSize: 26,
    fontWeight: '700',
  },
  subtitle: {
    color: theme.muted,
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
  primaryBtn: {
    marginTop: 8,
    width: '100%',
    backgroundColor: theme.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryLabel: {
    color: '#0c1118',
    fontWeight: '700',
    fontSize: 16,
  },
})