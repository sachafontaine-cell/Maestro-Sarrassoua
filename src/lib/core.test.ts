import { describe, expect, it } from 'vitest'
import { ReplyParser, parseNotes } from './reply'
import { command } from './commands'
import { grade, norm } from './grade'
import { AFTER_SUCCESS, DAY, dueCards, newCard, review } from './srs'
import { usd, totals } from './cost'
import { blendLevel, levelLabel, levelProgress, parseLevel, pickScenario, readyForStage2, streak, weakness, rankWeak, priorFrom, PRIOR } from './plan'
import { bestVoice, chunks, voiceScore } from './speech'
import { flattenSystem } from './ai'
import { parseRecap, localRecap } from './session'
import { parsePart, levelFrom, PARTS } from './placement'
import { sessionBlock, TUTOR } from './prompts'
import type { Mistake, SessionRec } from './model'

const sess = (p: Partial<SessionRec>): SessionRec => ({ id: Math.random().toString(36), at: Date.now(), stage: 1, scenario: 'tasks', handsFree: false, minutes: 15, turns: 10, myWords: 100, tutorWords: 90, reviewed: 0, reviewOk: 0, mistakes: 2, big: 1, asks: 0, fixes: [], words: [], completed: true, ...p })
const mis = (p: Partial<Mistake>): Mistake => ({ id: Math.random().toString(36), at: Date.now(), session: 's', stage: 1, type: 'verb', said: 'yo va', fix: 'yo voy', why: '', big: false, ...p })

describe('tutor reply stream', () => {
  it('speaks each sentence as soon as it is complete, and reads the notes', () => {
    const heard: string[] = []
    const p = new ReplyParser((s) => heard.push(`${s.lang}:${s.text}`))
    const text = '<say>¡Hola! ¿Qué hizo ayer?</say>\n<notes>{"m":[{"t":"verb","said":"yo va","fix":"yo voy","why":"ir","big":true,"ask":true}],"struggle":false,"done":false,"new":[{"es":"la llave","en":"the faucet"}]}</notes>'
    // Stream it in small pieces.
    for (let i = 0; i < text.length; i += 3) {
      p.push(text.slice(i, i + 3))
      if (i === 9) expect(heard).toEqual(['es:¡Hola!']) // after "<say>¡Hola! " arrives
    }
    const { segs, notes } = p.end()
    expect(heard).toEqual(['es:¡Hola!', 'es:¿Qué hizo ayer?'])
    expect(segs).toEqual([{ text: '¡Hola! ¿Qué hizo ayer?', lang: 'es' }])
    expect(notes.mistakes).toEqual([{ type: 'verb', said: 'yo va', fix: 'yo voy', why: 'ir', big: true, ask: true }])
    expect(notes.words).toEqual([{ es: 'la llave', en: 'the faucet' }])
  })
  it('handles English explanations and a forgotten format', () => {
    const p = new ReplyParser()
    p.push('<say lang="en">It means: what did you do?</say><say>¿Qué hizo usted?</say><notes>{"m":[]}</notes>')
    expect(p.end().segs).toEqual([{ text: 'It means: what did you do?', lang: 'en' }, { text: '¿Qué hizo usted?', lang: 'es' }])
    const q = new ReplyParser()
    q.push('Muy bien. ¿Y usted? <notes>{"m":[]}</notes>')
    expect(q.end().segs).toEqual([{ text: 'Muy bien. ¿Y usted?', lang: 'es' }])
  })
  it('never reads the notes aloud, even without </say>', () => {
    const p = new ReplyParser()
    p.push('<say>Claro. <notes>{"m":[],"done":true}</notes>')
    const r = p.end()
    expect(r.segs).toEqual([{ text: 'Claro.', lang: 'es' }])
    expect(r.notes.done).toBe(true)
  })
  it('survives broken notes', () => {
    expect(parseNotes('<notes>{not json</notes>').mistakes).toEqual([])
    expect(parseNotes('<notes>{"m":[{"t":"weird","fix":"nadar"}]}</notes>').mistakes[0].type).toBe('vocab')
  })
})

