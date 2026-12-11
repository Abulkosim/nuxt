// Measures scroll timing during a page transition in the #37130 repro.
// usage: node measure.mjs <baseURL> <chromium|webkit> <scenario> <outDir> [shots]
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire('/Users/abulkosim/Desktop/github/nuxt/package.json')
const pw = require('/Users/abulkosim/Desktop/github/nuxt/node_modules/.pnpm/playwright@1.65.2/node_modules/playwright')

const [baseURL, browserName, scenario, outDir, withShots] = process.argv.slice(2)
mkdirSync(outDir, { recursive: true })

const SCENARIOS = {
  'overlap': { start: '/', link: '/b' },
  'out-in': { start: '/', link: '/out-in' },
  'hash': { start: '/', link: '/b#section-5', target: '#section-5' },
  'back': { start: '/', link: '/b', back: true },
  'stacked': { start: '/stacked-a', link: '/stacked-b' },
  'global': { start: '/g1', link: '/g2' },
}
const sc = SCENARIOS[scenario]

const browser = await pw[browserName].launch()
const page = await browser.newPage({ viewport: { width: 900, height: 700 } })
await page.goto(baseURL + sc.start, { waitUntil: 'networkidle' })
await page.waitForTimeout(800)
await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
await page.waitForTimeout(400)
const yBefore = await page.evaluate(() => Math.round(window.scrollY))

async function startSampling () {
  await page.evaluate(() => {
    const t0 = performance.now()
    window.__t0 = t0
    window.__finishAt = undefined
    window.__samples = []
    const tick = () => {
      const mains = [...document.querySelectorAll('.pages > main')]
      window.__samples.push({
        t: Math.round(performance.now() - t0),
        y: Math.round(window.scrollY),
        pages: mains.map(m => (m.textContent.match(/Page \S+|Control/) || ['?'])[0] + '@' + Number(getComputedStyle(m).opacity).toFixed(2)).join(' + '),
      })
      if (performance.now() - t0 < 2500) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}

async function shots (times) {
  if (!withShots) return
  const start = Date.now()
  for (const ms of times) {
    const wait = ms - (Date.now() - start)
    if (wait > 0) await page.waitForTimeout(wait)
    await page.screenshot({ path: `${outDir}/${scenario}-${browserName}-${String(ms).padStart(4, '0')}ms.png` })
  }
}

if (sc.back) {
  await page.click(`a[href="${sc.link}"]`)
  await page.waitForTimeout(2000)
  await startSampling()
  await Promise.all([page.goBack(), shots([150, 500, 900, 1300])])
} else {
  await startSampling()
  await Promise.all([page.click(`a[href="${sc.link}"]`), shots([150, 500, 900, 1300])])
}
await page.waitForTimeout(2600)

const { samples, finishAt, url, targetTop } = await page.evaluate(sel => ({
  samples: window.__samples,
  finishAt: window.__finishAt === undefined ? null : Math.round(window.__finishAt - window.__t0),
  url: location.pathname + location.hash,
  targetTop: sel ? Math.round(document.querySelector(sel).getBoundingClientRect().top) : null,
}), sc.target)

const startY = samples[0].y
const finalY = samples.at(-1).y
const firstMove = samples.find(s => s.y !== startY)
const settled = samples.find((s, i) => samples.slice(i).every(x => x.y === finalY))
const jumps = samples.slice(1).map((s, i) => Math.abs(s.y - samples[i].y))
const result = {
  browser: browserName,
  scenario,
  url,
  scrollYBeforeNavigation: yBefore,
  startY,
  finalY,
  targetTopAfter: targetTop,
  transitionFinishedAt: finishAt,
  firstScrollMoveAt: firstMove?.t ?? null,
  scrollSettledAt: settled?.t ?? null,
  scrollsBeforeTransitionEnds: finishAt !== null && firstMove ? firstMove.t < finishAt : null,
  framesWithScrollChange: jumps.filter(j => j > 0).length,
  largestSingleFrameJump: Math.max(0, ...jumps),
}
const trace = samples.filter((s, i) => i === 0 || s.pages !== samples[i - 1].pages || s.y !== samples[i - 1].y || Math.floor(s.t / 100) !== Math.floor(samples[i - 1].t / 100))
writeFileSync(`${outDir}/${scenario}-${browserName}.json`, JSON.stringify({ result, trace }, null, 2))
console.log(JSON.stringify(result))
await browser.close()
