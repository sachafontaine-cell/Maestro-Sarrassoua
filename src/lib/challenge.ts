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
  easy: { label: 'Easy', blurb: 'A hair above your level; a new word every few replies.', offset: 0.25, grading: 'lenient' },
  medium: { label: 'Medium', blurb: 'A bit above your level; a new word every other reply.', offset: 0.5, grading: 'normal' },
  hard: { label: 'Hard', blurb: 'Clearly above your level, natural speed, more tenses.', offset: 1, grading: 'strict' },
}

/** What the tutor is told for each level (added to the session block; Medium uses the general rules). */
export const CHALLENGE_RULES: Record<Challenge, string> = {
  easy: `CHALLENGE: EASY. Where these rules differ from the general ones above, these win:
- Speak a hair above their level (the level given above): everyday words, sentences of 5 to 12 words, one question per reply.
- Tenses: the present, ir a + infinitive, and the simple past of common verbs. Other tenses only rarely, and gloss them.
- One new useful word or expression every THIRD reply or so (not every reply), chosen for the scene; reuse it right away and again later (put it in "new").
- When a question is open, often add a choice or a ready-made start ("¿La cocina o el baño?", "Puede decir: Primero…").
- Corrections: recast most slips. Ask them to fix it themselves at most once every two replies, for the scene's target structures and recurring mistakes, and give the answer after one try.
- Praise what they got right, specifically, before correcting.`,
  medium: `CHALLENGE: MEDIUM. Where these rules differ from the general ones above, these win:
- Speak a bit above their level (the level given above): sentences up to 15 words, natural phrasing, one question per reply.
- Tenses: present, ir a + infinitive, simple past; the imperfect and present perfect now and then (gloss them).
- One new word or expression every OTHER reply, reused soon after.
- Offer a choice or a start only when they hesitate.
- Corrections: recast small slips; ask them to fix important or repeated mistakes themselves, and give the answer after one try.`,
  hard: `CHALLENGE: HARD. Where these rules differ from the general ones above, these win:
- Speak clearly above their level (the level given above): natural speed phrasing, sentences up to 18 words, follow-up questions that need a full answer.
- Tenses: present, past (pretérito and imperfecto), present perfect and future; a little subjunctive in fixed expressions.
- One or two new words or expressions every reply, reused later.
- Corrections: ask them to fix any repeated or important mistake themselves; give the answer only after two tries.
- Few hints: no ready-made starts; offer a choice only if they are really stuck.`,
}
