import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio'
import type { Chess, Move } from 'chess.js'

let initialized = false
let movePlayer: AudioPlayer | null = null
let capturePlayer: AudioPlayer | null = null
let checkPlayer: AudioPlayer | null = null

export async function initChessSounds(): Promise<void> {
  if (initialized) return
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'mixWithOthers',
    })
    movePlayer = createAudioPlayer(require('../../assets/sounds/move.mp3'))
    capturePlayer = createAudioPlayer(require('../../assets/sounds/capture.mp3'))
    checkPlayer = createAudioPlayer(require('../../assets/sounds/check.mp3'))
    initialized = true
  } catch {
    initialized = false
  }
}

async function replay(player: AudioPlayer | null): Promise<void> {
  if (!player) return
  try {
    await player.seekTo(0)
    player.play()
  } catch {
    // Audio is best-effort on simulators / web.
  }
}

export function playMoveSound(move: Move, chess: Chess): void {
  if (!initialized) return

  if (move.captured) {
    void replay(capturePlayer)
    return
  }
  if (chess.inCheck()) {
    void replay(checkPlayer)
    return
  }
  void replay(movePlayer)
}

export function playGameEndSound(chess: Chess): void {
  if (!initialized) return
  if (chess.isCheckmate()) {
    void replay(checkPlayer)
  }
}