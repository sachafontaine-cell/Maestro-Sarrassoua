// Gemini ears: records what you say (16 kHz WAV, on the phone), then Gemini writes down exactly
// what you said, mistakes and French words included. Much better than the phone's recognizer
// with a learner's accent, and free with a Gemini key. Your turn ends when you tap the mic
// (tap-to-talk) or after a pause (hands-free).
import { MicError, NO_SPEECH_MS, PAUSE_MS, type ListenOpts, type Listening } from './speech'

const RATE = 16000
const MAX_MS = 60000

/** 16-bit mono WAV from Float32 samples. */
export function wav(samples: Float32Array, rate = RATE): Uint8Array {
  const buf = new ArrayBuffer(44 + samples.length * 2)
  const v = new DataView(buf)
  const str = (o: number, t: string) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)) }
  str(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVE'); str(12, 'fmt ')
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true)
  v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 0x7fff, true)
  return new Uint8Array(buf)
}

export const toBase64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s) }

/** Speech or silence, from loudness, against the room's own background noise. */
export class Voice {
  floor = 0.004
  heard = false
  lastSpeech = 0
  /** The quietest level of the last ~2 seconds is the room (or car) noise; speech is well above it. */
  private recent: number[] = []
  frame(rms: number, now: number) {
    this.recent.push(rms)
    if (this.recent.length > 8) this.recent.shift()
    this.floor = Math.max(0.003, Math.min(...this.recent))
    const speaking = this.recent.length >= 2 && rms > Math.max(0.015, this.floor * 2.8)
    if (speaking) { this.heard = true; this.lastSpeech = now }
    return speaking
  }
}

/** Microphone names that are a car kit or Bluetooth headset (Chrome on Android lists them by name). */
export const isBluetoothMic = (label: string) => /bluetooth|\bbt\b|headset|hands[- ]?free|car\b|sco\b/i.test(label)

/**
 * The phone's own microphone, when a Bluetooth one (the car) is connected. Opening a Bluetooth
 * mic switches the car to "phone call" mode (the beep), and switching back cuts the tutor off.
 * With the phone's mic, the car stays in normal audio mode. Undefined = let the phone choose.
 */
let micCache: string | undefined
/** Was the last recording made with a Bluetooth mic? (Then Bluetooth needs time to switch back.)
 *  Unknown until the first recording: assume yes, to be safe. */
let bluetoothRisk = true
export const usedBluetoothMic = () => bluetoothRisk
export async function phoneMicId(): Promise<string | undefined> {
  try {
    const list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput')
    if (!list.some((d) => isBluetoothMic(d.label))) { if (list.some((d) => d.label)) bluetoothRisk = false; return undefined }
    const own = list.find((d) => /speaker|built-?in|phone|bottom|internal/i.test(d.label) && !isBluetoothMic(d.label))
      ?? list.find((d) => d.deviceId !== 'default' && d.deviceId !== 'communications' && d.label && !isBluetoothMic(d.label))
    micCache = own?.deviceId ?? micCache
    bluetoothRisk = !own
    return own?.deviceId
  } catch { return micCache }
}

export function makeEars(transcribe: (wavBase64: string, lang: string) => Promise<string>, onState?: (s: 'listening' | 'writing') => void, avoidBluetooth: () => boolean = () => true) {
  return (o: ListenOpts): Listening => {
    let stopped = false, cancelled = false, settled = false
    let resolve!: (s: string) => void, reject!: (e: unknown) => void
    const result = new Promise<string>((ok, no) => { resolve = ok; reject = no })
    const chunks: Float32Array[] = []
    const voice = new Voice()
    const t0 = Date.now()
    let cleanup = () => {}
    const end = async () => {
      if (settled) return
      settled = true
      cleanup()
      if (cancelled || !voice.heard) { resolve(''); return }
      const all = new Float32Array(chunks.reduce((a, c) => a + c.length, 0))
      let off = 0
      for (const c of chunks) { all.set(c, off); off += c.length }
      onState?.('writing')
      o.onInterim?.('…')
      try { resolve((await transcribe(toBase64(wav(all)), o.lang)).trim()) } catch (e) { reject(e) }
    }
    ;(async () => {
      let stream: MediaStream
      try {
        const deviceId = avoidBluetooth() ? await phoneMicId() : undefined
        if (!avoidBluetooth()) bluetoothRisk = true
        stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true, ...(deviceId ? { deviceId: { exact: deviceId } } : {}) } })
      } catch (e) {
        settled = true
        const name = (e as { name?: string })?.name
        reject(new MicError(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'other', name === 'NotFoundError' ? 'No microphone found.' : 'The microphone is blocked for this app.'))
        return
      }
      if (cancelled || settled) { stream.getTracks().forEach((t) => t.stop()); settled = true; resolve(''); return }
      const ctx = new AudioContext({ sampleRate: RATE })
      const src = ctx.createMediaStreamSource(stream)
      const proc = ctx.createScriptProcessor(4096, 1, 1)
      const mute = ctx.createGain(); mute.gain.value = 0
      proc.onaudioprocess = (ev) => {
        if (settled) return
        const d = new Float32Array(ev.inputBuffer.getChannelData(0))
        chunks.push(d)
        let sum = 0
        for (let i = 0; i < d.length; i++) sum += d[i] * d[i]
        const now = Date.now()
        if (voice.frame(Math.sqrt(sum / d.length), now)) o.onSpeech?.()
        if (stopped) { void end(); return }
        const pausedLongEnough = !o.untilStopped && voice.heard && now - voice.lastSpeech > PAUSE_MS
        const nobody = !o.untilStopped && !voice.heard && now - t0 > NO_SPEECH_MS
        if (pausedLongEnough || nobody || now - t0 > MAX_MS) void end()
      }
      src.connect(proc); proc.connect(mute); mute.connect(ctx.destination)
      onState?.('listening')
      o.onInterim?.('')
      cleanup = () => { proc.onaudioprocess = null; try { src.disconnect(); proc.disconnect() } catch { /* gone */ } stream.getTracks().forEach((t) => t.stop()); void ctx.close() }
    })()
    return {
      result,
      stop() { stopped = true; setTimeout(() => void end(), 400) },
      cancel() { cancelled = true; void end() },
    }
  }
}