describe('voice commands', () => {
  it('recognises short commands only', () => {
    expect(command('Repite, por favor.')).toBe('repeat')
    expect(command('Más despacio')).toBe('slower')
    expect(command('mas rapido')).toBe('faster')
    expect(command('En inglés')).toBe('english')
    expect(command('Terminar.')).toBe('end')
    expect(command('Voy a terminar la cocina mañana')).toBe(null)
    expect(command('repite la frase de ayer por favor')).toBe(null)
  })
})

describe('grading spoken answers', () => {
  it('ignores accents, punctuation and filler, forgives small slips', () => {
    expect(norm('¿Qué hizo ayer?')).toBe('que hizo ayer')
    expect(grade('que hizo ayer', '¿Qué hizo ayer?')).toBe('right')
    expect(grade('voy a limpiar la cosina', 'Voy a limpiar la cocina.')).toBe('right')
    expect(grade('la palabra es nadar', 'nadar')).toBe('right')
    expect(grade('nager', 'nadar')).not.toBe('right')
    expect(grade('ahí', 'allá', ['ahí'])).toBe('right')
    expect(grade('', 'nadar')).toBe('wrong')
    expect(grade('yo va a limpiar la cocina', 'Voy a limpiar la cocina.')).not.toBe('wrong')
  })
})

describe('spaced review', () => {
  it('comes back after 1 day, 3 days, 1 week, 2 weeks, 1 month; a miss starts over', () => {
    const t0 = 1_700_000_000_000
    let c = newCard({ cue: 'to swim', answer: 'nadar', type: 'french', source: 'mistake' }, t0)
    expect(c.due).toBe(t0 + DAY)
    const gaps: number[] = []
    let t = c.due
    for (let i = 0; i < 5; i++) { c = review(c, true, 'nadar', t); gaps.push((c.due - t) / DAY); t = c.due }
    expect(gaps).toEqual(AFTER_SUCCESS)
    c = review(c, false, 'nager', t)
    expect(c.step).toBe(0)
    expect(c.lapses).toBe(1)
    expect(c.due).toBe(t + DAY)
  })
  it('picks due items, most-missed first, without duplicates', () => {
    const now = Date.now()
    const a = { ...newCard({ cue: 'a', answer: 'uno', type: 'vocab', source: 'seed' }, now, true), lapses: 0 }
    const b = { ...newCard({ cue: 'b', answer: 'dos', type: 'vocab', source: 'seed' }, now, true), lapses: 3 }
    const dup = { ...newCard({ cue: 'b2', answer: 'Dos', type: 'vocab', source: 'seed' }, now, true) }
    const later = newCard({ cue: 'c', answer: 'tres', type: 'vocab', source: 'seed' }, now)
    expect(dueCards([a, b, dup, later], now).map((c) => c.answer)).toEqual(['dos', 'uno'])
  })
})

describe('cost', () => {
  it('prices Sonnet 5.5 tokens, with cache reads at $0.10/M', () => {
    expect(usd('claude-sonnet-5-5', { input: 1_000_000, cacheWrite: 0, cacheRead: 0, output: 0 })).toBeCloseTo(2)
    expect(usd('claude-sonnet-5-5', { input: 0, cacheWrite: 1_000_000, cacheRead: 1_000_000, output: 1_000_000 })).toBeCloseTo(2.5 + 0.1 + 10)
  })
  it('adds up per session and per month', () => {
    const now = new Date(2026, 10, 26).getTime()
    const u = [
      { id: '1', at: now, session: 'a', kind: 'turn' as const, model: 'm', input: 0, cacheWrite: 0, cacheRead: 0, output: 0, usd: 0.02 },
      { id: '2', at: now, session: 'a', kind: 'recap' as const, model: 'm', input: 0, cacheWrite: 0, cacheRead: 0, output: 0, usd: 0.01 },
      { id: '3', at: new Date(2026, 9, 2).getTime(), session: 'b', kind: 'turn' as const, model: 'm', input: 0, cacheWrite: 0, cacheRead: 0, output: 0, usd: 0.05 },
    ]
    const t = totals(u, now)
    expect(t.thisMonth).toBeCloseTo(0.03)
    expect(t.allTime).toBeCloseTo(0.08)
    expect(t.perSession('a')).toBeCloseTo(0.03)
    expect(t.avgSession).toBeCloseTo(0.04)
  })
})

