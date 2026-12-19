// Prueba local de la entrada real, incluidas las dos reconstrucciones de la página.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const files = fileURLToPath(new URL('../../../', import.meta.url))
const root = 'https://novaprimegt-coder.github.io/TaskFlow_Sistem/'
const browser = await chromium.launch({ headless: true })
try {
  for (const firstVisit of [true, false]) {
    const page = await browser.newPage({
      viewport: { width: firstVisit ? 360 : 390, height: 844 },
      hasTouch: true, isMobile: true, serviceWorkers: 'block',
      permissions: ['geolocation'], geolocation: { latitude: 15, longitude: -91 },
    })
    page.setDefaultTimeout(16000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.addInitScript(first => {
      if (!first) localStorage.setItem('taskflow_policy_acceptance', '2026-12-08.v213')
      localStorage.setItem('taskflow_permissions_intro_v53', 'done')
      localStorage.setItem('taskflow_location_decision_v52', 'device-timezone')
      window.__tfV108WebAuth = true
      window.TaskFlowFirebase = { getUser: () => null, initialize: async () => true, getIdToken: async () => null }
      if (first) {
        const context = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function(type, ...args) {
          return type === 'webgl2' ? null : context.call(this, type, ...args)
        }
      }
    }, firstVisit)
    await page.route('**/*', async route => {
      const url = new URL(route.request().url())
      const path = url.pathname
      if (url.href.startsWith(root)) {
        const name = decodeURIComponent(path.slice(new URL(root).pathname.length)) || 'index.html'
        if (['taskflow-firebase-v108.js', 'taskflow-firestore-sync-v110.js', 'taskflow-registered-sync-v1.js'].includes(name))
          return route.fulfill({ contentType: 'text/javascript', body: '' })
        if (name === 't57/runtime-24.txt') await new Promise(resolve => setTimeout(resolve, 1250))
        if (name === 'taskflow-loader-v102.html') await new Promise(resolve => setTimeout(resolve, 3200))
        if (!name.includes('..') && existsSync(files + name)) return route.fulfill({ path: files + name })
      }
      const send = json => route.fulfill({ headers: { 'Access-Control-Allow-Origin': '*' }, json })
      if (path.endsWith('adsPublicCampaigns')) return send({ documents: [] })
      if (path.endsWith('taskflow-noads/status')) return send({ active: false })
      if (path.endsWith('taskflow-noads/config')) return send({ enabled: false })
      if (path.endsWith('profile/get')) return send({ age: 29 })
      return route.abort()
    })
    await page.goto(root, { waitUntil: 'commit' })
    if (firstVisit) await page.getByRole('button', { name: 'Aceptar y continuar' }).tap()
    await page.waitForSelector('#tfLiveSplash[data-phase="loading"]')
    await page.evaluate(async () => {
      const image = document.querySelector('.tfSplashImage')
      await image.decode()
      const meter = document.getElementById('tfSplashMeter')
      const rect = meter.getBoundingClientRect()
      const log = window.bootChecks = { started: performance.now(), frames: 0, errors: [], percent: -1 }
      const tick = () => {
        if (!document.getElementById('tfEntryProgress')) {
          log.end = performance.now()
          return
        }
        log.frames++
        const percent = Number(meter.getAttribute('aria-valuenow'))
        const r = meter.getBoundingClientRect()
        const top = document.elementFromPoint(150, 305)
        const handoff = percent === 100 && top?.closest('#tfEntryAdV56.open')
        if (document.querySelectorAll('#tfSplashMeter').length !== 1 || !image.isConnected ||
            !meter.isConnected || !image.naturalWidth || getComputedStyle(image).opacity !== '1' ||
            (!top?.closest('#tfLiveSplash') && !handoff) ||
            Math.abs(rect.y - r.y) > 1 || Math.abs(rect.width - r.width) > 1 ||
            percent < log.percent || scrollY !== 0)
          log.errors.push({ percent, last: log.percent, y: r.y, width: r.width, top: top?.outerHTML.slice(0, 150), scrollY })
        log.percent = percent
        requestAnimationFrame(tick)
      }
      tick()
    })
    for (const phase of ['#tfBoot', '#boot', '.wrap']) {
      await page.waitForSelector(phase, { state: 'attached' })
      const y = phase === '#boot' ? 42 : 350
      await page.touchscreen.tap(140, y)
      const wave = page.locator('.tfSplashWave').last()
      await wave.waitFor({ timeout: 650 })
      assert.equal(await wave.evaluate(el => getComputedStyle(el).animationName), 'tfSplashTouchWave')
      assert.equal(await wave.evaluate(el => Math.round(parseFloat(el.style.top))), y)
    }
    await page.waitForFunction(() => window.bootChecks?.percent >= 84)
    await page.touchscreen.tap(221, 540)
    await page.locator('.tfSplashWave').last().waitFor({ timeout: 650 })
    await page.waitForFunction(() => !!window.bootChecks?.end)
    const result = await page.evaluate(() => window.bootChecks)
    assert.deepEqual(result.errors.slice(0, 3), [])
    assert.equal(result.percent, 100)
    assert.ok(result.frames > 20)
    assert.ok(result.end - result.started >= 9000 && result.end - result.started < 11400)
    assert.equal(await page.locator('#tfEntryAdV56.open .tf158-promo').count(), 1)
    assert.equal(await page.locator('#tfLiveSplash, .tfSplashWave, #tfEntryCover').count(), 0)
    assert.deepEqual(errors, [])
    console.log('PASS', firstVisit ? 'primer acceso sin WebGL' : 'acceso habitual', result.frames, 'fotogramas', Math.round(result.end - result.started), 'ms')
    await page.close()
  }
} finally {
  await browser.close()
}
