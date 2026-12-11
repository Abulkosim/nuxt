// Records a video of one navigation in the #37130 repro and prints when the click happened.
// usage: node record.mjs <baseURL> <chromium|webkit> <startPath> <linkHref> <outFile.webm>
import { createRequire } from 'node:module'

const require = createRequire('/Users/abulkosim/Desktop/github/nuxt/package.json')
const pw = require('/Users/abulkosim/Desktop/github/nuxt/node_modules/.pnpm/playwright@1.65.2/node_modules/playwright')

const [baseURL, browserName, start, link, outFile] = process.argv.slice(2)
const size = { width: 900, height: 700 }
const browser = await pw[browserName].launch()
const context = await browser.newContext({ viewport: size, recordVideo: { dir: '/tmp/n37130/video-tmp', size } })
const t0 = Date.now()
const page = await context.newPage()
await page.goto(baseURL + start, { waitUntil: 'networkidle' })
await page.waitForTimeout(800)
await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
await page.waitForTimeout(700)
const clickAt = Date.now() - t0
await page.click(`a[href="${link}"]`)
await page.waitForTimeout(2200)
await context.close()
await page.video().saveAs(outFile)
await browser.close()
console.log(JSON.stringify({ outFile, clickAtMs: clickAt }))
