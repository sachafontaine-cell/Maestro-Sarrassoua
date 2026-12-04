// Full-page screenshots of every main screen (for design reviews). Not part of npm run e2e.
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { serve } from './serve.mjs'
import { fakeClaude } from './fake-claude.mjs'
const { chromium, devices } = createRequire(import.meta.url)('playwright')
const OUT = process.argv[2] ?? 'tests/e2e/shots'
const BASE = 'http://localhost:4321/Maestro-Sarrassoua/'
const srv = await serve()
const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] })
const ctx = await browser.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 1, serviceWorkers: 'block', permissions: ['microphone'] })
await ctx.addInitScript(readFileSync(new URL('./fakes.js', import.meta.url), 'utf8'))
const p = await ctx.newPage()
await fakeClaude(p)
const shot = async (n) => { await p.addStyleTag({ content: 'html,body,.shell{height:auto!important}.main{overflow:visible!important}' }); await p.screenshot({ path: `${OUT}/${n}.png`, fullPage: true }) }
await p.goto(BASE); await p.waitForTimeout(500); await shot('home-nokey')
await p.goto(BASE + '#/settings'); await p.waitForTimeout(300); await shot('settings-nokey')
await p.getByRole('textbox', { name: 'API key' }).fill('AIzaSyTEST0000000000000000000000000')
await p.getByRole('button', { name: 'Save' }).click()
await p.getByText('Gemini key saved').waitFor()
await p.waitForTimeout(300); await shot('settings')
await p.goto(BASE); await p.waitForTimeout(400); await shot('home')
await p.goto(BASE + '#/progress'); await p.waitForTimeout(400); await shot('progress')
await p.goto(BASE + '#/placement'); await p.waitForTimeout(400); await shot('placement-intro')
await browser.close(); srv.close?.()
