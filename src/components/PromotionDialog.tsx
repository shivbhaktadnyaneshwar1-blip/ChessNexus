import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import type { Color, PieceSymbol } from 'chess.js'
import { pieceGlyph } from '../chess/pieces'
import { theme } from '../theme'

const OPTIONS: PieceSymbol[] = ['q', 'r', 'b', 'n']

interface PromotionDialogProps {
  color: Color
  visible: boolean
  onPick: (piece: PieceSymbol) => void
  onCancel: () => void
}

export function PromotionDialog({ color, visible, onPick, onCancel }: PromotionDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Promote pawn</Text>
          <Text style={styles.subtitle}>Choose a piece</Text>
          <View style={styles.options}>
            {OPTIONS.map((piece) => (
              <Pressable
                key={piece}
                style={styles.option}
                onPress={() => onPick(piece)}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.glyph,
                    color === 'w' ? styles.whitePiece : styles.blackPiece,
                  ]}
                >
                  {pieceGlyph(color, piece)}
                </Text>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={onCancel} accessibilityRole="button">
            <Text style={styles.cancel}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 12, 18, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: theme.panel,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.border,
    padding: 22,
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
  },
  title: {
    color: theme.text,
    fontSize: 20,
    fontWeight: '700',
  },
  subtitle: {
    color: theme.muted,
    marginTop: 4,
    marginBottom: 16,
  },
  options: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  option: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: theme.squareDark,
    borderWidth: 1,
    borderColor: theme.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: {
    fontSize: 34,
  },
  whitePiece: {
    color: theme.whitePiece,
    textShadowColor: theme.whitePieceStroke,
    textShadowRadius: 2,
  },
  blackPiece: {
    color: theme.blackPiece,
  },
  cancel: {
    color: theme.muted,
    textDecorationLine: 'underline',
  },
})