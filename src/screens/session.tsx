// The session: review, the sound of the day, then the conversation, then the recap. Tap-to-talk with the big gold
// mic (thumb reach), or hands-free: three big buttons and nothing to read.
import { useEffect, useRef, useState } from 'preact/hooks'
import { HINT_AFTER, REVIEW_MS, TOTAL_MS, WRAP_MS, ack, listenFix, live, lookup, micTap, sayText, showAnswer, sendTyped, setHandsFree, finishNow, endQuietly, pause, resume, repeatLast, replay, retry, skipReview, skipSound, soundInfo, cancelListening, type Bubble, type Live } from '../lib/session'
import { scenario as getScenario } from '../lib/curriculum'
import { TYPE_LABEL } from '../lib/model'
import { go, open, overlays } from '../lib/nav'
import { canListen, type Listening } from '../lib/speech'
import { grade } from '../lib/grade'
import { FixCard, Icon, Sheet, Spinner } from '../ui'
import { hasGloss, tokens } from '../lib/gloss'
import type { Gloss } from '../lib/reply'

export function SessionScreen() {
  const l = live.use()
  overlays.use()
  // Leaving the screen (back button, another tab) stops the session; what was done is kept.
  useEffect(() => () => endQuietly(), [])
  if (!l) {
    return (
      <main class="main">
        <div class="empty stack"><p>No session running.</p><button class="btn btn-primary press" onClick={() => go('home', undefined, true)}>Back to Home</button></div>
      </main>
    )
  }
  return (
    <>
      {l.handsFree && l.phase !== 'done' ? <HandsFree l={l} /> : <Screen l={l} />}
      {overlays.get().some((o) => o.kind === 'end') && <EndSheet />}
    </>
  )
}

