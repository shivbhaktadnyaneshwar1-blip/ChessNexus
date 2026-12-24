/** FIDE/Lichess-style time control presets (initial minutes + increment seconds). */
export type TimeControlId =
  | 'unlimited'
  | 'bullet_1_0'
  | 'bullet_2_1'
  | 'blitz_3_0'
  | 'blitz_3_2'
  | 'blitz_5_0'
  | 'rapid_10_0'
  | 'classical_30_0'

export interface TimeControl {
  id: TimeControlId
  /** Bullet, Blitz, Rapid, Classical, Casual */
  category: string
  /** Standard pairing label, e.g. 3+2 */
  label: string
  initialMs: number
  incrementMs: number
}

export const TIME_CONTROLS: TimeControl[] = [
  {
    id: 'unlimited',
    category: 'Casual',
    label: 'Unlimited',
    initialMs: 0,
    incrementMs: 0,
  },
  {
    id: 'bullet_1_0',
    category: 'Bullet',
    label: '1+0',
    initialMs: 60_000,
    incrementMs: 0,
  },
  {
    id: 'bullet_2_1',
    category: 'Bullet',
    label: '2+1',
    initialMs: 120_000,
    incrementMs: 1_000,
  },
  {
    id: 'blitz_3_0',
    category: 'Blitz',
    label: '3+0',
    initialMs: 180_000,
    incrementMs: 0,
  },
  {
    id: 'blitz_3_2',
    category: 'Blitz',
    label: '3+2',
    initialMs: 180_000,
    incrementMs: 2_000,
  },
  {
    id: 'blitz_5_0',
    category: 'Blitz',
    label: '5+0',
    initialMs: 300_000,
    incrementMs: 0,
  },
  {
    id: 'rapid_10_0',
    category: 'Rapid',
    label: '10+0',
    initialMs: 600_000,
    incrementMs: 0,
  },
  {
    id: 'classical_30_0',
    category: 'Classical',
    label: '30+0',
    initialMs: 1_800_000,
    incrementMs: 0,
  },
]

export const DEFAULT_TIME_CONTROL_ID: TimeControlId = 'blitz_3_0'

export function getTimeControl(id: TimeControlId): TimeControl {
  return TIME_CONTROLS.find((t) => t.id === id) ?? TIME_CONTROLS[3]
}

export function formatClock(ms: number): string {
  if (ms <= 0) return '0:00'
  const totalSec = Math.ceil(ms / 1000)
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  if (m >= 60) {
    const h = Math.floor(m / 60)
    const rm = m % 60
    return `${h}:${rm.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }
  return `${m}:${s.toString().padStart(2, '0')}`
}