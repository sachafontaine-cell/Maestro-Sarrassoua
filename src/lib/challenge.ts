// How hard the sessions are: Easy, Medium or Hard. The one place it's changed is
// Progress → Level → Challenge. Each level tells the tutor how to speak and correct, and how
// strictly the review grades your answers.

export type Challenge = 'easy' | 'medium' | 'hard'
export const CHALLENGES: Challenge[] = ['easy', 'medium', 'hard']
export const DEFAULT_CHALLENGE: Challenge = 'easy'

/** Older saved values: gentle and mild → easy, standard → medium, crazy → hard. */
const OLD: Record<string, Challenge> = { gentle: 'easy', mild: 'easy', standard: 'medium', crazy: 'hard' }
export const challengeOf = (v: string | undefined): Challenge =>
  (CHALLENGES as string[]).includes(v ?? '') ? (v as Challenge) : OLD[v ?? ''] ?? DEFAULT_CHALLENGE

export const CHALLENGE_INFO: Record<Challenge, { label: string; blurb: string; /** level the tutor speaks at, relative to yours */ offset: number; grading: 'lenient' | 'normal' | 'strict' }> = {
  easy: { label: 'Easy', blurb: 'At your level or a hair above; a new word every turn.', offset: 0, grading: 'lenient' },
  medium: { label: 'Medium', blurb: 'Slightly above your level, fewer hints.', offset: 0, grading: 'normal' },
  hard: { label: 'Hard', blurb: 'Clearly above your level, natural speed, more tenses.', offset: 0.5, grading: 'strict' },
}

/** What the tutor is told for each level (added to the session block; Medium uses the general rules). */
export const CHALLENGE_RULES: Record<Challenge, string> = {
  easy: `CHALLENGE: EASY. Where these rules differ from the general ones above, these win:
- Speak at their level or just a tiny bit above it: everyday words, sentences of 5 to 12 words, one question per turn.
- Tenses: the present, ir a + infinitive, and the simple past of common verbs. Other tenses only rarely, and gloss them.
- ONE new useful word or expression EVERY turn, chosen for the scene, and reuse it right away in the same turn or the next one (put it in "new").
- When a question is open, often add a choice or a ready-made start ("¿La cocina o el baño?", "Puede decir: Primero…").
- Corrections: recast most slips. Ask them to fix it themselves at most once every two turns, for the scene's target structures and recurring mistakes, and give the answer after one try.
- Praise what they got right, specifically, before correcting.`,
  medium: '',
  hard: `CHALLENGE: HARD. Where these rules differ from the general ones above, these win:
- Speak clearly above their level: natural speed phrasing, A2–B1 words, sentences up to 18 words, follow-up questions that need a full answer.
- Tenses: present, past (pretérito and imperfecto), present perfect and future; a little subjunctive in fixed expressions.
- Two new words or expressions per turn, reused later.
- Corrections: ask them to fix it themselves for any repeated or important mistake; give the answer only after two tries.
- Few hints: no ready-made starts; offer a choice only if they are really stuck.`,
}
