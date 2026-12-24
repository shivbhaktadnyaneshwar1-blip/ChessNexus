import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { theme } from '../theme'

interface MoveHistoryProps {
  history: string[]
}

export function MoveHistory({ history }: MoveHistoryProps) {
  const pairs: { num: number; white: string; black?: string }[] = []
  for (let i = 0; i < history.length; i += 2) {
    pairs.push({
      num: i / 2 + 1,
      white: history[i],
      black: history[i + 1],
    })
  }

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Moves</Text>
      {pairs.length === 0 ? (
        <Text style={styles.empty}>No moves yet</Text>
      ) : (
        <ScrollView style={styles.scroll} nestedScrollEnabled>
          {pairs.map((row) => (
            <View key={row.num} style={styles.row}>
              <Text style={styles.num}>{row.num}.</Text>
              <Text style={styles.san}>{row.white}</Text>
              <Text style={styles.san}>{row.black ?? ''}</Text>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: theme.panel,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 16,
    padding: 14,
  },
  title: {
    color: theme.muted,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  empty: {
    color: theme.muted,
    fontSize: 14,
  },
  scroll: {
    maxHeight: 200,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.border,
  },
  num: {
    width: 28,
    color: theme.muted,
    fontFamily: 'monospace',
    fontSize: 13,
  },
  san: {
    flex: 1,
    color: theme.text,
    fontFamily: 'monospace',
    fontSize: 13,
  },
})