# Maestro Sarasua

Voice-first Spanish conversation practice for the phone (Pixel, Chrome). Installable, opens offline, 10 to 11 minutes a day.

(Formerly *Hablemos*. Saved progress and old backups keep working: the phone storage and backup format are unchanged.)
Same family as Chef Luc, Travel Sidekick and the Control Center: navy and gold, the fleur-de-lis. The icon is Señor Sarrassoua, my high-school Spanish teacher, saying “¡Hablemos!”.

- **Open it:** https://sachafontaine-cell.github.io/Maestro-Sarrassoua/ then Chrome ⋮ → *Install app* (or *Add to Home screen*).
- **Update:** Settings → the version at the bottom checks right away. The app also checks when opened and every 30 minutes, and updates when you leave it (never mid-session).

![Home, review, conversation with a correction card, recap, hands-free](docs/screens-1.png)
![Progress, blocked microphone, placement test, Stage 2 phone call, dark mode](docs/screens-2.png)

No personal data or keys live in this public repository. Everything stays on your phone (IndexedDB), with a JSON backup you control.

## One-time setup

### 1. Publish the app (2 min, on github.com)
1. Repository **Settings → General → Danger zone → Change visibility → Public** (free GitHub Pages needs a public repository).
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
3. **Actions → Deploy web app → Run workflow** (or push any commit). Every push to the default branch tests, builds and publishes.

### 2. AI key (2 min, on the phone): Gemini, free
1. Open https://aistudio.google.com/apikey → **Create API key** → **Create in new project** → copy it (starts with `AIza`). Never turn on billing in that Google project: it would lose the free tier.
2. In Hablemos: **Home → Add your AI key** (it opens Settings → AI key) → **Paste key**. It is checked without spending anything.

