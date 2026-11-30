// How hard the sessions are: five levels, from Gentle to Crazy. The one place it's changed is
// Progress → Level → Challenge. Each level tells the tutor how to speak and correct, and how
// strictly the review grades your answers.

export type Challenge = 'gentle' | 'mild' | 'medium' | 'hard' | 'crazy'
export const CHALLENGES: Challenge[] = ['gentle', 'mild', 'medium', 'hard', 'crazy']
export const DEFAULT_CHALLENGE: Challenge = 'mild'

/** Old saved values: "standard" was today's Medium. */
export const challengeOf = (v: string | undefined): Challenge =>
  v === 'standard' ? 'medium' : (CHALLENGES as string[]).includes(v ?? '') ? (v as Challenge) : DEFAULT_CHALLENGE

export const CHALLENGE_INFO: Record<Challenge, { label: string; blurb: string; /** level the tutor speaks at, relative to yours */ offset: number; grading: 'lenient' | 'normal' | 'strict' }> = {
  gentle: { label: 'Gentle', blurb: 'At your level, lots of help. You succeed by trying.', offset: -0.25, grading: 'lenient' },
  mild: { label: 'Mild', blurb: 'At your level or a hair above; a new word every turn.', offset: 0, grading: 'lenient' },
  medium: { label: 'Medium', blurb: 'Slightly above your level, fewer hints.', offset: 0, grading: 'normal' },
  hard: { label: 'Hard', blurb: 'Clearly above your level, natural speed, more tenses.', offset: 0.5, grading: 'strict' },
  crazy: { label: 'Crazy', blurb: 'Like a native speaker. Good luck!', offset: 1, grading: 'strict' },
}

/** What the tutor is told for each level (added to the session block; Medium uses the general rules). */
export const CHALLENGE_RULES: Record<Challenge, string> = {
  gentle: `CHALLENGE: GENTLE. The learner wants to succeed by trying and thinking; progress may be slower, and that's fine. Where these rules differ from the general ones above, these win:
- Speak AT their level, not above it: everyday words (A1, A2 only when the scene needs it), sentences of 4 to 10 words, one simple question per turn.
- Tenses: the present and ir a + infinitive. The simple past only when the scene asks about the past, with the most common verbs (fui, hice, comí, compré, vi). Nothing else.
- Make every question easy to start: either/or ("¿La cocina o el baño?"), yes/no plus a short follow-up, or a ready-made start ("Puede decir: Primero, limpie…"). Reuse words you or they just said.
- New words: at most one every three turns, and use it again right away.
- Corrections: recast almost everything. Ask them to fix it themselves at most once every three turns, only for the scene's main target structure, and give the answer right after one try.
- Mark a mistake "big" only when it changes the meaning or repeats one of their recurring mistakes.
- Praise real effort, specifically ("¡Muy bien, «fui» está perfecto!").
- If they struggle twice in a row, make the next question an either/or with words they already used.`,
  mild: `CHALLENGE: MILD. Where these rules differ from the general ones above, these win:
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
  crazy: `CHALLENGE: CRAZY. The learner asked for a real challenge. Where these rules differ from the general ones above, these win:
- Speak like a native speaker of your region talking to a friend: natural speed, idioms, colloquial (never vulgar) expressions, all tenses including the subjunctive.
- Long, connected turns are fine (up to 3 sentences), but still end with a question.
- Expect full, developed answers; ask "¿Por qué?" and "¿Y después?".
- Corrections: ask them to fix every mistake themselves first; answer only after two tries.
- No hints, no choices, no English unless they say "en inglés".`,
}
