// Home: one big button for today's session, today's scenario, and the streak.
import { cards, mistakes, profile, resumeSnap, sessions, setProfile, settings } from '../lib/data'
import { scenario as getScenario, STAGES, stageScenarios, REGIONS } from '../lib/curriculum'
import { dayKey, pickScenario, priorFrom, rankWeak, streak, todayScenario, lastPracticed, weakness } from '../lib/plan'
import { dueCards } from '../lib/srs'
import { go, open, overlays } from '../lib/nav'
import { resumeSession, startSession, unfinished } from '../lib/session'
import { Fleur, Icon, Sheet } from '../ui'
import { useEffect } from 'preact/hooks'
import { URGENT_TEXT, urgency } from '../lib/reminders'
import { howFar, weekKey } from '../lib/howfar'

export function Home() {
  const p = profile.use()
  const s = settings.use()
  const ss = sessions.use()
  const ms = mistakes.use()
  const cs = cards.use()
  resumeSnap.use()
  const left = unfinished(Date.now())
  overlays.use()
  const now = Date.now()
  const list = Object.values(ss)
  const today = todayScenario(p, ms, list, now)
  const sc = getScenario(today.id)
  const doneToday = list.filter((x) => x.completed && dayKey(x.at) === dayKey(now))
  const due = dueCards(Object.values(cs), now).length
  const days = streak(list, now)
  // Keep today's pick for the whole day.
  useEffect(() => { if (today.fresh) setProfile({ today: { date: dayKey(now), stage: p.stage, scenario: today.id } }) }, [today.id, today.fresh])
  // Once a week: your progress note (the details live in Progress).
  const far = p.weekSeen === weekKey(now) ? null : howFar(list, ms, now)
  const who = p.stage === 1 ? 'Rosa · Mexico City' : `Catalina · ${REGIONS[s.region].city}`

  const start = (handsFree: boolean) => {
    let id = today.id
    // Already practised today: the next best scenario.
    if (doneToday.some((x) => x.scenario === id)) id = pickScenario(p.stage, rankWeak(weakness(ms, list, now, priorFrom(p))), lastPracticed(list), now, id).id
    startSession({ handsFree, scenario: id })
    go('session')
  }

  return (
    <main class="main">
      <div class="between">
        <div class="brand"><Fleur size={24} /><h1 class="h1">Maestro Sarasua</h1></div>
        <span class="streak" aria-label={days ? `${days}-day streak` : 'No streak yet'}><Icon.flame />{days ? `${days}-day streak` : 'Start a streak'}</span>
      </div>

      {p.stage2Unlocked && !p.unlockSeen && (
        <button class="banner press" onClick={() => { setProfile({ unlockSeen: true }); go('progress', 'stage') }}>
          <span class="avatar">C</span>
          <span class="grow"><b>Stage 2 is unlocked</b><br /><span class="muted">You’re ready for Catalina, your Colombian friend.</span></span>
          <Icon.chev />
        </button>
      )}

      {far && (
        <button class="banner press" onClick={() => { setProfile({ weekSeen: weekKey(now) }); go('progress', 'far') }}>
          <Icon.chart />
          <span class="grow"><b>How far you’ve come</b><br /><span class="muted">{far.headline}</span></span>
          <Icon.chev />
        </button>
      )}

      <section class="card today" aria-label="Today's session">
        <div class="between">
          <span class="label">{doneToday.length ? 'Done today' : 'Today'} · {STAGES[p.stage].name}</span>
          {doneToday.length > 0 && <span class="chip ok"><Icon.check />{doneToday.reduce((a, x) => a + x.minutes, 0)} min</span>}
        </div>
        <h2 class="h2">{sc.title}</h2>
        <p>{sc.goal}</p>
        <div class="who"><span class="avatar">{p.stage === 1 ? 'R' : 'C'}</span>{who}{sc.phone && <span class="chip plain"><Icon.phone />Phone call</span>}</div>
        <div class="between">
          <span class="muted">{due ? `${due} to review first` : 'Nothing to review today'} · ~10 min</span>
          <button class="link press" onClick={() => open({ kind: 'scenarios' })}>Change scenario</button>
        </div>
      </section>

      {!p.placements.length && s.apiKey && (
        <button class="banner press" onClick={() => go('placement')}>
          <Icon.chart />
          <span class="grow"><b>{p.placementDraft ? 'Finish your placement test' : 'New here? Take the placement test'}</b><br /><span class="muted">3 short spoken parts. Sets your level and focus.</span></span>
          <Icon.chev />
        </button>
      )}

      <div class="startdock">
        {!doneToday.length && s.apiKey && urgency(s.reminderStart, new Date(now)) >= 0 && (
          <p class={`nudge n${urgency(s.reminderStart, new Date(now))}`} role="status">{URGENT_TEXT[urgency(s.reminderStart, new Date(now))]}{days > 0 && urgency(s.reminderStart, new Date(now)) >= 2 ? ` Your ${days}-day streak is on the line.` : ''}</p>
        )}
        {!s.apiKey ? (
          <>
            <button class="btn btn-primary btn-big press" onClick={() => go('settings', 'key')}>Add your AI key</button>
            <p class="muted tcenter">One time: the tutor needs it. It stays on this phone.</p>
          </>
        ) : (
          <>
            {left ? (
              <>
                <button class="btn btn-primary btn-big press" onClick={() => { resumeSession(s.handsFreeDefault); go('session') }}>
                  {s.handsFreeDefault && <Icon.car />}Continue where you left off
                </button>
                <p class="muted tcenter">{getScenario(left.live.scenario).title} · {Math.max(1, Math.round(left.elapsed / 60000))} of 10 min done</p>
                <button class="btn btn-quiet press" onClick={() => start(s.handsFreeDefault)}>Start a new session instead</button>
              </>
            ) : (
              <>
                <button class="btn btn-primary btn-big press" onClick={() => start(s.handsFreeDefault)}>
                  {s.handsFreeDefault && <Icon.car />}{doneToday.length ? 'Practice again' : 'Start today’s session'}
                </button>
                <button class="btn btn-quiet press" onClick={() => start(!s.handsFreeDefault)}>
                  {s.handsFreeDefault ? <><Icon.mic />Start with the screen</> : <><Icon.car />Start hands-free</>}
                </button>
              </>
            )}
          </>
        )}
      </div>
      {overlays.get().some((o) => o.kind === 'scenarios') && <Scenarios current={today.id} />}
    </main>
  )
}

/** The one place today's scenario is changed. */
function Scenarios({ current }: { current: string }) {
  const p = profile.get()
  return (
    <Sheet title="Today’s scenario">
      <p class="muted">{STAGES[p.stage].name}: {STAGES[p.stage].who}. To switch stage: Progress → Stage.</p>
      {stageScenarios(p.stage).map((sc) => (
        <button class={`choice press${sc.id === current ? ' on' : ''}`} aria-pressed={sc.id === current} onClick={() => { setProfile({ today: { date: dayKey(Date.now()), stage: p.stage, scenario: sc.id } }); history.back() }}>
          <span class="grow"><b>{sc.title}</b><br /><span class="muted">{sc.goal}</span></span>
          {sc.id === current && <Icon.check />}
        </button>
      ))}
    </Sheet>
  )
}