describe('level, weak spots, scenario, streak, Stage 2', () => {
  it('reads and shows levels', () => {
    expect(parseLevel('A2-')).toBe(1.75)
    expect(parseLevel('B1')).toBe(3)
    expect(parseLevel('nope')).toBe(null)
    expect(levelLabel(1.5)).toBe('A1+')
    expect(levelProgress(1.75)).toEqual({ label: 'A1+', next: 'A2', pct: 0.5 })
    expect(blendLevel(1.5, 2)).toBe(1.58)
  })
  it('starts from the placement findings, then follows real mistakes', () => {
    const now = Date.now()
    expect(rankWeak(weakness([], [], now))[0]).toBe('verb')
    const ms = Array.from({ length: 12 }, () => mis({ type: 'gender', big: true }))
    expect(rankWeak(weakness(ms, [], now))[0]).toBe('gender')
    expect(priorFrom({ placements: [] })).toBe(PRIOR)
    const pr = priorFrom({ placements: [{ at: now, level: 2, label: 'A2', summary: '', weak: ['listening'], scores: { listening: 0.2, verb: 0.9 } }] })
    expect(pr.listening).toBeGreaterThan(pr.verb)
  })
  it('aims today’s scenario at the weakest areas and at what is not practised lately', () => {
    const now = Date.now()
    expect(pickScenario(1, ['french', 'vocab', 'verb', 'listening', 'gender'], {}, now).focus).toEqual(expect.arrayContaining(['french', 'vocab']))
    // Practised yesterday: another scenario with the same focus comes first.
    expect(pickScenario(1, ['french', 'vocab', 'verb', 'listening', 'gender'], { laundry: now - DAY }, now).id).toBe('missing')
    expect(pickScenario(1, ['verb', 'listening', 'vocab', 'french', 'gender'], {}, now).focus).toContain('verb')
    expect(pickScenario(2, ['listening', 'verb', 'vocab', 'french', 'gender'], {}, now).stage).toBe(2)
  })
  it('counts the streak', () => {
    const now = new Date(2026, 10, 26, 12).getTime()
    const day = (d: number) => sess({ at: now - d * DAY })
    expect(streak([day(0), day(1), day(2), day(4)], now)).toBe(3)
    expect(streak([day(1), day(2)], now)).toBe(2) // today not done yet: still alive
    expect(streak([day(2)], now)).toBe(0)
  })
  it('unlocks Stage 2 at A2 with 8 sessions and few big mistakes', () => {
    const eight = Array.from({ length: 8 }, () => sess({ big: 1, turns: 10 }))
    expect(readyForStage2(2.0, eight)).toBe(true)
    expect(readyForStage2(1.9, eight)).toBe(false)
    expect(readyForStage2(2.0, eight.slice(1))).toBe(false)
    expect(readyForStage2(2.0, eight.map((s) => ({ ...s, big: 6 })))).toBe(false)
  })
})

describe('voices', () => {
  const v = (lang: string, name = 'x', localService = true) => ({ lang, name, localService, default: false, voiceURI: name }) as SpeechSynthesisVoice
  it('prefers the country, then Latin American Spanish, Spain last', () => {
    const list = [v('es-ES', 'Spain'), v('es-US', 'Google español de Estados Unidos'), v('es-MX', 'Mexico'), v('en-US', 'English')]
    expect(bestVoice('es-MX', undefined, list)!.name).toBe('Mexico')
    expect(bestVoice('es-CO', undefined, list)!.lang).toBe('es-US')
    expect(bestVoice('en-US', undefined, list)!.name).toBe('English')
    expect(bestVoice('es-MX', 'Spain', list)!.name).toBe('Spain')
    expect(voiceScore(v('fr-FR'), 'es-MX')).toBe(-1)
  })
  it('cuts long text at sentence ends, keeps short ones together', () => {
    const long = 'Hola. ' + 'palabra '.repeat(40) + 'fin.'
    expect(chunks(long).every((c) => c.length <= 220)).toBe(true)
    expect(chunks('Uno. Dos.')).toEqual(['Uno. Dos.']) // short sentences stay together
    expect(chunks('a'.repeat(150) + '. ' + 'b'.repeat(150) + '.').length).toBe(2)
  })
})

