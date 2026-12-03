// "How far you've come": your last two weeks next to two weeks a month earlier (or, early on,
// your first sessions). Seeing progress written down helps you keep going (progress-monitoring
// research: stronger when the progress is recorded and shown). Plain code, nothing sent anywhere.
import type { Mistake, MistakeType, SessionRec } from './model'
import { MISTAKE_TYPES } from './model'

const DAY = 86400000
export const WINDOW = 14 * DAY

export interface Stats { sessions: number; turns: number; wordsPerTurn: number; slipsPer10: number; bigPer10: number; spoke: number; review: number | null; byType: Record<MistakeType, number> }
export interface Row { label: string; then: string; now: string; better: boolean | null }
export interface HowFar { baseline: string; rows: Row[]; headline: string; mostImproved?: MistakeType }

function stats(ss: SessionRec[], ms: Mistake[]): Stats {
  const turns = ss.reduce((a, s) => a + s.turns, 0)
  const my = ss.reduce((a, s) => a + s.myWords, 0)
  const tutor = ss.reduce((a, s) => a + s.tutorWords, 0)
  const reviewed = ss.reduce((a, s) => a + s.reviewed, 0)
  const per10 = (n: number) => (turns ? (10 * n) / turns : 0)
  return {
    sessions: ss.length,
    turns,
    wordsPerTurn: turns ? my / turns : 0,
    slipsPer10: per10(ms.length),
    bigPer10: per10(ms.filter((m) => m.big).length),
    spoke: my + tutor ? (100 * my) / (my + tutor) : 0,
    review: reviewed ? (100 * ss.reduce((a, s) => a + s.reviewOk, 0)) / reviewed : null,
    byType: Object.fromEntries(MISTAKE_TYPES.map((t) => [t, per10(ms.filter((m) => m.type === t).length)])) as Record<MistakeType, number>,
  }
}

const f1 = (n: number) => (Math.round(n * 10) / 10).toString()
const pct = (n: number) => `${Math.round(n)}%`
/** Is the change big enough to mention (not noise)? */
const moved = (a: number, b: number, min: number) => Math.abs(a - b) >= min

/**
 * Null until there is something fair to compare: at least 3 sessions with talking in the last
 * two weeks, and either 2+ sessions two weeks a month earlier, or 3+ first sessions that ended
 * at least 10 days ago.
 */
export function howFar(all: SessionRec[], ms: Mistake[], now = Date.now()): HowFar | null {
  const talked = all.filter((s) => s.turns > 0).sort((a, b) => a.at - b.at)
  const recentS = talked.filter((s) => now - s.at < WINDOW)
  if (recentS.length < 3) return null
  let thenS = talked.filter((s) => now - s.at >= 28 * DAY && now - s.at < 28 * DAY + WINDOW)
  let baseline = 'a month ago'
  if (thenS.length < 2) {
    thenS = talked.filter((s) => now - s.at >= WINDOW).slice(0, 5)
    baseline = 'your first sessions'
    if (thenS.length < 3 || now - thenS[thenS.length - 1].at < 10 * DAY) return null
  }
  const ids = (ss: SessionRec[]) => new Set(ss.map((s) => s.id))
  const rIds = ids(recentS), tIds = ids(thenS)
  const a = stats(thenS, ms.filter((m) => tIds.has(m.session)))
  const b = stats(recentS, ms.filter((m) => rIds.has(m.session)))
  const rows: Row[] = [
    { label: 'Words per answer', then: f1(a.wordsPerTurn), now: f1(b.wordsPerTurn), better: moved(a.wordsPerTurn, b.wordsPerTurn, 0.3) ? b.wordsPerTurn > a.wordsPerTurn : null },
    { label: 'You speak', then: pct(a.spoke), now: pct(b.spoke), better: moved(a.spoke, b.spoke, 3) ? b.spoke > a.spoke : null },
    { label: 'Slips per 10 answers', then: f1(a.slipsPer10), now: f1(b.slipsPer10), better: moved(a.slipsPer10, b.slipsPer10, 0.5) ? b.slipsPer10 < a.slipsPer10 : null },
    { label: 'Big mistakes per 10', then: f1(a.bigPer10), now: f1(b.bigPer10), better: moved(a.bigPer10, b.bigPer10, 0.3) ? b.bigPer10 < a.bigPer10 : null },
  ]
  if (a.review !== null && b.review !== null) rows.push({ label: 'Review right', then: pct(a.review), now: pct(b.review), better: moved(a.review, b.review, 5) ? b.review > a.review : null })
  const drops = MISTAKE_TYPES.map((t) => ({ t, d: a.byType[t] - b.byType[t] })).filter((x) => x.d >= 0.5).sort((x, y) => y.d - x.d)
  const mostImproved = drops[0]?.t
  const best = rows.find((r) => r.better)
  const headline = best ? `${best.label}: ${best.then} → ${best.now}` : 'Holding steady: the challenge is rising with you.'
  return { baseline, rows, headline, mostImproved }
}

/** Monday of this week, yyyy-mm-dd (local): the weekly note shows once per week. */
export function weekKey(now = Date.now()): string {
  const d = new Date(now)
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