function useClock(l: Live) {
  const [, tick] = useState(0)
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t) }, [])
  const s = Math.floor((Date.now() - l.startedAt) / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Where you are: the step and the minutes, on one line (marks: end of review, start of wrap-up). */
function SessionBar({ l, dark }: { l: Live; dark?: boolean }) {
  useClock(l)
  const total = Math.round(TOTAL_MS / 60000)
  const done = l.phase === 'recap' || l.phase === 'done'
  const pct = done ? 1 : Math.min(0.97, (Date.now() - l.startedAt) / TOTAL_MS)
  const mins = Math.min(total, Math.floor((Date.now() - l.startedAt) / 60000))
  const step = l.phase === 'review' ? 'Review' : l.phase === 'sound' ? 'Sound' : 'Talk'
  return (
    <div class={`sessbar${dark ? ' dark' : ''}`} role="progressbar" aria-label="Session progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={mins} aria-valuetext={`${step}, ${mins} of ${total} minutes`}>
      <span class="step">{done ? 'Recap' : step}</span>
      <div class="track"><span style={{ width: `${Math.round(pct * 100)}%` }} /><i style={{ left: `${(REVIEW_MS / TOTAL_MS) * 100}%` }} /><i style={{ left: `${(WRAP_MS / TOTAL_MS) * 100}%` }} /></div>
      <span class="num">{done ? `Done · ${l.recap?.minutes ?? Math.max(1, mins)} min` : `${mins} of ${total} min`}</span>
    </div>
  )
}

const STATUS: Record<Live['status'], string> = {
  idle: '', waiting: 'Tap the mic and speak', listening: 'Listening… tap to send', thinking: 'Thinking…', speaking: 'Speaking… tap the mic to answer', paused: 'Paused',
}

function Screen({ l }: { l: Live }) {
  const done = l.phase === 'done'
  const ended = l.phase === 'recap' || done
  return (
    <div class="sess">
      <header class="sesshead">
        <button class="iconbtn press" aria-label={done ? 'Close' : 'End session'} onClick={() => (done ? go('home', undefined, true) : open({ kind: 'end' }))}><Icon.x /></button>
        <SessionBar l={l} />
        {!ended && <button class="pill press" aria-label="Switch to hands-free" onClick={() => setHandsFree(true)}><Icon.car />Hands-free</button>}
      </header>
      {l.phase === 'review' ? <Review l={l} /> : l.phase === 'sound' ? <SoundCard l={l} /> : ended ? <RecapView l={l} /> : <Chat l={l} />}
      {!ended && <Dock l={l} />}
    </div>
  )
}

function Review({ l }: { l: Live }) {
  const it = l.review.items[l.review.index]
  return (
    <div class="chat">
      <p class="scene"><span>Quick review · {Math.min(l.review.index + 1, l.review.items.length)} of {l.review.items.length}</span><span>Say it in Spanish, out loud.</span></p>
      {it && (
        <section class="card reviewcard" aria-live="polite">
          <span class="label">How do you say…</span>
          <p class="cue">{it.card.cue.replace(/^how do you say:?\s*/i, '')}</p>
          {l.review.shown && (
            <>
              <span class={`chip verdict ${l.review.shown === 'right' ? 'ok' : l.review.shown === 'close' ? 'gold' : 'red'}`}>{l.review.shown === 'right' ? '¡Muy bien!' : l.review.shown === 'close' ? 'Almost' : 'Not quite'}</span>
              <p class="answer">{it.card.answer}</p>
              {it.heard && l.review.shown !== 'right' && <p class="muted">You said: “{it.heard}”</p>}
            </>
          )}
          {!l.review.shown && l.interim && <p class="muted">“{l.interim}”</p>}
        </section>
      )}
      <ErrorBox l={l} />
      {it && !l.review.shown && <button class="link press" style={{ alignSelf: 'center' }} onClick={showAnswer}>I don’t know: show the answer</button>}
      <button class="link press" style={{ alignSelf: 'center' }} onClick={skipReview}>Skip to the conversation</button>
    </div>
  )
}

/** Sound of the day: the tip, the 3 words (modelled in two voices), a clear yes / not yet on each. */
function SoundCard({ l }: { l: Live }) {
  const s = soundInfo(l.sound?.id)
  if (!s || !l.sound) return null
  const cur = l.sound
  return (
    <div class="chat">
      <p class="scene"><span>Sound of the day · {s.label}</span><span>Listen, then say each word.</span></p>
      <section class="card soundcard" aria-live="polite">
        <p class="tip">{s.tip}</p>
        <ol class="soundwords">
          {s.words.map(([es, en], i) => (
            <li class={i === cur.word ? 'on' : ''}>
              <button class="press" onClick={() => sayText(es)} aria-label={`Hear ${es}`}><Icon.speaker /></button>
              <b lang="es">{es}</b><span class="muted">{en}</span>
              {cur.results[i] === true ? <span class="chip ok"><Icon.check />¡Eso!</span> : cur.results[i] === false ? <span class="chip gold">Not yet</span> : null}
            </li>
          ))}
        </ol>
        {cur.tip && <p class="soundfix"><b>{cur.heard ? `Heard “${cur.heard}”. ` : ''}</b>{cur.tip}{cur.again ? ' Try once more.' : ''}</p>}
      </section>
      <ErrorBox l={l} />
      <button class="link press" style={{ alignSelf: 'center' }} onClick={skipSound}>Skip to the conversation</button>
    </div>
  )
}

function Chat({ l }: { l: Live }) {
  const sc = getScenario(l.scenario)
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState<Record<string, boolean>>({})
  const [openPhrases, setOpenPhrases] = useState(false)
  useEffect(() => { const el = ref.current; if (el) el.scrollTop = el.scrollHeight }, [l.bubbles.length, l.bubbles[l.bubbles.length - 1]?.text, l.interim, l.error])
  return (
    <div class="chat" ref={ref} aria-live="polite">
      <div class="scene">
        <b>{sc.title}</b><span>{sc.goal}</span>
        {/* Open at the start; folds away once the conversation is going (tap to open again). */}
        {l.turns < 2 || openPhrases ? (
          <div class="phrases" aria-label="Useful today">
            <span class="label">Useful today · tap to hear</span>
            {sc.phrases.map(([es, en]) => <button class="phrase press" onClick={() => sayText(es)}><b>{es}</b><span>{en}</span></button>)}
          </div>
        ) : <button class="link press" style={{ alignSelf: 'center' }} onClick={() => setOpenPhrases(true)}>Useful today ({sc.phrases.length})</button>}
        <span class="small">Don’t know a word? Tap it, or ask “¿Qué significa…?”. Lost? Say “en inglés”.</span>
      </div>
      {l.bubbles.map((b) => b.who === 'me' ? <Mine b={b} /> : (
        <TutorBubble b={b} hide={!!sc.phone && !shown[b.id] && (b.plays ?? 0) < HINT_AFTER} onShow={() => setShown({ ...shown, [b.id]: true })} />
      ))}
      {l.status === 'listening' && l.interim && <div class="bubble me ghost">{l.interim}</div>}
      <ErrorBox l={l} />
    </div>
  )
}

function TutorBubble({ b, hide, onShow }: { b: Bubble; hide: boolean; onShow: () => void }) {
  const [pick, setPick] = useState<{ word: string; g?: Gloss | null; busy?: boolean } | null>(null)
  if (b.streaming && !b.text) return <div class="bubble tutor" aria-label="Thinking"><span class="dots"><i /><i /><i /></span></div>
  if (hide) return <button class="bubble tutor hidden-text press" onClick={onShow}><span><Icon.phone /> Phone call: listen first. The words show after the 3rd play (Repeat), or tap here.</span></button>
  const tap = async (word: string) => {
    if (pick?.word === word) { setPick(null); return }
    setPick({ word, busy: true })
    const g = await lookup(b.id, word)
    setPick((cur) => (cur?.word === word ? { word, g } : cur))
  }
  const line = (text: string) => tokens(text).map((t) => t.word
    ? <span role="button" tabIndex={0} class={`w${hasGloss(b.gloss, t.text) ? ' g' : ''}${pick?.word === t.text ? ' on' : ''}`} onClick={() => tap(t.text)} onKeyDown={(e) => { if (e.key === 'Enter') void tap(t.text) }}>{t.text}</span>
    : t.text)
  return (
    <div class="bubble tutor">
      {b.segs ? b.segs.map((s) => <span class={s.lang === 'en' ? 'en' : ''}>{s.lang === 'en' || b.streaming ? s.text : line(s.text)}</span>) : <span>{b.streaming ? b.text : line(b.text)}</span>}
      {pick && (
        <span class="gloss" role="status">
          <b>{pick.word}</b>{' '}
          {pick.busy ? <Spinner /> : pick.g ? <>· {pick.g.en}{pick.g.note && <span class="muted"> · {pick.g.note}</span>}</> : <span class="muted">· couldn’t look it up</span>}
        </span>
      )}
      {!b.streaming && <button class="play press" onClick={() => replay(b.id)} aria-label="Hear it again"><Icon.speaker />Hear again</button>}
    </div>
  )
}

function Mine({ b }: { b: Bubble }) {
  const [peek, setPeek] = useState(false)
  return (
    <>
      <div class="bubble me">{b.text}</div>
      {b.corrections?.filter((c) => c.big).map((c) => c.revealed || peek ? (
        <FixCard f={c} typeLabel={TYPE_LABEL[c.type]} />
      ) : (
        <button class="fix try press" onClick={() => setPeek(true)}>
          <span class="right">Try to fix it yourself first</span>
          <span class="why">{TYPE_LABEL[c.type]} · tap to see the answer</span>
        </button>
      ))}
    </>
  )
}

function ErrorBox({ l }: { l: Live }) {
  if (!l.error) return null
  if (l.error.msg === 'MIC_DENIED') {
    return (
      <div class="err" role="alert">
        <b>The microphone is blocked</b>
        <span>Chrome: tap the icon left of the address, then Permissions → Microphone → Allow. Installed app: long-press the Maestro Sarasua icon → App info → Permissions → Microphone. If your work profile blocks it, you can still type your answers (keyboard button).</span>
        <button class="btn btn-sm press" onClick={resume}>Try again</button>
      </div>
    )
  }
  return (
    <div class="err" role="alert">
      <span>{l.error.msg}</span>
      {l.error.retry && <button class="btn btn-sm press" onClick={retry}>Try again</button>}
      {/API key/.test(l.error.msg) && <button class="btn btn-sm press" onClick={() => go('settings', 'key')}>Open Settings</button>}
    </div>
  )
}

/** A correction (or a missed review answer) stays here until you tap the button. */
function AckPanel({ l }: { l: Live }) {
  return (
    <footer class="dock ack">
      {l.awaitingAck === 'correction' && (
        <div class="pinned" role="note" aria-label="Correction">
          {l.pinned.map((c) => (
            <>
              <FixCard f={c} typeLabel={TYPE_LABEL[c.type]} />
              <SayIt fix={c.fix} />
            </>
          ))}
        </div>
      )}
      <button class="btn btn-primary btn-big press" style={{ width: '100%' }} onClick={ack}>{l.awaitingAck === 'review' ? 'Next' : 'Got it, continue'}</button>
    </footer>
  )
}

/** Hear the correction, then say it yourself: the app checks it (saying it fixes it in memory). */
function SayIt({ fix }: { fix: string }) {
  const [st, setSt] = useState<{ on?: boolean; heard?: string; ok?: boolean }>({})
  const [m, setM] = useState<Listening | null>(null)
  useEffect(() => () => m?.cancel(), [m])
  const toggle = () => {
    if (m) { m.stop(); return }
    const lis = listenFix((t) => setSt({ on: true, heard: t }))
    if (!lis) return
    setM(lis); setSt({ on: true })
    lis.result.then((heard) => {
      setM(null)
      const ok = !!heard && grade(heard, fix, [], 'lenient') !== 'wrong'
      setSt({ heard, ok })
      if (!ok) sayText(fix)
    }, () => { setM(null); setSt({}) })
  }
  return (
    <div class="sayit">
      <button class="btn btn-quiet btn-sm press" onClick={() => sayText(fix)}><Icon.speaker />Hear it</button>
      <button class={`btn btn-sm press ${m ? 'btn-danger' : 'btn-secondary'}`} onClick={toggle}>{m ? <><Icon.stop />Done</> : <><Icon.mic />Say it</>}</button>
      {st.ok === true && <span class="chip ok"><Icon.check />¡Eso!</span>}
      {st.ok === false && <span class="chip gold">Listen, then try again</span>}
      {st.on && st.heard && st.ok === undefined && <span class="muted small">“{st.heard}”</span>}
    </div>
  )
}

function Dock({ l }: { l: Live }) {
  if (l.awaitingAck) return <AckPanel l={l} />
  if (l.phase === 'sound') return <SoundDock l={l} />
  return <TalkDock l={l} />
}

function SoundDock({ l }: { l: Live }) {
  const listening = l.status === 'listening'
  const st = l.status === 'paused' ? 'Paused' : listening ? (l.interim === '…' ? 'Checking…' : 'Your turn: say the word') : l.status === 'speaking' ? 'Listen…' : ''
  return (
    <footer class="dock">
      <span class="status" role="status">{st}</span>
      <div class="dockrow">
        <span class="side" />
        {l.status === 'paused'
          ? <button class="mic press" aria-label="Resume" onClick={resume}><Icon.play /></button>
          : <button class={`mic press${listening ? ' on' : ''}`} aria-label={listening ? 'Done' : 'Speak'} disabled={!listening && l.status !== 'speaking'} onClick={micTap}>{listening ? <Icon.stop /> : <Icon.mic />}</button>}
        <button class="side press" aria-label="Hear it again" onClick={repeatLast}><Icon.repeat />Again</button>
      </div>
    </footer>
  )
}

function TalkDock({ l }: { l: Live }) {
  const [typing, setTyping] = useState(!canListen())
  const [text, setText] = useState('')
  const listening = l.status === 'listening'
  const canTalk = l.status === 'waiting' || l.status === 'speaking' || listening
  const submit = () => { if (text.trim()) { sendTyped(text); setText('') } }
  return (
    <footer class="dock">
      {typing ? (
        <form class="typebar" onSubmit={(e) => { e.preventDefault(); submit() }}>
          <input class="field" value={text} placeholder="Type in Spanish…" aria-label="Type your answer" onInput={(e) => setText((e.target as HTMLInputElement).value)} enterKeyHint="send" autoComplete="off" autoCorrect="off" spellcheck={false} lang="es" />
          <button class="send press" type="submit" aria-label="Send" disabled={!text.trim() || l.status === 'thinking'}><Icon.send /></button>
        </form>
      ) : <span class="status" role="status">{l.status === 'paused' && !l.error ? 'Paused' : l.status === 'listening' && l.interim === '…' ? 'Writing down what you said…' : STATUS[l.status]}</span>}
      <div class="dockrow">
        <button class="side press" aria-label={typing ? 'Speak instead' : 'Type instead'} onClick={() => { cancelListening(); setTyping(!typing) }}>{typing ? <Icon.mic /> : <Icon.keyboard />}{typing ? 'Speak' : 'Type'}</button>
        {l.status === 'paused' && !l.error
          ? <button class="mic press" aria-label="Resume" onClick={resume}><Icon.play /></button>
          : <button class={`mic press${listening ? ' on' : ''}`} aria-label={listening ? 'Stop and send' : 'Speak'} disabled={!canTalk || typing} onClick={micTap}>{listening ? <Icon.stop /> : l.status === 'thinking' ? <Spinner /> : <Icon.mic />}</button>}
        <button class="side press" aria-label="Repeat" onClick={repeatLast} disabled={l.status === 'thinking'}><Icon.repeat />Repeat</button>
      </div>
    </footer>
  )
}

function RecapView({ l }: { l: Live }) {
  const r = l.recap
  if (!r) {
    return (
      <div class="chat">
        <div class="empty stack" style={{ alignItems: 'center' }}><Spinner /><p>Writing your recap…</p></div>
        <ErrorBox l={l} />
      </div>
    )
  }
  return (
    <div class="chat">
      <section class="recap" aria-label="Recap">
        <h2 class="h2">Recap</h2>
        <div class="stats">
          <div class="stat"><b class="num">{r.minutes}</b><span>{r.minutes === 1 ? 'minute' : 'minutes'}</span></div>
          <div class="stat"><b class="num">{l.turns ? `${r.spoke}%` : '–'}</b><span>you spoke</span></div>
          <div class="stat"><b class="num">{r.reviewed ? `${r.reviewOk}/${r.reviewed}` : '–'}</b><span>review</span></div>
        </div>
        <p>{r.noteEn}</p>
        {r.noteEs && <p class="muted"><i>{r.noteEs}</i></p>}
        {r.fixes.length > 0 && <h3 class="h3">Your top {r.fixes.length === 1 ? 'fix' : `${r.fixes.length} fixes`}</h3>}
        {r.fixes.map((f) => (
          <FixCard f={f} typeLabel={TYPE_LABEL[f.type]} style={{ alignSelf: 'stretch', maxWidth: 'none' }} />
        ))}
        {r.words.length > 0 && (
          <>
            <h3 class="h3">New words</h3>
            <div class="words">{r.words.map((w) => <span class="word"><b>{w.es}</b> · {w.en}</span>)}</div>
          </>
        )}
        {r.added > 0 && <p class="muted">{r.added} added to your review list (back tomorrow).</p>}
        {l.phase !== 'done' && <p class="muted tcenter">Reading it aloud…</p>}
        <button class="btn btn-primary press" onClick={() => go('home', undefined, true)}>Done</button>
      </section>
    </div>
  )
}

function HandsFree({ l }: { l: Live }) {
  const paused = l.status === 'paused'
  const icon = l.status === 'listening' ? <Icon.mic /> : l.status === 'speaking' ? <Icon.speaker /> : paused ? <Icon.pause /> : <span class="dots"><i /><i /><i /></span>
  return (
    <div class="hf">
      <div class="top">
        <button class="press" onClick={() => setHandsFree(false)} aria-label="Use the screen"><Icon.back />Show screen</button>
        <span class="sr" role="status">{paused ? 'Paused' : l.status}</span>
      </div>
      <SessionBar l={l} dark />
      <div class={`orb ${l.status}`} aria-hidden="true"><span>{icon}</span></div>
      {l.error?.mic && <p class="tcenter">The microphone is blocked. Tap “Screen” for help.</p>}
      {l.error && !l.error.mic && !l.error.retry && <p class="tcenter">{l.error.msg}</p>}
      <div class="hfbtns">
        <button class="hfbtn wide press" onClick={() => (paused ? (l.error?.retry ? retry() : resume()) : pause())} aria-label={paused ? 'Resume' : 'Pause'}>{paused ? <><Icon.play />Resume</> : <><Icon.pause />Pause</>}</button>
        <button class="hfbtn press" onClick={repeatLast} aria-label="Repeat"><Icon.repeat />Repeat</button>
        <button class="hfbtn end press" onClick={finishNow} aria-label="End"><Icon.stop />End</button>
      </div>
    </div>
  )
}

function EndSheet() {
  const l = live.get()
  return (
    <Sheet title="End the session?">
      <p class="muted">The recap lists your top fixes and adds them to your review.</p>
      <button class="btn btn-primary press" onClick={() => { history.back(); finishNow() }}>End and see my recap</button>
      <button class="btn btn-quiet press" onClick={() => { history.back(); setTimeout(() => go('home', undefined, true), 0) }}>Quit without a recap</button>
      {l && l.phase === 'talk' && <button class="btn btn-quiet press" onClick={() => history.back()}>Keep going</button>}
    </Sheet>
  )
}
