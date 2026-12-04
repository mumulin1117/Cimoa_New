import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { create_scenario } from '../src/stores/scenarios.js'
import { APP_CONSENT_REVISION } from '../src/utils/appConsent.js'

const { chromium } = createRequire(import.meta.url)(process.env.CIMOA_BROWSER_MODULE || '/Users/linqian/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const root = path.resolve('dist/build/h5'), origin = 'http://127.0.0.1:47913'
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' }
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  for (const locale of ['en-US', 'fr-FR']) {
    const context = await browser.newContext({ viewport: { width: 393, height: 852 }, locale, isMobile: true, hasTouch: true })
    try {
      const page = await context.newPage(), errors = []
      page.setDefaultTimeout(8000)
      page.on('pageerror', error => errors.push(error.message))
      await page.route(`${origin}/**`, async route => {
        const url = new URL(route.request().url())
        const file = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
        if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' })
        await route.fulfill({ contentType: mime[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) })
      })
      const now = Date.parse('2026-12-01T12:00:00+08:00')
      const account = create_scenario('event_joined', now)
      account.users[0].onboarding_status = 'complete'
      account.app_consent = { revision: APP_CONSENT_REVISION, accepted_at: now }
      account.settings[0].auto_match_guide = { revision: 1, outcome: 'completed', completed_at: now }
      account.settings[0].discover_guide = { revision: 1, outcome: 'completed', completed_at: now }
      await page.clock.setFixedTime(new Date(now))
      await page.addInitScript(data => {
        if (!localStorage.getItem('cimoa_app_state_v2')) localStorage.setItem('cimoa_app_state_v2', JSON.stringify({ type: 'object', data }))
      }, account)
      await page.goto(origin + '/#/pages/home/index')
      const fontSize = node => getComputedStyle(node).fontSize
      const homeTitle = await page.locator('.home-title').evaluate(fontSize)
      const homeSubtitle = await page.locator('.home-subtitle').evaluate(fontSize)
      await page.locator('.tab[aria-label="Discover"], .tab[aria-label="Découvrir"]').last().click()
      const textStyle = node => {
        const style = getComputedStyle(node)
        return { color: style.color, fontSize: style.fontSize }
      }
      const nextStyle = await page.locator('[data-interaction="discover.person.next"] uni-text').evaluate(textStyle)
      await page.locator('[aria-label="Events"], [aria-label="Événements"]').last().click()
      await page.locator('.events-chip').first().waitFor()
      await page.waitForFunction(value => document.documentElement.lang === value, locale)
      assert.equal(await page.locator('.events-title').evaluate(fontSize), homeTitle)
      assert.equal(await page.locator('.events-subtitle').evaluate(fontSize), homeSubtitle)
      const label = locale === 'fr-FR' ? 'Voir les détails ->' : 'View Detail ->'
      for (const [id, joined] of [['event_picnic', true], ['event_mic', false]]) {
        const card = page.locator(`.event-card[data-event-id="${id}"]`)
        await card.waitFor()
        const link = card.locator('.event-detail-link')
        assert.equal(await link.innerText(), label)
        assert.deepEqual(await link.evaluate(textStyle), nextStyle)
        assert.equal(await card.locator('[data-interaction="events.manageAttendance.click.1"]').count(), 0)
        await link.click()
        await page.waitForURL(url => url.hash === '#/pages/events/detail?event_id=' + id)
        const detail = page.locator('.event-detail-page:visible')
        await detail.locator('.event-detail-info').waitFor()
        assert.equal(await detail.locator('.voice-card, [data-interaction="event.introductions.join"]').count(), 0)
        assert.doesNotMatch(await detail.innerText(), /Who's going|Qui participe/i)
        await detail.locator('.event-detail-participants-link').waitFor()
        await detail.locator('.event-detail-schedule').first().waitFor()
        const action = joined ? 'evDetail.openGroup.click.1' : 'evDetail.askJoin.click.1'
        await detail.locator(`[data-interaction="${action}"]`).waitFor()
        await detail.locator('[data-interaction="evDetail.goBack.click.1"]').click()
        await page.waitForURL(url => url.hash === '#/pages/events/index')
      }
      for (const width of [320, 375, 393, 440]) {
        await page.setViewportSize({ width, height: 852 })
        await page.waitForFunction(width => Math.abs(parseFloat(getComputedStyle(document.documentElement).fontSize) - width * 32 / 750) < 0.1, width)
        const metrics = await page.locator('.events-tabs').evaluate(node => {
          const labels = [...node.querySelectorAll('.events-chip-label')].map(label => {
            const range = document.createRange()
            range.selectNodeContents(label)
            return { text: label.textContent, lines: [...range.getClientRects()].map(rect => rect.top), fits: label.scrollWidth <= label.parentElement.clientWidth, nowrap: getComputedStyle(label).whiteSpace }
          })
          const chips = [...node.querySelectorAll('.events-chip')]
          const heights = chips.map(chip => chip.getBoundingClientRect().height)
          return { labels, heights, viewport: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth, singleRow: new Set(chips.map(chip => chip.getBoundingClientRect().top)).size === 1 }
        })
        assert.equal(metrics.labels.length, 3)
        assert.ok(metrics.singleRow && !metrics.overflow, JSON.stringify(metrics))
        for (const height of metrics.heights) assert.ok(Math.abs(height - 87.237 * metrics.viewport / 750) < 1, JSON.stringify(metrics))
        for (const label of metrics.labels) assert.ok(new Set(label.lines).size === 1 && label.fits && label.nowrap === 'nowrap', JSON.stringify(label))
        const last = page.locator('.events-chip').last()
        await last.scrollIntoViewIfNeeded()
        await last.click()
        await page.waitForFunction(() => document.querySelector('.events-chip:last-child').getAttribute('aria-pressed') === 'true')
        console.log(`PASS ${locale} ${width}: single-line labels, no page overflow, final category reachable`)
      }
      assert.deepEqual(errors, [])
    } finally { await context.close() }
  }
} finally { await browser.close() }