describe('AI requests', () => {
  it('the plain form folds app messages into the learner turn', () => {
    expect(flattenSystem([{ role: 'user', content: 'hola' }, { role: 'system', content: 'wrap up' }])).toEqual([{ role: 'user', content: [{ type: 'text', text: 'hola' }, { type: 'text', text: '[App: wrap up]' }] }])
  })
  it('the cached tutor prompt is long enough to cache and never changes', () => {
    expect(TUTOR.length).toBeGreaterThan(4000) // > 512 tokens
    expect(TUTOR).not.toMatch(/\d{4}-\d{2}-\d{2}/)
    const block = sessionBlock({ stage: 2, scenarioId: 'invite', region: 'medellin', level: 2, weak: ['verb', 'listening', 'french', 'vocab', 'gender'], recurring: [mis({})], words: [], handsFree: true, minutes: 13 })
    expect(block).toContain('CATALINA')
    expect(block).toContain('Medellín')
    expect(block).toContain('HANDS-FREE')
    expect(block).toContain('"yo voy"')
  })
  it('reads the recap and the placement result', () => {
    const r = parseRecap('<recap>{"fixes":[{"t":"verb","said":"yo va","fix":"yo voy","en":"I go","said_en":"I goes","why":"ir"}],"cards":[{"cue":"How do you say: I go?","answer":"Voy.","alts":["Yo voy."],"t":"verb"}],"words":[{"es":"la llave","en":"faucet"}],"level":"A2-","note_en":"Good.","note_es":"Bien."}</recap>')!
    expect(r.fixes[0].fix).toBe('yo voy')
    expect(r.fixes[0].en).toBe('I go')
    expect(r.fixes[0].saidEn).toBe('I goes')
    expect(r.cards[0].alts).toEqual(['Yo voy.'])
    expect(r.level).toBe('A2-')
    expect(parseRecap('nothing')).toBe(null)
    const p = parsePart('{"items":[{"id":"s1","score":1.4,"issues":["verb","bogus"],"fix":"Limpio la cocina."}],"note":"ok","cards":[]}', ['s1', 'l1'])!
    expect(p.items).toEqual([{ id: 's1', score: 1, issues: ['verb'], fix: 'Limpio la cocina.' }, { id: 'l1', score: 0, issues: [], fix: '' }])
    expect(parsePart('nothing', ['s1'])).toBe(null)
  })
  it('makes a recap without the AI from the session’s own mistakes', () => {
    const r = localRecap({ mistakes: [mis({}), mis({}), mis({ type: 'french', said: 'nager', fix: 'nadar', big: true })], words: [{ es: 'la llave', en: 'faucet' }] }, Date.now())
    expect(r.fixes.map((f) => f.fix)).toEqual(['yo voy', 'nadar'])
    expect(r.cards.map((c) => c.answer)).toEqual(['yo voy', 'nadar', 'la llave'])
  })
})

import { isGeminiKey, modelOrder } from './gemini'
describe('Gemini', () => {
  it('tells a Gemini key from a Claude key', () => {
    expect(isGeminiKey('AIzaSyA1234567890abcdefghijklmnopqrstu')).toBe(true)
    expect(isGeminiKey('sk-ant-api03-xyz')).toBe(false)
    expect(isGeminiKey(undefined)).toBe(false)
  })
  it('tries the model that answered last first', () => {
    expect(modelOrder('gemini-2.5-flash', ['gemini-3.0-flash', 'gemini-2.5-flash'])).toEqual(['gemini-2.5-flash', 'gemini-3.0-flash'])
  })
})

import { cleanKey } from './gemini'
describe('pasted keys', () => {
  it('drops spaces, line breaks, quotes and invisible characters', () => {
    expect(cleanKey(' "AIzaSyA12345_67890-abc"\n​')).toBe('AIzaSyA12345_67890-abc')
    expect(isGeminiKey(' AIzaSyA1234567890abcdef \n')).toBe(true)
  })
})

