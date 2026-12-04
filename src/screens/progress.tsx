// Progress: level and stage (the one place the stage is switched, and the placement test),
// how far you've come, mistakes by type, sounds, words learned, and session history.
import { useEffect } from 'preact/hooks'
import { cards, mistakes, profile, sessions, setProfile } from '../lib/data'
import { scenario as getScenario, STAGES } from '../lib/curriculum'
import { MISTAKE_TYPES, TYPE_LABEL, type SessionRec, type StageId } from '../lib/model'
import { levelProgress, unlockMissing } from '../lib/plan'
import { LEARNED_STEP, DAY, nextLabel } from '../lib/srs'
import { norm } from '../lib/grade'
import { go, open, overlays, route } from '../lib/nav'
import { openTest } from '../lib/placement'
import { CHALLENGES, CHALLENGE_INFO, challengeOf } from '../lib/challenge'
import { FixCard, Icon, Seg, Sheet, fmtDate } from '../ui'
import { howFar, weekKey } from '../lib/howfar'
import { pronSummary } from '../lib/pron'

export function Progress() {
  const p = profile.use()
  const ms = mistakes.use()
  const cs = cards.use()
  const ss = sessions.use()
  const r = route.use()
  const ov = overlays.use()
  useEffect(() => { if (r.section) document.getElementById(r.section)?.scrollIntoView({ block: 'start' }) }, [r.section])
  const now = Date.now()
  const lv = levelProgress(p.level)
  const list = Object.values(ss).sort((a, b) => b.at - a.at)
  const done = list.filter((s) => s.completed)
  const far = howFar(list, ms, now)
  // Seen here: the weekly note on Home has done its job.
  useEffect(() => { if (far && p.weekSeen !== weekKey(now)) setProfile({ weekSeen: weekKey(now) }) }, [!!far])
  const sounds = pronSummary(p.pron)

  // Mistakes by type, last 30 days (and the 30 before, for the trend).
  const recent = ms.filter((m) => now - m.at < 30 * DAY)
  const before = ms.filter((m) => now - m.at >= 30 * DAY && now - m.at < 60 * DAY)
  const counts = Object.fromEntries(MISTAKE_TYPES.map((t) => [t, recent.filter((m) => m.type === t).length])) as Record<string, number>
  const max = Math.max(1, ...Object.values(counts))
  const freq = new Map<string, { fix: string; said: string; n: number; type: string }>()
  for (const m of recent) { const k = norm(m.fix); const c = freq.get(k); freq.set(k, { fix: m.fix, said: m.said, type: m.type, n: (c?.n ?? 0) + 1 }) }
  const top = [...freq.values()].filter((x) => x.n > 1).sort((a, b) => b.n - a.n).slice(0, 5)

  const all = Object.values(cs)
  const learned = all.filter((c) => c.step >= LEARNED_STEP).sort((a, b) => a.answer.localeCompare(b.answer))
  const learning = all.length - learned.length

  const setStage = (st: StageId) => setProfile({ stage: st, today: undefined })
  const last = p.placements[p.placements.length - 1]
  const detail = ov.find((o) => o.kind === 'history')
  const showWords = ov.some((o) => o.kind === 'words')

  return (
    <main class="main">
      <h1 class="h1">Progress</h1>

      <section class="section" id="stage" aria-label="Level and stage">
        <div class="card hero">
          <div class="between">
            <div><span class="label">Level</span><div class="levelbig">{lv.label}</div></div>
            <span class="muted">next: {lv.next}</span>
          </div>
          <div class="bar" role="progressbar" aria-valuenow={Math.round(lv.pct * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`Progress to ${lv.next}`}><span style={{ width: `${Math.max(4, lv.pct * 100)}%` }} /></div>
          {last && <p class="muted">Placement test {fmtDate(last.at)}: {last.label}. {last.summary}</p>}
          <div><b>Challenge</b> <span class="muted small">· {CHALLENGE_INFO[challengeOf(p.challenge)].blurb}</span></div>
          <div class="seg" role="group" aria-label="Challenge">{CHALLENGES.map((c) => <button class={challengeOf(p.challenge) === c ? 'on press' : 'press'} aria-pressed={challengeOf(p.challenge) === c} onClick={() => setProfile({ challenge: c })}>{CHALLENGE_INFO[c].label}</button>)}</div>
          <button class="btn btn-quiet btn-sm press" onClick={() => { openTest(); go('placement') }}>{p.placementDraft ? 'Continue the placement test' : last ? 'Retake the placement test' : 'Take the placement test'} (3 short parts)</button>
        </div>
        <span class="label">Stage</span>
        <Seg label="Stage" value={p.stage} onChange={setStage} options={[[1, 'Stage 1 · Rosa'], [2, 'Stage 2 · Catalina']]} />
        <p class="setnote">
          {p.stage === 1 ? STAGES[1].who : STAGES[2].who}.{' '}
          {p.stage2Unlocked ? 'Stage 2 is unlocked.' : `Stage 2 unlocks when you ${unlockMissing(p.level, list).join(' and ')}. You can switch any time.`}
          {p.stage === 2 && ' Her region: Settings → Accents.'}
        </p>
      </section>

      <section class="section" id="far" aria-label="How far you’ve come">
        <span class="label">How far you’ve come{far ? ` · last 2 weeks vs ${far.baseline}` : ''}</span>
        {far ? (
          <div class="card card-pad stack">
            <div class="farrow head"><span /><span>Then</span><span>Now</span></div>
            {far.rows.map((r) => (
              <div class="farrow">
                <span>{r.label}</span>
                <span class="num muted">{r.then}</span>
                <b class={`num ${r.better === true ? 'up' : r.better === false ? 'down' : ''}`}>{r.now}{r.better === true ? ' ↑' : r.better === false ? ' ↓' : ''}</b>
              </div>
            ))}
            {far.mostImproved && <p class="muted small">Biggest drop in mistakes: {TYPE_LABEL[far.mostImproved].toLowerCase()}.</p>}
            <p class="muted small">↑ better · ↓ worse · no arrow: about the same. Slips can rise for a while as the challenge rises: that’s normal.</p>
          </div>
        ) : <p class="setnote">After about two weeks of practice, your last two weeks show here next to your first sessions (later: next to a month earlier).</p>}
      </section>

      <section class="section" aria-label="Mistakes by type">
        <span class="label">Mistakes by type · last 30 days</span>
        {!recent.length && <p class="setnote">None yet: they appear after your first session.</p>}
        {recent.length > 0 && <div class="card card-pad stack">
          {MISTAKE_TYPES.map((t) => {
            const old = before.filter((m) => m.type === t).length
            return (
              <div class="typerow">
                <span>{TYPE_LABEL[t]}</span>
                <div class="bar"><span style={{ width: `${(counts[t] / max) * 100}%` }} /></div>
                <b class="num" title={old ? `${old} the month before` : ''}>{counts[t]}</b>
              </div>
            )
          })}
        </div>}
        {top.length > 0 && <span class="label">Most frequent</span>}
        {top.length > 0 && (
          <div class="setgroup" aria-label="Most frequent">
            {top.map((x) => <div class="setrow"><span class="grow"><b>{x.fix}</b>{x.said && <><br /><span class="muted">not “{x.said}”</span></>}</span><span class="chip plain">×{x.n}</span></div>)}
          </div>
        )}
      </section>

      {sounds.length > 0 && (
        <section class="section" aria-label="Sounds">
          <span class="label">Sounds · right on the first try</span>
          <div class="card card-pad stack">
            {sounds.map((x) => (
              <div class="typerow">
                <span>{x.sound.label}</span>
                <div class="bar"><span style={{ width: `${Math.max(4, x.rate * 100)}%` }} /></div>
                <b class="num">{Math.round(x.rate * 100)}%</b>
              </div>
            ))}
          </div>
          <p class="setnote">One sound a day at the start of a session, your weakest coming back most.</p>
        </section>
      )}

      <section class="section" aria-label="Words learned">
        <span class="label">Words and phrases</span>
        <button class="setgroup press" onClick={() => open({ kind: 'words' })}>
          <div class="setrow"><span class="grow"><b class="num" style={{ fontSize: '22px' }}>{learned.length}</b> learned <span class="muted">· {learning} still in review</span></span><Icon.chev /></div>
        </button>
        <p class="setnote">Learned = remembered at the 3-day review or later.</p>
      </section>

      <section class="section" aria-label="Session history">
        <span class="label">Sessions · {done.length} finished</span>
        {list.length ? (
          <div class="setgroup">
            {list.slice(0, 60).map((s) => (
              <button class="hist press" onClick={() => open({ kind: 'history', arg: s.id })}>
                <span class="date"><span>{new Date(s.at).toLocaleDateString('en', { month: 'short' })}</span><b class="num">{new Date(s.at).getDate()}</b></span>
                <span class="grow"><b>{getScenario(s.scenario).title}</b><br /><span class="muted">{s.minutes} min · {s.mistakes} mistake{s.mistakes === 1 ? '' : 's'}{s.handsFree ? ' · hands-free' : ''}{s.completed ? '' : ' · stopped early'}</span></span>
                <Icon.chev />
              </button>
            ))}
          </div>
        ) : <p class="muted">Your sessions will be listed here.</p>}
      </section>

      {detail && ss[detail.arg ?? ''] && <History s={ss[detail.arg!]} />}
      {showWords && (
        <Sheet title="Words and phrases">
          <span class="label">Learned · {learned.length}</span>
          {learned.length ? <div class="setgroup">{learned.map((c) => <div class="setrow"><span class="grow"><b>{c.answer}</b><br /><span class="muted">{c.cue}</span></span></div>)}</div> : <p class="muted">Nothing yet: an item counts once you remember it at the 3-day review.</p>}
          <span class="label">In review · {all.length - learned.length}</span>
          <div class="setgroup">{all.filter((c) => c.step < LEARNED_STEP).sort((a, b) => a.due - b.due).map((c) => <div class="setrow"><span class="grow"><b>{c.answer}</b><br /><span class="muted">{c.cue}</span></span><span class="setval">{nextLabel(c, now)}</span></div>)}</div>
        </Sheet>
      )}
    </main>
  )
}

function History({ s }: { s: SessionRec }) {
  const spoke = s.myWords + s.tutorWords ? Math.round((100 * s.myWords) / (s.myWords + s.tutorWords)) : 0
  return (
    <Sheet title={getScenario(s.scenario).title}>
      <p class="muted">{fmtDate(s.at)} · {STAGES[s.stage].name} · {s.minutes} min{s.handsFree ? ' · hands-free' : ''}</p>
      <div class="stats">
        <div class="stat"><b class="num">{s.turns}</b><span>your turns</span></div>
        <div class="stat"><b class="num">{s.turns ? `${spoke}%` : '–'}</b><span>you spoke</span></div>
        <div class="stat"><b class="num">{s.reviewed ? `${s.reviewOk}/${s.reviewed}` : '–'}</b><span>review</span></div>
      </div>
      {s.note && <p>{s.note}</p>}
      {s.fixes.map((f) => (
        <FixCard f={f} typeLabel={TYPE_LABEL[f.type]} style={{ alignSelf: 'stretch', maxWidth: 'none' }} />
      ))}
      {s.words.length > 0 && <div class="words">{s.words.map((w) => <span class="word"><b>{w.es}</b> · {w.en}</span>)}</div>}
      {s.level && <p class="muted">Tutor’s level estimate that day: {s.level}</p>}
    </Sheet>
  )
}
