// Browser + both repositories + disposable PostgreSQL. External services are substituted.
import { chromium } from 'playwright'
import { fresh, sql, api, publish, sale, act, key } from './fixtures.mjs'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'
const files = fileURLToPath(new URL('../../../', import.meta.url))
const ads = process.env.TF_ADS_REPO
const root = 'https://novaprimegt-coder.github.io/TaskFlow_Sistem/'
const media = join(process.env.TF_TEST_MEDIA, 'taskflow-ad-vertical.png')
const uid = 'alumno0'
const browser = await chromium.launch({ headless: true, executablePath:process.env.CHROMIUM_PATH || undefined, args: ['--autoplay-policy=no-user-gesture-required'] })
try {
  await fresh()
  const item = await publish({})
  const destination = root + '#oferta=' + item.id + '.1.curso'
  const campaign = {
    campaign_id: 'gt_promo',
    country: 'GT',
    age_min: 18,
    age_max: 65,
    owner_uid: 'ads',
    placement: 'entry',
    creative_ids: ['creative'],
    is_eligible: true,
    billing_state: 'promotional',
    budget_type: 'daily',
    budget_cents: 10000,
    frequency_cap: 3,
  }
  const src = 'https://media.example.test/promo.png'
  const enc = (v) =>
    Array.isArray(v)
      ? { arrayValue: { values: v.map(enc) } }
      : typeof v === 'object'
        ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([n, x]) => [n, enc(x)])) } }
        : typeof v === 'number'
          ? { integerValue: String(v) }
          : { stringValue: v }
  const pub = {
    name: 'adsPublicCampaigns/gt_promo',
    fields: enc({
      campaignId: 'gt_promo',
      status: 'active',
      approvalStatus: 'approved',
      objective: 'sales',
      country: 'GT',
      placement: 'entry',
      ads: [{ id: 'creative', placement: 'entry', src, type: 'image', width: 1080, height: 1920, destination }],
    }).mapValue.fields,
  }
  const context = {
    URL,
    Response,
    Request,
    Headers,
    AbortController,
    TextEncoder,
    TextDecoder,
    Date,
    Intl,
    setTimeout,
    clearTimeout,
    crypto,
    console,
    createRemoteJWKSet: () => ({}),
    jwtVerify: async () => ({ payload: { sub: uid } }),
    Deno: { env: { get: () => '' }, serve() {} },
    fetch: async () => Response.json(pub),
  }
  runInNewContext(
    readFileSync(join(ads, 'services/delivery/supabase-edge/index.ts'), 'utf8').replace(/^import.*$/gm, '') +
      '\nthis.today=today;this.select=choose; this.confirm=confirmDelivery;',
    context,
  )
  const issued = new Map(),
    events = []
  await sql`insert into tf_gt.promotion_grants values(${item.id},'ads')`
  await sql`insert into public.taskflow_ads_delivery_campaigns values('gt_promo','ads',true)`
  const db = {
    from(name) {
      const filters = {}
      const result = () => {
        if (name.endsWith('user_profiles'))
          return { declared_age: 29, profiling_consent: true, age_declared_at: new Date().toISOString() }
        if (name.endsWith('audience_optins')) return { area_consent: true, residence_country: 'GT' }
        if (name.endsWith('delivery_campaigns')) return [campaign]
        if (name.endsWith('creative_codes')) return { ad_code: '123456' }
        if (name.endsWith('delivery_selections'))
          return filters.selection_token ? issued.get(filters.selection_token) : []
        return []
      }
      return {
        select() {
          return this
        },
        eq(k, v) {
          filters[k] = v
          return this
        },
        order() {
          return this
        },
        or() {
          return this
        },
        in() {
          return this
        },
        not() {
          return this
        },
        gte() {
          return this
        },
        limit() {
          return this
        },
        maybeSingle: async () => ({ data: result() }),
        then(resolve) {
          resolve({ data: result() })
        },
      }
    },
    async rpc(name, p) {
      if (name === 'tf_gt_target') {
        const [row] =
          await sql`select public.tf_gt_target(${p.actor},${p.owner_id},${p.item_id},${p.edition},${p.category},${p.selection || null},${p.ad_id || null},${p.piece || null}) ok`
        return { data: row.ok }
      }
      if (name === 'taskflow_ads_register_international_selection') {
        const token = key()
        issued.set(token, {
          selection_token: token,
          campaign_id: p.p_campaign_id,
          creative_id: p.p_creative_id,
          slot: p.p_slot,
          day: context.today(),
          session_hash: p.p_hash,
          placement: p.p_placement,
          selected_at: Date.now(),
        })
        await sql`insert into public.taskflow_ads_delivery_selections values(${token},'gt_promo','creative',null)`
        return { data: token }
      }
      if (name === 'taskflow_ads_confirm_creative_selection') {
        const r = issued.get(p.p_token)
        if (p.p_event === 'impression') {
          assert.ok(Date.now() - r.selected_at >= 1000)
          r.impression_at = Date.now()
        } else {
          await sql`update public.taskflow_ads_delivery_selections set click_at=now() where selection_token=${p.p_token}`
        }
        events.push(p.p_event)
        return { data: 'recorded' }
      }
      return { data: [] }
    },
  }
  let failure
  for (const owned of [false, true]) {
    if (owned) await sale(uid, item)
    events.length = 0
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      serviceWorkers: 'block',
      permissions: ['geolocation'],
      geolocation: { latitude: 15, longitude: -91 },
    })
    const fixture = () => {
      window.__tfV108WebAuth = true
      window.TaskFlowFirebase = {
        getUser: () => ({ uid: 'alumno0' }),
        initialize: async () => true,
        getIdToken: async () => 'test',
        onAuthStateChanged: () => {},
        getCurrentUser: () => null,
      }
      localStorage.setItem('taskflow_policy_acceptance', '2026-12-08.v213')
      localStorage.setItem('taskflow_permissions_intro_v53', 'done')
      localStorage.setItem('taskflow_location_decision_v52', 'device-timezone')
    }
    await page.addInitScript(fixture)
    page.on('pageerror', (e) => {
      failure = e
    })
    await page.route('**/*', async (route) => {
      const req = route.request(),
        url = req.url(),
        u = new URL(url),
        path = u.pathname
      const send = (json) => route.fulfill({ headers: { 'Access-Control-Allow-Origin': '*' }, json })
      try {
        if (url.startsWith(root)) {
          const name = decodeURIComponent(path.replace('/TaskFlow_Sistem/', '')) || 'index.html'
          if (
            [
              'taskflow-firebase-v108.js',
              'taskflow-firestore-sync-v110.js',
              'taskflow-registered-sync-v1.js',
            ].includes(name)
          )
            return route.fulfill({ contentType: 'text/javascript', body: '' })
          if (!name.includes('..') && existsSync(files + name)) return route.fulfill({ path: files + name })
        }
        if (url === src)
          return route.fulfill({
            path: media,
            headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'image/png' },
          })
        if (path.endsWith('/taskflow-communities')) {
          const { action, input } = req.postDataJSON()
          return send(await api(uid, action, input))
        }
        if (u.hostname === 'firestore.googleapis.com' && path.endsWith('adsPublicCampaigns'))
          return send({ documents: [pub] })
        if (path.endsWith('/profile/get')) return send({ age: 29 })
        if (path.endsWith('/taskflow-noads/status')) return send({ active: false })
        if (path.endsWith('/taskflow-noads/config')) return send({ enabled: false })
        if (path.endsWith('/choose/v161') || path.endsWith('/confirm')) {
          const r = new Request(url, {
            method: 'POST',
            headers: { Authorization: 'Bearer test' },
            body: req.postData(),
          })
          return send(await (path.endsWith('/confirm') ? context.confirm : context.select)(r, db))
        }
        if (/\/sync\/owned|\/geo\/withdraw|\/api\/analytics/.test(path)) return send({ ok: true })
        return route.abort()
      } catch (e) {
        failure = e
        console.error('Route', path, e.message)
        return route.abort()
      }
    })
    await page.goto(root, { waitUntil: 'commit' })
    const entry = page.locator('#tfEntryAdV56.open')
    await entry.getByText('Publicidad · ADS 123456').waitFor({ timeout: 17000 })
    await page.waitForTimeout(1800)
    await entry.getByText('Ver contenido patrocinado').click({ timeout: 3500 })
    await entry.locator('button').first().click({ timeout: 16000 })
    await page
      .locator('tf-community-view')
      .getByText(owned ? 'Día 1 de 7' : 'Detalle del curso', { exact: true })
      .waitFor({ timeout: 6000 })
    assert.equal(page.context().pages().length, 1)
    assert.deepEqual(events, ['impression', 'click'])
    assert.equal((await act(uid, 'purchases')).length, owned ? 1 : 0)
    assert.ifError(failure)
    console.log(
      'PASS A01 · selección GT, anuncio de inicio, impresión, clic y ' +
        (owned ? 'práctica vigente' : 'ficha antes de comprar'),
    )
    await page.close()
  }
} finally {
  await browser.close()
  await sql.end()
}