describe('placement level, computed on the phone', () => {
  const grade = (score: (lvl: number) => number) => ({ graded: Object.fromEntries(PARTS.map((p, i) => [i, { note: `n${i}`, items: p.items.map((it) => ({ id: it.id, score: score(it.level), issues: it.kind === 'say' && score(it.level) < 0.7 ? ['verb' as const] : [], fix: '' })) }])) })
  it('is the hardest band handled well', () => {
    expect(levelFrom(grade(() => 1)).level).toBe(3)
    expect(levelFrom(grade((l) => (l <= 2 ? 0.8 : 0.2))).level).toBe(2)
    expect(levelFrom(grade((l) => (l <= 1.5 ? 0.8 : l === 2 ? 0.5 : 0))).level).toBe(1.75)
    expect(levelFrom(grade(() => 0)).level).toBe(1)
  })
  it('finds the weak spots and keeps the notes', () => {
    const r = levelFrom(grade((l) => (l <= 1.5 ? 0.9 : 0.3)))
    expect(r.weak[0]).toBe('verb')
    expect(r.summary).toBe('n0 n1 n2')
  })
})

import { ladder, urgency } from './reminders'
describe('daily reminders', () => {
  it('8:30 gives 8:30, 12:30, 18:30 and 21:00', () => {
    expect(ladder('08:30').map((r) => r.at)).toEqual(['08:30', '12:30', '18:30', '21:00'])
  })
  it('gets more urgent through the day', () => {
    const at = (h: number, m = 0) => new Date(2026, 10, 30, h, m)
    expect(urgency('08:30', at(7))).toBe(-1)
    expect(urgency('08:30', at(8, 30))).toBe(0)
    expect(urgency('08:30', at(13))).toBe(1)
    expect(urgency('08:30', at(19))).toBe(2)
    expect(urgency('08:30', at(22))).toBe(3)
  })
})

import { tokens, glossFor, glossCue, parseGloss } from './gloss'
describe('tap a word', () => {
  it('cuts a line into words and finds their meaning', () => {
    expect(tokens('¿Qué compró, usted?').filter((t) => t.word).map((t) => t.text)).toEqual(['Qué', 'compró', 'usted'])
    const g = [{ w: 'compró', en: 'you bought', note: 'comprar · past · usted' }, { w: 'la aspiradora', en: 'the vacuum' }]
    expect(glossFor(g, 'Compró')?.en).toBe('you bought')
    expect(glossFor(g, 'aspiradora')?.en).toBe('the vacuum')
    expect(glossFor(g, 'la')).toBeUndefined() // a small word inside an expression isn't the expression
    expect(glossCue(g[0])).toBe('you bought (past, usted)')
    expect(parseGloss('{"en":"the kitchen","note":""}')).toEqual({ en: 'the kitchen' })
    expect(parseNotes('<notes>{"m":[],"gloss":[{"w":"fue","en":"you went","note":"ir · past · usted"}]}</notes>').gloss[0].w).toBe('fue')
  })
})

import { mergeHeard } from './speech'
import { wav, Voice } from './ears'
describe('hearing', () => {
  it('joins results without repeating words (Chrome on Android repeats them)', () => {
    expect(mergeHeard('', 'hola')).toBe('hola')
    expect(mergeHeard('hola', 'hola qué tal')).toBe('hola qué tal')
    expect(mergeHeard('hola qué tal', 'qué tal')).toBe('hola qué tal')
    expect(mergeHeard('ayer fui', 'al mercado')).toBe('ayer fui al mercado')
  })
  it('records 16 kHz mono WAV', () => {
    const w = wav(new Float32Array([0, 0.5, -0.5, 1]))
    const v = new DataView(w.buffer)
    expect(String.fromCharCode(...w.slice(0, 4))).toBe('RIFF')
    expect(v.getUint32(24, true)).toBe(16000)
    expect(w.length).toBe(44 + 8)
    expect(v.getInt16(46, true)).toBe(16383)
  })
  it('tells speech from room noise', () => {
    const v = new Voice()
    for (let t = 0; t < 10; t++) expect(v.frame(0.003, t)).toBe(false)
    expect(v.heard).toBe(false)
    expect(v.frame(0.08, 100)).toBe(true)
    expect(v.heard && v.lastSpeech === 100).toBe(true)
  })
})

