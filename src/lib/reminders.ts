// The daily reminder ladder: first thing in the morning, then more urgent as the day goes on,
// until the day's practice is done. Habit research favours one consistent daily cue; streak
// ("don't lose it") reminders work best later in the day. The alerts themselves come from the
// "Reminders" Google Calendar (a web app can't ring while closed); Home shows the nudge.

export interface Rung { at: string; title: string; level: 0 | 1 | 2 | 3 }

/** "08:30" → minutes after midnight. */
export const toMin = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return (h || 0) * 60 + (m || 0) }
export const toHHMM = (min: number) => { const m = Math.min(23 * 60 + 59, Math.max(0, Math.round(min))); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }

/** From the start time: start, +4 h, +10 h, +12 h 30 (8:30 → 8:30, 12:30, 6:30 p.m., 9:00 p.m.). */
export function ladder(start: string): Rung[] {
  const s = toMin(start)
  return [
    { at: toHHMM(s), title: 'Maestro Sarasua · 10 min de español', level: 0 },
    { at: toHHMM(s + 240), title: 'Maestro Sarasua · ¿Ya practicaste hoy?', level: 1 },
    { at: toHHMM(s + 600), title: 'Maestro Sarasua · Keep your streak: 10 min today', level: 2 },
    { at: toHHMM(s + 750), title: 'Maestro Sarasua · Last call: 10 min before bed', level: 3 },
  ]
}

/** How urgent it is right now if today's practice isn't done (−1 = before the first reminder). */
export function urgency(start: string, now: Date): -1 | 0 | 1 | 2 | 3 {
  const t = now.getHours() * 60 + now.getMinutes()
  let level: -1 | 0 | 1 | 2 | 3 = -1
  for (const r of ladder(start)) if (t >= toMin(r.at)) level = r.level
  return level
}

export const URGENT_TEXT = ['Today’s 10 minutes are waiting.', 'Still time for today’s Spanish.', 'Keep your streak: 10 minutes today.', 'Last call: 10 minutes before bed.']
