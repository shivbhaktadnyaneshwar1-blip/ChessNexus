import { StyleSheet, Text, View } from 'react-native'
import { formatClock } from '../chess/timeControls'
import { theme } from '../theme'

type Props = {
  whiteMs: number
  blackMs: number
  activeColor: 'w' | 'b'
  lowTime?: boolean
}

export function ChessClock({ whiteMs, blackMs, activeColor, lowTime }: Props) {
  return (
    <View style={styles.row}>
      <ClockSide
        label="Black"
        ms={blackMs}
        active={activeColor === 'b'}
        low={!!lowTime && blackMs < 20_000}
      />
      <ClockSide
        label="White"
        ms={whiteMs}
        active={activeColor === 'w'}
        low={!!lowTime && whiteMs < 20_000}
      />
    </View>
  )
}

function ClockSide({
  label,
  ms,
  active,
  low,
}: {
  label: string
  ms: number
  active: boolean
  low: boolean
}) {
  return (
    <View style={[styles.side, active && styles.sideActive, low && styles.sideLow]}>
      <Text style={styles.sideLabel}>{label}</Text>
      <Text style={[styles.sideTime, active && styles.sideTimeActive, low && styles.sideTimeLow]}>
        {formatClock(ms)}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  side: {
    flex: 1,
    backgroundColor: theme.panel,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 2,
  },
  sideActive: {
    borderColor: theme.accent,
    backgroundColor: theme.accentSoft,
  },
  sideLow: {
    borderColor: theme.danger,
  },
  sideLabel: {
    color: theme.muted,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  sideTime: {
    color: theme.text,
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  sideTimeActive: {
    color: theme.accent,
  },
  sideTimeLow: {
    color: theme.danger,
  },
})