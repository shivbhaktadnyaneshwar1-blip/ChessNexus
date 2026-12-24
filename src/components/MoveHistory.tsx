import './MoveHistory.css'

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
    <div className="move-history">
      <h3>Moves</h3>
      {pairs.length === 0 ? (
        <p className="move-empty">No moves yet</p>
      ) : (
        <ol className="move-list">
          {pairs.map((row) => (
            <li key={row.num}>
              <span className="move-num">{row.num}.</span>
              <span className="move-san">{row.white}</span>
              {row.black && <span className="move-san">{row.black}</span>}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}