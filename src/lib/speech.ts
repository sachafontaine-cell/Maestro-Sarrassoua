// The phone's own voice tools (Web Speech API in Chrome): speech recognition for what you say,
// speech synthesis for the tutor. Both run sentence by sentence; nothing here needs the AI.

// ---------------- Voices

export type VoiceLang = 'es-MX' | 'es-CO' | 'en-US'

let voiceList: SpeechSynthesisVoice[] = []
const synth = () => (typeof speechSynthesis !== 'undefined' ? speechSynthesis : null)

/** The phone's voices (Chrome loads them a moment after start). */
export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const s = synth()
  if (!s) return Promise.resolve([])
  voiceList = s.getVoices()
  if (voiceList.length) return Promise.resolve(voiceList)
  return new Promise((resolve) => {
    const done = () => { voiceList = s.getVoices(); resolve(voiceList) }
    s.addEventListener('voiceschanged', done, { once: true })
    setTimeout(done, 1500)
  })
}
export const voices = () => voiceList

/** How well a voice fits an accent: same country first, then Latin American Spanish, Spain last. */
export function voiceScore(v: Pick<SpeechSynthesisVoice, 'lang' | 'name' | 'localService'>, want: VoiceLang): number {
  const lang = v.lang.replace('_', '-').toLowerCase()
  const w = want.toLowerCase()
  let s = 0
  if (w.startsWith('en')) {
    if (!lang.startsWith('en')) return -1
    s = lang === 'en-us' ? 50 : lang === 'en-gb' ? 40 : 30
  } else {
    if (!lang.startsWith('es')) return -1
    if (lang === w) s = 100
    else if (lang === 'es-us' || lang === 'es-419') s = 70
    else if (lang === 'es-mx' || lang === 'es-co') s = 60
    else if (lang === 'es-es') s = 20
    else s = 40
  }
  if (/google/i.test(v.name)) s += 6
  if (/natural|neural|enhanced|premium/i.test(v.name)) s += 4
  if (v.localService) s += 2
  return s
}

export function bestVoice(want: VoiceLang, chosen?: string, list = voiceList): SpeechSynthesisVoice | undefined {
  if (chosen) { const v = list.find((x) => x.name === chosen); if (v) return v }
  let best: SpeechSynthesisVoice | undefined, score = -1
  for (const v of list) { const s = voiceScore(v, want); if (s > score) { best = v; score = s } }
  return score >= 0 ? best : undefined
}
export const voicesFor = (want: VoiceLang, list = voiceList) =>
  list.filter((v) => voiceScore(v, want) >= 0).sort((a, b) => voiceScore(b, want) - voiceScore(a, want))

// ---------------- Speaking

export interface SayOpts { lang: VoiceLang; voice?: SpeechSynthesisVoice; rate: number }

/** Text in pieces of up to `max` characters, cut only at sentence ends (or commas, for very long
 *  sentences): fewer pieces means fewer gaps for anything to cut into. */
export function chunks(text: string, max = 220): string[] {
  const out: string[] = []
  let cur = ''
  const push = (s: string) => { if (!s) return; if (cur && (cur + ' ' + s).length > max) { out.push(cur); cur = s } else cur = cur ? `${cur} ${s}` : s }
  for (const sentence of text.split(/(?<=[.!?…])\s+/)) {
    let s = sentence.trim()
    while (s.length > max) {
      const cut = s.lastIndexOf(',', max) > 40 ? s.lastIndexOf(',', max) + 1 : s.lastIndexOf(' ', max)
      push(s.slice(0, cut > 0 ? cut : max).trim()); s = s.slice(cut > 0 ? cut : max).trim()
    }
    push(s)
  }
  if (cur) out.push(cur)
  return out
}

let speakGen = 0

// What the app said lately: the phone's mic can pick up the tail of it from the car's speakers
// (Bluetooth audio arrives late), so it must not be taken for the learner speaking.
const spokenLog: { text: string; at: number }[] = []
export function recentSpeech(ms = 20000, now = Date.now()): string {
  while (spokenLog.length && now - spokenLog[0].at > 60000) spokenLog.shift()
  return spokenLog.filter((x) => now - x.at <= ms).map((x) => x.text).join(' ')
}
const words = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zñ0-9' ]+/g, ' ').split(/\s+/).filter(Boolean)
/**
 * Removes the app's own voice from what was heard: the last 4+ words the app said, heard at the
 * start (or as all of it). Shorter or earlier overlaps are kept: answering "el baño" to
 * "¿la cocina o el baño?", or repeating a correction she made mid-sentence, is you speaking.
 */
