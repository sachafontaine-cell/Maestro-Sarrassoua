// Sound of the day: a 40-second drill on one Spanish sound that's hard for French speakers.
// Why it's built this way (research on pronunciation teaching): practice that targets one
// specific sound, with explicit feedback on your own production, works best (large effects for
// single sounds), and it needs repetition over weeks; hearing the model in more than one voice
// (high-variability training) also improves production. So: one sound a day, rotating toward
// your weakest, a short tip, the model in two voices, and a check of each word you say.
import type { Profile } from './model'

export interface Sound {
  id: string
  /** As shown: "rr", "j" … */
  label: string
  /** One line, in English, for a French speaker. */
  tip: string
  words: [string, string][]
}

export const SOUNDS: Sound[] = [
  { id: 'r', label: 'r (tap)', tip: 'A quick tap of the tongue behind the teeth, like the tt in “butter”. Never the French throat r.', words: [['pero', 'but'], ['para', 'for'], ['cara', 'face']] },
  { id: 'rr', label: 'rr (roll)', tip: 'Roll it: the tongue tip flutters behind the teeth. Also at the start of a word: “rosa”.', words: [['perro', 'dog'], ['carro', 'car'], ['Rosa', 'Rosa']] },
  { id: 'j', label: 'j / ge, gi', tip: 'A breathy h from the back of the throat, like clearing it gently. Never the French “j” of “jour”.', words: [['jabón', 'soap'], ['gente', 'people'], ['hijo', 'son']] },
  { id: 'bv', label: 'b = v', tip: 'In Spanish b and v sound the same: lips together (softly between vowels). Never the French v with teeth on lip.', words: [['vaso', 'glass'], ['vamos', 'let’s go'], ['lavar', 'to wash']] },
  { id: 'u', label: 'u', tip: 'Spanish u is the French “ou”, never the French “u”. Round the lips: “oo”.', words: [['usted', 'you'], ['lunes', 'Monday'], ['mucho', 'a lot']] },
  { id: 'nasal', label: 'no nasal vowels', tip: 'Say the vowel, then a clear n. Never the French nasal of “un, en, on”.', words: [['un baño', 'a bathroom'], ['entonces', 'then'], ['bien', 'well']] },
  { id: 'll', label: 'll / y', tip: 'In Mexico and Colombia, ll and y sound like a soft “y” in “yes”. Never the French “ll” of “fille” as an l.', words: [['llave', 'faucet / key'], ['ayer', 'yesterday'], ['calle', 'street']] },
  { id: 'z', label: 'z, ce, ci = s', tip: 'In Latin America, z and c before e or i are a plain s. Never a French z sound.', words: [['cocina', 'kitchen'], ['zapato', 'shoe'], ['gracias', 'thank you']] },
  { id: 'h', label: 'silent h', tip: 'The h is always silent: start straight on the vowel.', words: [['hora', 'hour'], ['hijo', 'son'], ['hacer', 'to do']] },
  { id: 'e', label: 'e at the end', tip: 'A final e is always pronounced, short and clear: “nochE”. Never silent like in French.', words: [['noche', 'night'], ['leche', 'milk'], ['tarde', 'afternoon']] },
]

export type PronStats = Record<string, { tries: number; ok: number; last: number }>

/** Today's sound: one never practised first, then the weakest, then the least recent. */
export function soundOfTheDay(stats: PronStats = {}, now = Date.now()): Sound {
  const fresh = SOUNDS.find((s) => !stats[s.id])
  if (fresh) return fresh
  const DAY = 86400000
  const score = (s: Sound) => {
    const st = stats[s.id]
    const rate = st.ok / Math.max(1, st.tries)
    return rate * 2 - Math.min(14, (now - st.last) / DAY) / 7 // weaker and longer ago come first
  }
  return [...SOUNDS].sort((a, b) => score(a) - score(b))[0]
}

export function recordTry(p: Pick<Profile, 'pron'>, id: string, ok: boolean, now = Date.now()): PronStats {
  const cur = p.pron?.[id] ?? { tries: 0, ok: 0, last: 0 }
  return { ...(p.pron ?? {}), [id]: { tries: cur.tries + 1, ok: cur.ok + (ok ? 1 : 0), last: now } }
}

/** For the progress screen: how each practised sound is going. */
export function pronSummary(stats: PronStats = {}) {
  return SOUNDS.filter((s) => stats[s.id]).map((s) => ({ sound: s, rate: stats[s.id].ok / Math.max(1, stats[s.id].tries), tries: stats[s.id].tries }))
}
