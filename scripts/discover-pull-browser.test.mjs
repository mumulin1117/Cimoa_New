import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { create_scenario } from '../src/stores/scenarios.js'
import { APP_CONSENT_REVISION } from '../src/utils/appConsent.js'
import { STATE_KEY } from '../src/utils/statePersistence.js'

const { chromium } = createRequire(import.meta.url)(process.env.CIMOA_BROWSER_MODULE || 'playwright')
const browser = await chromium.launch({ channel: process.env.CIMOA_BROWSER_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(6000)
  const origin = 'http://cimoa.test'
  const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' }
  await page.route(origin + '/**', async route => {
    const pathname = new URL(route.request().url()).pathname
    const file = path.join('dist/build/h5', pathname === '/' ? 'index.html' : pathname)
    try {
      await route.fulfill({ body: await readFile(file), contentType: mime[path.extname(file)] || 'application/octet-stream' })
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      await route.fulfill({ status: 404 })
    }
  })
  const now = Date.now(), data = create_scenario('default', now)
  data.users[0].onboarding_status = 'complete'
  data.app_consent = { revision: APP_CONSENT_REVISION, accepted_at: now }
  data.settings[0].discover_guide = { revision: 1, outcome: 'completed', completed_at: now }
  await page.addInitScript(({ key, data }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ type: 'object', data }))
  }, { key: STATE_KEY, data })
  await page.goto(origin + '/#/pages/discover/index?voice=user_zane')
  const name = page.locator('.person-card .name')
  const next = page.locator('[data-interaction="discover.person.next"]')
  const scroll = page.locator('[data-interaction="discover.person.next.pull"]')
  const snapshot = () => page.evaluate(key => localStorage.getItem(key), STATE_KEY)
  const first = await name.innerText()
  const before = await snapshot()
  async function next_by_button(previous) {
    await next.click()
    await page.waitForFunction(old => {
      const label = document.querySelector('.person-card .name')?.textContent
      return label && label !== old
    }, previous)
    return name.innerText()
  }
  const second = await next_by_button(first)
  const third = await next_by_button(second)
  await page.reload()
  assert.equal(await name.innerText(), first)

  const touch = await page.context().newCDPSession(page)
  async function drag(offsets, finish = 'touchEnd') {
    const box = await scroll.boundingBox()
    const point = { x: Math.round(box.x + 40), y: Math.round(box.y + 90), id: 1 }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
    for (const [dx, dy] of offsets) {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...point, x: point.x + dx, y: point.y + dy }] })
    }
    await touch.send('Input.dispatchTouchEvent', { type: finish, touchPoints: [] })
    await page.waitForFunction(() => document.querySelector('.uni-scroll-view-refresher')?.getBoundingClientRect().height === 0)
  }
  const scroller = scroll.locator('.uni-scroll-view-scrollbar-hidden').first()
  const full_pull = [[0, 20], [0, 75], [0, 140]]
  await scroller.evaluate(el => { el.scrollTop = el.scrollHeight })
  assert.ok(await scroller.evaluate(el => el.scrollTop > 50))
  await drag([[0, 20], [0, 45]])
  assert.equal(await name.innerText(), first)
  await scroller.evaluate(el => { el.scrollTop = 0 })
  await drag([[25, 1], [100, 30], [190, 95]])
  await drag([[0, 20], [0, 40]])
  await drag(full_pull, 'touchCancel')
  assert.equal(await name.innerText(), first)
  await drag(full_pull)
  await name.filter({ hasText: second }).waitFor()
  await drag(full_pull)
  await name.filter({ hasText: third }).waitFor()
  assert.equal(await name.innerText(), third)
  assert.equal(await snapshot(), before)
  console.log('PASS Find advances in Meet Next order on successive pulls and ignores short or cancelled pulls.')
} finally {
  await browser.close()
}