export function stripEcho(heard: string, spoken: string): string {
  const h = words(heard), sp = words(spoken)
  if (h.length < 4 || sp.length < 4) return heard
  const said = ` ${sp.join(' ')} `
  let n = 0 // longest prefix of what was heard that the app said word for word
  // Only the very end of what she said can still be playing when the mic opens.
  for (let k = Math.min(h.length, sp.length); k >= 4; k--) if (said.endsWith(` ${h.slice(0, k).join(' ')} `)) { n = k; break }
  if (!n) return heard
  // Keep the learner's own words after the echo, in their original spelling.
  const orig = heard.trim().split(/\s+/)
  return orig.length === h.length ? orig.slice(n).join(' ') : h.slice(n).join(' ')
}

/** Speaks one piece of text; resolves when done (or stopped). */
export function speakOne(text: string, o: SayOpts): Promise<void> {
  const s = synth()
  if (!s || !text.trim()) return Promise.resolve()
  const gen = speakGen
  return chunks(text).reduce<Promise<void>>((p, part) => p.then(() => gen !== speakGen ? undefined : new Promise<void>((done) => {
    const u = new SpeechSynthesisUtterance(part)
    u.lang = o.voice?.lang ?? o.lang
    if (o.voice) u.voice = o.voice
    u.rate = o.rate
    // Chrome sometimes never fires "end": a safety timer based on the length, which waits
    // longer while the phone says it's still speaking (Bluetooth is slower), up to 60 s.
    let t: ReturnType<typeof setTimeout>
    const started = Date.now()
    const check = () => { if (s.speaking && Date.now() - started < 60000) t = setTimeout(check, 400); else done() }
    t = setTimeout(check, (2500 + part.length * 95) / Math.max(0.5, o.rate))
    const finish = () => { clearTimeout(t); spokenLog.push({ text: part, at: Date.now() }); done() }
    u.onend = finish
    u.onerror = finish
    if (s.paused) s.resume()
    s.speak(u)
  })), Promise.resolve())
}

/** Resolves once the phone has been silent for `ms` (it can report "done" a little early). */
export function whenQuiet(ms: number): Promise<void> {
  const s = synth()
  return new Promise((ok) => {
    let quietSince = s?.speaking ? 0 : Date.now()
    const t0 = Date.now()
    const tick = () => {
      if (s?.speaking) quietSince = 0
      else if (!quietSince) quietSince = Date.now()
      if ((quietSince && Date.now() - quietSince >= ms) || Date.now() - t0 > 20000) ok()
      else setTimeout(tick, 100)
    }
    tick()
  })
}

/** When the microphone was last closed (Bluetooth needs a moment to switch back to audio). */
let micClosedAt = 0
export const noteMicClosed = () => { micClosedAt = Date.now() }
export const sinceMicClosed = () => (micClosedAt ? Date.now() - micClosedAt : Infinity)

/** Stops speaking right away (and anything queued). */
export function stopSpeaking() {
  speakGen++
  synth()?.cancel()
}
export const isSpeaking = () => !!synth()?.speaking

/**
 * A queue the streaming tutor reply is pushed into sentence by sentence. `drain()` resolves
 * when everything pushed so far has been spoken.
 */
export class SpeakQueue {
  private chain: Promise<void> = Promise.resolve()
  private gen = speakGen
  started = false
  onStart: () => void = () => {}
  constructor(private opts: (lang: 'es' | 'en') => SayOpts) {}
  push(text: string, lang: 'es' | 'en') {
    this.chain = this.chain.then(() => {
      if (this.gen !== speakGen) return
      if (!this.started) { this.started = true; this.onStart() }
      return speakOne(text, this.opts(lang))
    })
  }
  drain() { return this.chain }
}

/** Chrome on Android only lets a page speak after a tap: call this inside the tap. */
export function unlockSpeech() {
  const s = synth()
  if (!s) return
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; s.speak(u) } catch { /* ignore */ }
}

// ---------------- Listening

type Rec = {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number
  start(): void; stop(): void; abort(): void
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  onspeechstart?: (() => void) | null
}
const RecCtor = (): (new () => Rec) | undefined => {
  if (typeof window === 'undefined') return undefined
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}
export const canListen = () => !!RecCtor()

export class MicError extends Error {
  constructor(public code: 'denied' | 'unsupported' | 'network' | 'other', msg: string) { super(msg) }
}

export interface ListenOpts {
  lang: string
  /** Keep listening through pauses until stop() (tap-to-talk). Otherwise ends at the first pause. */
  untilStopped: boolean
  onInterim?: (text: string) => void
  onSpeech?: () => void
}

export interface Listening {
  /** What was said (empty if nothing). */
  result: Promise<string>
  /** Finish now and keep what was heard. */
  stop(): void
  /** Finish now and drop it. */
  cancel(): void
}

/**
 * Joins recognition results. Chrome on Android repeats what it already said in later results
 * ("hola" → "hola que tal"), so a result that starts with the text so far replaces it.
 */
