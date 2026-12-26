type Effect =
  | 'start'
  | 'pickup'
  | 'grow'
  | 'pause'
  | 'resume'
  | 'gameOver'
  | 'pellet'
  | 'power'
  | 'frightened'
  | 'ghost'
  | 'win'

let context: AudioContext | null = null

export function isArcadeSoundEnabled() {
  return localStorage.getItem('pixel-arcade-sound') === 'on'
}

export function setArcadeSoundEnabled(enabled: boolean) {
  localStorage.setItem('pixel-arcade-sound', enabled ? 'on' : 'off')
  if (enabled) unlockArcadeAudio()
}

export function unlockArcadeAudio() {
  if (!isArcadeSoundEnabled()) return
  if (!context) context = new AudioContext()
  if (context.state === 'suspended') void context.resume()
}

function tone(frequency: number, duration: number, type: OscillatorType, offset = 0, volume = 0.055) {
  if (!isArcadeSoundEnabled()) return
  if (!context) context = new AudioContext()
  if (context.state === 'suspended') void context.resume()
  const start = context.currentTime + offset
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
  oscillator.connect(gain)
  gain.connect(context.destination)
  oscillator.start(start)
  oscillator.stop(start + duration)
}

export function playArcadeEffect(effect: Effect) {
  if (!isArcadeSoundEnabled()) return
  unlockArcadeAudio()
  switch (effect) {
    case 'start':
      tone(220, .09, 'square'); tone(330, .09, 'square', .09); tone(440, .12, 'square', .18)
      break
    case 'pickup':
    case 'pellet':
      tone(520, .045, 'square'); tone(660, .04, 'square', .035)
      break
    case 'grow':
      tone(660, .055, 'square'); tone(880, .07, 'square', .05)
      break
    case 'pause':
      tone(330, .08, 'triangle'); tone(220, .09, 'triangle', .08)
      break
    case 'resume':
      tone(330, .07, 'square'); tone(440, .09, 'square', .07)
      break
    case 'gameOver':
      tone(330, .12, 'sawtooth'); tone(260, .12, 'sawtooth', .12); tone(180, .18, 'sawtooth', .24)
      break
    case 'power':
    case 'frightened':
      tone(180, .09, 'square'); tone(240, .09, 'square', .09); tone(360, .12, 'square', .18)
      break
    case 'ghost':
      tone(880, .08, 'square'); tone(660, .08, 'square', .08); tone(440, .12, 'square', .16)
      break
    case 'win':
      tone(440, .09, 'square'); tone(554, .09, 'square', .09); tone(659, .09, 'square', .18); tone(880, .2, 'square', .27)
      break
  }
}