describe('challenge levels', () => {
  it('grade: lenient accepts close enough and most key words; strict wants it exact', () => {
    expect(grade('voy a limpiar cocina', 'Voy a limpiar la cocina mañana.', [], 'normal')).not.toBe('right')
    expect(grade('voy a limpiar cocina', 'Voy a limpiar la cocina mañana.', [], 'lenient')).toBe('right')
    expect(grade('voy a limpiar la cosina mañana', 'Voy a limpiar la cocina mañana.', [], 'strict')).toBe('right')
    expect(grade('nager', 'nadar', [], 'lenient')).not.toBe('right')
  })
  it('tells the tutor how to speak at each level; Easy by default', () => {
    const base = { stage: 1 as const, scenarioId: 'tasks', region: 'bogota' as const, level: 2, weak: ['verb' as const], recurring: [], words: [], handsFree: false, minutes: 10 }
    const easy = sessionBlock(base)
    expect(easy).toContain('CHALLENGE: EASY')
    expect(easy).toContain('every THIRD reply')
    expect(easy).toContain('level estimate: A2') // A2 + a hair
    expect(sessionBlock({ ...base, challenge: 'medium' })).toContain('every OTHER reply')
    expect(sessionBlock({ ...base, challenge: 'medium' })).toContain('level estimate: A2+')
    expect(sessionBlock({ ...base, challenge: 'hard' })).toContain('level estimate: B1')
  })
  it('reads old saved values', () => {
    expect(challengeOf('standard')).toBe('medium')
    expect(challengeOf('gentle')).toBe('easy')
    expect(challengeOf('mild')).toBe('easy')
    expect(challengeOf('crazy')).toBe('hard')
    expect(challengeOf(undefined)).toBe('easy')
  })
})

import { challengeOf } from './challenge'

import { isBluetoothMic, phoneMicId } from './ears'
describe('car Bluetooth', () => {
  it('recognises a Bluetooth mic by name', () => {
    expect(isBluetoothMic('Bluetooth headset')).toBe(true)
    expect(isBluetoothMic('Toyota Hands-Free')).toBe(true)
    expect(isBluetoothMic('Speakerphone')).toBe(false)
  })
  it('picks the phone’s own mic when the car is connected, and nothing special otherwise', async () => {
    const g = globalThis as unknown as { navigator?: unknown }
    const before = g.navigator
    const set = (labels: string[]) => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices: { enumerateDevices: async () => labels.map((label, i) => ({ kind: 'audioinput', label, deviceId: i === 0 ? 'default' : `id${i}` })) } } })
    set(['Default', 'Speakerphone', 'Headset earpiece', 'Bluetooth headset'])
    expect(await phoneMicId()).toBe('id1')
    set(['Default', 'Speakerphone'])
    expect(await phoneMicId()).toBeUndefined()
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: before })
  })
})

import { SCENARIOS } from './curriculum'
describe('useful phrases', () => {
  it('every scene has 3 phrases with English', () => {
    for (const sc of SCENARIOS) {
      expect(sc.phrases.length, sc.id).toBe(3)
      for (const [es, en] of sc.phrases) expect(es && en && es !== en, sc.id).toBeTruthy()
    }
  })
})

import { SOUNDS, soundOfTheDay, recordTry, pronSummary } from './pron'
import { parsePron } from './gemini'
import { howFar, weekKey } from './howfar'
import type { SessionRec as SR, Mistake as MK } from './model'