export function mergeHeard(prev: string, next: string): string {
  const a = prev.trim(), b = next.trim()
  if (!a) return b
  if (!b) return a
  const na = a.toLowerCase(), nb = b.toLowerCase()
  if (nb.startsWith(na)) return b
  if (na.endsWith(nb) || na.includes(nb)) return a
  return `${a} ${b}`
}

/** How long a pause ends your turn in hands-free mode, and how long it waits for you to start. */
export const PAUSE_MS = 2000
export const NO_SPEECH_MS = 9000

/** Listens with the phone's own recognizer (Google, in Chrome), without gaps between pauses. */
export function phoneListen(o: ListenOpts): Listening {
  const Ctor = RecCtor()
  if (!Ctor) {
    const err = new MicError('unsupported', 'Speech recognition isn’t available in this browser. Use Chrome, or type your answer.')
    return { result: Promise.reject(err), stop() {}, cancel() {} }
  }
  let done = '' // from recognizers that already ended (Android stops after a long silence)
  let finals = ''
  let interim = ''
  let stopped = false
  let cancelled = false
  let rec: Rec | null = null
  let resolve!: (s: string) => void, reject!: (e: unknown) => void
  const result = new Promise<string>((ok, no) => { resolve = ok; reject = no })
  let settled = false
  const text = () => mergeHeard(mergeHeard(done, finals), interim).replace(/\s+/g, ' ').trim()
  const finish = () => { if (settled) return; settled = true; clearInterval(watch); resolve(cancelled ? '' : text()) }
  let restarts = 0
  const t0 = Date.now()
  let lastHeard = 0

  const start = () => {
    const r = new Ctor()
    rec = r
    finals = ''; interim = ''
    r.lang = o.lang
    // Continuous: it keeps listening through your pauses, so no word falls into a restart gap.
    r.continuous = true
    r.interimResults = true
    r.maxAlternatives = 1
    r.onspeechstart = () => o.onSpeech?.()
    r.onresult = (e) => {
      let fin = '', mid = ''
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) fin = mergeHeard(fin, res[0].transcript); else mid = mergeHeard(mid, res[0].transcript)
      }
      finals = fin; interim = mid
      if (fin || mid) { lastHeard = Date.now(); o.onSpeech?.() }
      o.onInterim?.(text())
    }
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        settled = true; clearInterval(watch)
        reject(new MicError('denied', 'The microphone is blocked for this app.'))
      } else if (e.error === 'network') {
        settled = true; clearInterval(watch)
        reject(new MicError('network', 'Speech recognition needs the internet. Check the connection.'))
      } else if (e.error === 'audio-capture') {
        settled = true; clearInterval(watch)
        reject(new MicError('other', 'No microphone found.'))
      }
      // "no-speech" and "aborted" just end; onend decides.
    }
    r.onend = () => {
      if (settled) return
      done = mergeHeard(done, mergeHeard(finals, interim)); finals = ''; interim = ''
      const handsFreeWaiting = !o.untilStopped && Date.now() - t0 < NO_SPEECH_MS && !lastHeard
      if ((o.untilStopped || handsFreeWaiting) && !stopped && !cancelled && restarts < 40) { restarts++; try { start() } catch { finish() } return }
      finish()
    }
    try { r.start() } catch { finish() }
  }
  // Hands-free: your turn ends after a pause, not at the first breath.
  const watch = setInterval(() => {
    if (o.untilStopped || settled) return
    const now = Date.now()
    if ((lastHeard && now - lastHeard > PAUSE_MS) || (!lastHeard && now - t0 > NO_SPEECH_MS)) { stopped = true; try { rec?.stop() } catch { finish() } setTimeout(finish, 1200) }
  }, 250)
  start()
  return {
    result,
    stop() { stopped = true; try { rec?.stop() } catch { finish() } setTimeout(finish, 1200) },
    cancel() { cancelled = true; stopped = true; try { rec?.abort() } catch { /* gone */ } finish() },
  }
}

/** Which ears: Gemini (records you, then writes down exactly what you said) or the phone's. */
let geminiEars: ((o: ListenOpts) => Listening) | null = null
/** Whether the mic in use may be the car's Bluetooth one (then pauses are longer). The phone's
 *  own recognizer always uses the default mic, so it counts as a risk. */
let btRisk: () => boolean = () => true
export function setBluetoothRisk(fn: () => boolean) { btRisk = fn }
export const bluetoothRisk = () => (geminiEars ? btRisk() : true)
export function useGeminiEars(fn: ((o: ListenOpts) => Listening) | null) { geminiEars = fn }

export function listen(o: ListenOpts): Listening {
  return geminiEars ? geminiEars(o) : phoneListen(o)
}
