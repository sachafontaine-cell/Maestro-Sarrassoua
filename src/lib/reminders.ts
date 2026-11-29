// The daily reminder ladder: first thing in the morning, then more urgent as the day goes on,
// until the day's practice is done. Habit research favours one consistent daily cue; streak
// ("don't lose it") reminders work best later in the day. The alerts themselves come from
// Google Calendar (a web app can't ring by itself while closed); Home shows the same ladder.

export interface Rung { at: string; title: string; level: 0 | 1 | 2 | 3 }

/** "08:30" → minutes after midnight. */
export const toMin = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return (h || 0) * 60 + (m || 0) }
export const toHHMM = (min: number) => { const m = Math.min(23 * 60 + 59, Math.max(0, Math.round(min))); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }
export const fmt12 = (hhmm: string) => { const t = toMin(hhmm); const h = Math.floor(t / 60), m = t % 60; return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'a.m.' : 'p.m.'}` }

/** From the start time: start, +4 h, +10 h, +12 h 30 (8:30 → 8:30, 12:30, 6:30 p.m., 9:00 p.m.). */
export function ladder(start: string): Rung[] {
  const s = toMin(start)
  return [
    { at: toHHMM(s), title: 'Hablemos · 15 min de español', level: 0 },
    { at: toHHMM(s + 240), title: 'Hablemos · ¿Ya practicaste hoy?', level: 1 },
    { at: toHHMM(s + 600), title: 'Hablemos · Keep your streak: 15 min today', level: 2 },
    { at: toHHMM(s + 750), title: 'Hablemos · Last call: 15 min before bed', level: 3 },
  ]
}

/** How urgent it is right now if today's practice isn't done (−1 = before the first reminder). */
export function urgency(start: string, now: Date): -1 | 0 | 1 | 2 | 3 {
  const t = now.getHours() * 60 + now.getMinutes()
  let level: -1 | 0 | 1 | 2 | 3 = -1
  for (const r of ladder(start)) if (t >= toMin(r.at)) level = r.level
  return level
}

export const URGENT_TEXT = ['Today’s 15 minutes are waiting.', 'Still time for today’s Spanish.', 'Keep your streak: 15 minutes today.', 'Last call: 15 minutes before bed.']

/** A Google Calendar link that opens a daily event, pre-filled (used after changing the time). */
export function calendarLink(r: Rung, appUrl: string, today = new Date()): string {
  const d = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`
  const t = r.at.replace(':', '') + '00'
  const end = toHHMM(toMin(r.at) + 15).replace(':', '') + '00'
  const q = new URLSearchParams({ action: 'TEMPLATE', text: r.title, dates: `${d}T${t}/${d}T${end}`, recur: 'RRULE:FREQ=DAILY', details: `Daily Spanish practice. Already done today? Just dismiss.\nOpen Hablemos: ${appUrl}`, trp: 'false' })
  return `https://calendar.google.com/calendar/render?${q}`
}