describe('sound of the day', () => {
  it('starts with sounds never practised, then the weakest and least recent', () => {
    expect(soundOfTheDay({}).id).toBe(SOUNDS[0].id)
    const now = 100 * DAY
    const all = Object.fromEntries(SOUNDS.map((s) => [s.id, { tries: 10, ok: 9, last: now - DAY }]))
    all.j = { tries: 10, ok: 3, last: now - DAY }
    expect(soundOfTheDay(all, now).id).toBe('j')
    all.j = { tries: 10, ok: 9, last: now - DAY }
    all.u = { tries: 10, ok: 9, last: now - 12 * DAY } // same rate, longer ago
    expect(soundOfTheDay(all, now).id).toBe('u')
  })
  it('records tries and sums them up; reads the judge’s JSON safely', () => {
    let pron = recordTry({}, 'rr', true, 5)
    pron = recordTry({ pron }, 'rr', false, 6)
    expect(pron.rr).toEqual({ tries: 2, ok: 1, last: 6 })
    expect(pronSummary(pron)[0].rate).toBe(0.5)
    expect(parsePron('```json\n{"ok":true,"heard":"perro","tip":""}\n```')).toEqual({ ok: true, heard: 'perro', tip: '' })
    expect(parsePron('nonsense').ok).toBe(false)
    for (const s of SOUNDS) expect(s.words.length, s.id).toBe(3)
  })
})

describe('how far you’ve come', () => {
  const rec = (id: string, at: number, turns: number, myWords: number): SR => ({ id, at, stage: 1, scenario: 'kitchen', handsFree: false, minutes: 12, turns, myWords, tutorWords: 100, reviewed: 4, reviewOk: 2, mistakes: 0, big: 0, asks: 0, fixes: [], words: [], completed: true })
  const mk = (session: string, big = false): MK => ({ id: session + Math.random(), at: 0, session, stage: 1, type: 'gender', said: 'el', fix: 'la', why: '', big })
  const now = 60 * DAY
  it('needs enough sessions to compare fairly', () => {
    expect(howFar([rec('a', now - DAY, 10, 30)], [], now)).toBeNull()
  })
  it('compares the last 2 weeks with a month earlier', () => {
    const ss = [rec('o1', now - 35 * DAY, 10, 25), rec('o2', now - 33 * DAY, 10, 25), rec('n1', now - 3 * DAY, 10, 45), rec('n2', now - 2 * DAY, 10, 45), rec('n3', now - DAY, 10, 45)]
    const ms = [...Array(6)].map(() => mk('o1')).concat([mk('n1')])
    const f = howFar(ss, ms, now)!
    expect(f.baseline).toBe('a month ago')
    expect(f.rows[0]).toMatchObject({ label: 'Words per answer', then: '2.5', now: '4.5', better: true })
    expect(f.rows[2]).toMatchObject({ label: 'Slips per 10 answers', better: true })
    expect(f.mostImproved).toBe('gender')
    expect(f.headline).toBe('Words per answer: 2.5 → 4.5')
  })
  it('early on: next to your first sessions', () => {
    const ss = [rec('a', now - 20 * DAY, 10, 20), rec('b', now - 19 * DAY, 10, 20), rec('c', now - 18 * DAY, 10, 20), rec('n1', now - 3 * DAY, 10, 21), rec('n2', now - 2 * DAY, 10, 21), rec('n3', now - DAY, 10, 21)]
    const f = howFar(ss, [], now)!
    expect(f.baseline).toBe('your first sessions')
    expect(f.rows[0].better).toBeNull() // 2.0 → 2.1: about the same
  })
  it('one note per week (Monday key)', () => {
    expect(weekKey(new Date(2026, 11, 3).getTime())).toBe('2026-11-30') // a Thursday
    expect(weekKey(new Date(2026, 11, 7).getTime())).toBe('2026-12-07') // a Monday
  })
})

import { stripEcho } from './speech'
describe('hands-free: her own voice from the car speakers is not you', () => {
  const said = 'Muy bien. Se dice: ayer fui al mercado. ¿Y qué compró usted en el mercado?'
  it('drops the tail of what she said, alone or before your words', () => {
    expect(stripEcho('qué compró usted en el mercado', said)).toBe('')
    expect(stripEcho('compró usted en el mercado Compré pan y leche', said)).toBe('Compré pan y leche')
  })
  it('keeps short answers and repeated corrections', () => {
    expect(stripEcho('en el mercado', said)).toBe('en el mercado')
    expect(stripEcho('ayer fui al mercado', said)).toBe('ayer fui al mercado')
    expect(stripEcho('el baño', '¿Qué limpio primero, la cocina o el baño?')).toBe('el baño')
  })
})