Want Claude instead (better corrections, about $2–4 a month)? Paste a Claude key (`sk-ant-…`, from https://console.anthropic.com/settings/keys) in the same place. The app picks the AI from the key; switch back any time by pasting the other one.

The key stays on this phone only (IndexedDB). It is sent only to Google (or Anthropic), in a header, never logged, and never written into a backup.

### 3. Install on the Pixel (1 min)
1. Open the link above in **Chrome** → ⋮ → **Install app**. On a work-managed phone this is a web app, not an APK, so it is allowed.
2. Open Hablemos from the home screen and start a session. The first time you tap the mic, Chrome asks for the **microphone**: **Allow**.
   - Said no by mistake? Installed app: long-press the Hablemos icon → **App info → Permissions → Microphone → Allow**. In Chrome: the icon left of the address → **Permissions → Microphone**.
   - If your work profile blocks the microphone for websites, you can still type your answers (keyboard button).
3. Better voices: Android **Settings → System → Languages → Text-to-speech → Google → Install voice data → Spanish (and English)**. Then Settings → Accents in Hablemos picks the best one by itself.

## What's in version 1.0
- **Home**: one big *Start today's session* button, today's scenario (picked for your weakest areas), the streak. *Start hands-free* is right under it.
- **Session** (10 to 11 minutes; one header line shows the step and the minutes):
  1. **Spaced review (1½ min)**: "How do you say…?" spoken; you answer out loud; graded on the phone. Items come back after 1 day, 3 days, 1 week, 2 weeks, 1 month; a miss starts over.
  - **Sound of the day (about 1 min, first session of the day)**: one sound that's hard for French speakers (r, rr, j, b = v, u, no nasal vowels, ll/y, z/ce/ci, silent h, final e). A one-line tip, each of 3 words in two voices, then you say it: Gemini listens to your recording and says *¡Eso!* or *not yet*, with a tip and one more try. Your weakest sounds come back most. *Skip to the conversation* any time.
  2. **Role-play** (until about minute 8½; it wraps up from 7). It opens with **Useful today**: 3 key phrases for the scene, with English, tap to hear (read aloud in hands-free), folded away once you're talking. Then you talk with Rosa (your housekeeper, Mexico City, usted and polite imperatives) or Catalina (your educated Colombian friend, usted, refined expressions, no street slang). Short tutor turns so you speak at least half the time, slightly above your level, slower when you struggle. Small slips are recast; repeated or important mistakes ask you to fix it yourself first ("¿Cómo se dice…?"). Big mistakes show as a written card with a one-line why (hands-free: saved for the recap). French interference is flagged on its own.
  3. **Recap (under 1 min)**: your top 3 fixes, written (with the why) and read aloud, added to the review (at most 5 new review items per session, so the short review keeps up).
- **Stopped early? Continue later**: leave a session before the recap (or close the app) and Home offers *Continue where you left off* the same day: the review picks up at the next item, the conversation where it was (she repeats her last line), with the minutes already done. Saved on the phone after every answer; no extra AI cost. *Start a new session instead* drops it.
- **Corrections you say yourself**: a big correction stays on screen with **Hear it** and **Say it** (checked on the phone) until you tap **Got it**.
- **Tap a word** in the tutor's line to see what it means: verbs show their infinitive, tense and person ("compró · you bought · comprar · past · usted"). Dotted words are explained instantly; any other word is looked up. Words you tap join your review list. The tutor also keeps to the present, ir a + infinitive and the simple past at your level.
- **Tap-to-talk**: tap the gold mic, speak (pauses are fine), tap again to send. Tap it while the tutor talks to interrupt. Tap a tutor bubble to hear it again.
- **Hands-free** (driving, walking the dog): three big buttons (Pause, Repeat, End), nothing to read, everything spoken, it listens by itself after the tutor. The screen stays on.
- **Voice commands** (any time): **"repite"** (from the 3rd play of a line: slower, and a phone call shows the words), **"más despacio"** (and "más rápido"), **"en inglés"**, **"terminar"**.
- **How far you've come** (Progress, and once a week a note on Home): your last 2 weeks next to 2 weeks a month earlier (early on: your first sessions): words per answer, how much you speak, slips and big mistakes per 10 answers, review accuracy, and the mistake type that dropped most.
- **Progress**: level (and the placement test in 3 short saved parts (checked in the background, retake any time; a question’s words show from its 3rd play)), Stage 1 / Stage 2, mistakes by type (verb forms, vocabulary, gender, French interference, listening), words learned, session history.
- **Stage 2 unlocks by itself** at A2, after 8 finished Stage 1 sessions with few big mistakes lately. You can switch stage any time.
- **Settings**: API key, voice speed and test, hands-free default, mic test, accents (Catalina's region: Bogotá, Medellín, Cali, Barranquilla, Bucaramanga) and voices, backup (export/import JSON), cost this session / month.

## Where to change what (one place each)
| Thing | Change it in |
|---|---|
| AI key (Gemini or Claude) | Settings → AI key (Home's button leads there) |
| Speaking speed | Settings → Voice ("más despacio" / "más rápido" change the same setting) |
| Hands-free by default | Settings → Voice (the session's car button switches only the current session) |
| Voices, Catalina's region | Settings → Accents |
| Stage 1 / Stage 2, challenge (Easy / Medium / Hard), placement test | Progress → Level and Stage (Home's unlock banner leads there) |
| Today's scenario | Home → Change |
| Backup | Settings → Backup |

## Daily reminders
Four a day (8:30 a.m., 12:30 p.m., 6:30 p.m., 9:00 p.m.), each a little more urgent; short, one consistent daily cue, and streak ("don't lose it") wording only later in the day, as habit and reminder research suggests. The alerts come from **Google Calendar**, in a separate calendar (now named *Reminders*), so the main calendar stays clear. Keep that calendar ticked and synced on the phone, or its alerts don't ring: daily events marked *free*, alert at the time of the event. A web app can't ring by itself while it's closed. Already practised? Just dismiss them. To change the times, edit the 4 events in that calendar. Home shows the same ladder and stops nudging once today's session is done.

## Cost
**Gemini (default): free** on the free tier. If it says the free limit is reached, wait a minute; when one Flash model is busy the app tries the next one by itself.

**Claude (optional):** Sonnet 5.5 (`claude-sonnet-5-5`): $2 per million input tokens, $10 output, **$0.10 cached**. The tutor's instructions and the conversation so far are cached (prompt caching), so each turn pays full price only for what's new. Expect roughly **$0.05–0.15 per session, about $2–4 a month** for daily practice. Settings → Cost shows the running estimate (this session, this month); the real bill is in the Claude Console.

## Choices made (and how to undo them)
| Choice | Why | To change it |
|---|---|---|
| Useful today (3 phrases per scene), saying corrections out loud, at most 5 new review items per session | Priming before a task and producing the fix right away help most at A1–A2; a review backlog kills spaced repetition | `phrases` in `src/lib/curriculum.ts`; `SayIt` in `src/screens/session.tsx`; `MAX_NEW_CARDS` in `src/lib/session.ts` |
| Sound of the day: one sound, 3 words, two voices, a clear yes / not yet on your own recording | Pronunciation teaching works (meta-analyses: Lee, Jang & Plonsky 2015; Saito & Plonsky 2019), best on single sounds with explicit feedback, repeated over weeks (ASR feedback: Ngo, Chen & Lai 2024); hearing several voices improves production (high-variability training) | `SOUNDS` in `src/lib/pron.ts`; `soundLoop` in `src/lib/session.ts` (remove the `soundDue()` call in `afterReview` to turn it off) |
| How far you've come, weekly | Monitoring progress helps reach goals, more when it's recorded and shown (Harkin et al. 2016) | `src/lib/howfar.ts`; the Home note in `src/screens/home.tsx` |
| Gemini Flash (free) by default, Claude Sonnet 5.5 if you paste a Claude key | Free; Claude stays one paste away | The key decides (Settings → AI key). Code: `src/lib/ai.ts` (Claude + routing), `src/lib/gemini.ts` |
| Little thinking on chat turns, more for grading the placement test | Quick replies matter when talking | `effort` in `src/lib/ai.ts` / `placement.ts`; `thinkingFor` in `gemini.ts` |
| Claude only: refusal fallback on (`fallbacks: "default"`) | If Claude ever declines a turn, the API retries it on another model by itself | Remove in `src/lib/ai.ts`. If the API rejects this request shape, the app switches to a plain request by itself |
| Rosa (Mexico City), Catalina (Bogotá by default) | Personas for the two stages | `src/lib/prompts.ts`, `src/lib/curriculum.ts` |
| Stage 2 rule: A2 + 8 sessions + ≤0.35 big mistakes per turn | "When the app judges I'm ready" | `UNLOCK` in `src/lib/plan.ts` |
| Starting level A1+, first review items from your placement weak spots | From your placement test | `defaultProfile` in `src/lib/model.ts`, `SEEDS` in `src/lib/srs.ts` |
| Challenge: **Easy** (default: a hair above your level, a new word every few replies), Medium (a bit above, a new word every other reply), Hard (clearly above) | Easy enough to succeed by trying and thinking | Progress → Level → Challenge. Code: `src/lib/challenge.ts` |
| Corrections and missed review answers stay on screen until “Got it” / “Next” (screen mode) | Time to absorb them | `waitAck` in `src/lib/session.ts` |
| Answers graded on the phone (fuzzy match), not by the AI | Instant and free | `src/lib/grade.ts` |
| 10 to 11 minutes in all: review up to 1½, sound of the day only if started by 2½, wrap-up from 7, conversation ends by 8½, then a short recap (fixes read aloud, the whys only on screen) | You prefer short sessions | `TOTAL_MS`, `REVIEW_MS`, `WRAP_MS`, `END_MS` in `src/lib/session.ts` |
| Hands-free ignores the app's own voice: a short margin after she speaks, the end of her line dropped if it's heard back, and Gemini told what she just said so it writes only you | In the car, the speakers play her last words a moment late and the phone's mic picked them up as you | `stripEcho` and the `whenQuiet` margin in `src/lib/speech.ts` / `session.ts`; `ECHO` in `gemini.ts` |
| With car Bluetooth, the app listens with the phone's own mic (Gemini hearing) | Opening the car's Bluetooth mic switches the car to call mode (the beep) and cut Rosa off | Settings → Voice → Car Bluetooth: use the phone's mic. Code: `phoneMicId` in `src/lib/ears.ts` |
| Gemini writes down what you say (records you, then transcribes exactly, mistakes and French words included) | The phone's recognizer missed words with an accent | Settings → Voice → Hearing you → Phone. Code: `src/lib/ears.ts`, `geminiTranscribe` in `gemini.ts` |
| Each choice lives in one place (this table) | So any one can be walked back alone | Edit that one place; later changes come as one commit each (`git revert <commit>`) |

## How it stays fast
The first screen needs no network: everything is read from the phone at start. The Claude library (only if you use Claude) loads in the background after the first screen. The tutor's answer streams in, and each sentence is spoken as soon as it arrives. Review grading, voice commands, scheduling and today's pick are plain code (milliseconds).

## Develop
`npm install`, `npm run dev`, `npm test` (reply streaming, voice commands, grading, review intervals, cost, level/streak/unlock, voices, backup), `npm run e2e` (builds, then an emulated Pixel 7 in Chromium with a fake microphone, voice, Gemini and Claude: first run, a Gemini session, a whole tap-to-talk session with voice commands, hands-free, blocked microphone, wrong key, placement test, backup, Stage 2 phone call, offline start, dark mode). Icon: `npm run icons` (design in `scripts/icon-designs.mjs`, the teacher in `scripts/teacher.mjs`).

Files: `src/lib/session.ts` (the session), `ai.ts` + `gemini.ts` (the AI), `prompts.ts` (what the tutor is told), `reply.ts` (reads the streamed answer), `speech.ts` (mic and voice), `srs.ts` (review), `plan.ts` (today's pick, level, unlock), `data.ts`/`db.ts` (IndexedDB); screens in `src/screens/`.

**Tested here:** all of the above in an emulated Pixel 7. **Not testable here:** the real microphone, Google's speech recognition and your phone's voices. The first session on the phone is the real check (5-minute checklist: allow the mic, tap-to-talk one turn, say "repite", switch to hands-free with the car button, say "terminar").
