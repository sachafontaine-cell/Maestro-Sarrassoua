// Tap a word in the tutor's line to see what it means. The tutor sends a short gloss with each
// reply (its harder words and conjugated verbs); other words are looked up on demand.
import { norm } from './grade'
import type { Gloss } from './reply'

export interface Token { text: string; word: boolean }

/** A line cut into words and the bits between them (spaces, punctuation). */
export function tokens(text: string): Token[] {
  const out: Token[] = []
  for (const m of text.matchAll(/([\p{L}\p{M}]+(?:['’][\p{L}]+)?)|([^\p{L}\p{M}]+)/gu)) out.push({ text: m[0], word: !!m[1] })
  return out
}

/** The gloss for a tapped word: the word itself, or an expression it belongs to. */
export function glossFor(list: Gloss[] | undefined, word: string): Gloss | undefined {
  if (!list?.length) return undefined
  const w = norm(word)
  if (!w) return undefined
  // Inside an expression, only a real word counts ("aspiradora"), not "la" or "de".
  return list.find((g) => norm(g.w) === w) ?? (w.length > 3 ? list.find((g) => norm(g.w).split(' ').length > 1 && norm(g.w).split(' ').includes(w)) : undefined)
}

/** Words that have a gloss get a dotted underline. */
export const hasGloss = (list: Gloss[] | undefined, word: string) => !!glossFor(list, word)

/** A review item from a looked-up word: "you bought (past, usted)" → "compró". */
export function glossCue(g: Gloss): string {
  const extra = g.note ? g.note.split('·').slice(1).map((x) => x.trim()).filter(Boolean).join(', ') : ''
  return extra ? `${g.en} (${extra})` : g.en
}

export function parseGloss(text: string): { en: string; note?: string } | null {
  try {
    const j = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as Record<string, unknown>
    const en = typeof j.en === 'string' ? j.en.trim().slice(0, 80) : ''
    const note = typeof j.note === 'string' ? j.note.trim().slice(0, 80) : ''
    return en ? { en, ...(note ? { note } : {}) } : null
  } catch { return null }
}
