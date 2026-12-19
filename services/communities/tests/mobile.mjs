import { chromium } from 'playwright'
import { fresh, sql, act, api, publish, sale, confirm, transfer, key } from './fixtures.mjs'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const files = fileURLToPath(new URL('../../../', import.meta.url))
const shots = process.env.TF_EVIDENCE || '/tmp/tf-gt-shots'
mkdirSync(shots, { recursive: true })
const root = 'https://novaprimegt-coder.github.io/TaskFlow_Sistem/'
const browser = await chromium.launch({ headless: true, executablePath:process.env.CHROMIUM_PATH || undefined })
let p
try {
  await fresh()
  const v = await publish({})
  for (let i = 1; i <= 8; i++) await sale('alumno' + i, v)
  let actor = 'alumno0',
    offline = false
  const errors = []
  const load = async () => {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      serviceWorkers: 'block',
      permissions: ['geolocation'],
      geolocation: { latitude: 15, longitude: -91 },
    })
    p.setDefaultTimeout(6000)
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log('page error', e.message)
    })
    await p.addInitScript((uid) => {
      window.testUid = uid
      window.__tfV108WebAuth = true
      window.TaskFlowFirebase = {
        getUser: () => ({ uid: window.testUid }),
        initialize: async () => true,
        getIdToken: async () => window.testUid,
        onAuthStateChanged: () => {},
        getCurrentUser: () => null,
      }
      localStorage.setItem('taskflow_policy_acceptance', '2026-12-08.v213')
      localStorage.setItem('taskflow_permissions_intro_v53', 'done')
      localStorage.setItem('taskflow_location_decision_v52', 'device-timezone')
    }, actor)
    await p.route('**/*', async (route) => {
      const req = route.request(),
        url = req.url(),
        u = new URL(url),
        path = u.pathname
      const send = (json, status = 200) =>
        route.fulfill({ status, headers: { 'Access-Control-Allow-Origin': '*' }, json })
      if (path.endsWith('/taskflow-communities')) {
        if (offline) return route.abort()
        const { action, input } = req.postDataJSON()
        try {
          return await send(await api(req.headers().authorization.slice(7), action, input))
        } catch (e) {
          console.log('api', action, e.message)
          return send({ error: e.message }, e.status || 500)
        }
      }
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
      if (u.hostname === 'firestore.googleapis.com' && path.endsWith('adsPublicCampaigns'))
        return send({ documents: [] })
      if (path.endsWith('/profile/get')) return send({ age: 29 })
      if (path.endsWith('/taskflow-noads/status')) return send({ active: true, paidUntil: Date.now() + 9000000 })
      if (path.endsWith('/taskflow-noads/config')) return send({ enabled: false })
      if (/\/sync\/owned|\/geo\/withdraw|\/api\/analytics/.test(path)) return send({ ok: true })
      return route.abort()
    })
    await p.goto(root, { waitUntil: 'commit' })
    await p.waitForSelector('.wrap', { timeout: 20000 })
    await p.waitForSelector('#tfGtHome', { timeout: 8000 })
    await p.waitForTimeout(675)
    return p
  }
  p = await load()
  const click = async (name) =>
    ((await p.locator('tf-community-view dialog[open]').count()) ? p.locator('tf-community-view') : p)
      .getByRole('button', { name, exact: typeof name === 'string' })
      .first()
      .click()
  const wait = async (text) => p.locator('tf-community-view').getByText(text, { exact: true }).first().waitFor()
  const shot = async (n) => {
    await p.waitForTimeout(200)
    await p.screenshot({ path: shots + '/' + n + '.png' })
  }
  const switchTo = async (who) => {
    actor = who
    await p.evaluate((w) => {
      window.testUid = w
      document.dispatchEvent(new Event('taskflow:firebase-auth-changed'))
    }, who)
    await p.waitForSelector('#tfGtHome')
  }
  const token = key()
  await sql`insert into public.taskflow_ads_delivery_campaigns values('promo','aula',true)`
  await sql`insert into public.taskflow_ads_delivery_selections values(${token},'promo','entry',now())`
  assert.equal(
    (await sql`select public.tf_gt_target(${actor},'aula',${v.id},1,'curso',${token},'promo','entry') ok`)[0].ok,
    true,
  )
  const openVerified = () =>
    p.evaluate(({ v, token }) => window.TaskFlowCommunities.openAd({ ...v, kind: 'curso' }, token), { v, token })
  await openVerified()
  await wait('Detalle del curso')
  await click('Cerrar')
  assert.equal((await act(actor, 'purchases')).length, 0)
  const checkFit = async () =>
    assert.ok(await p.locator('tf-community-view dialog').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  const checkNavigation = async () => {
    const large = await p.addStyleTag({ content: 'html{font-size:21px!important}' })
    for (const width of [320, 360, 390, 430, 1024]) {
      await p.setViewportSize({ width, height: 844 })
      await checkFit()
      const broken = await p.locator('tf-community-view .tabs button span').evaluateAll((tabs) =>
        tabs.filter((tab) => tab.offsetHeight > parseFloat(getComputedStyle(tab).lineHeight) + 1)
          .map((tab) => tab.textContent),
      )
      assert.deepEqual(broken, [], 'Pestañas partidas a ' + width + ' px')
    }
    await large.evaluate((el) => el.remove())
    await p.setViewportSize({ width: 390, height: 844 })
  }
  await click('Comunidades')
  await wait('Tu comunidad')
  await shot('00-comunidades')
  await checkNavigation()
  await click('Invitaciones')
  await wait('Sin invitaciones pendientes')
  await click('Explorar')
  await wait('Catálogo')
  assert.equal(await p.locator('tf-community-view #filters').isVisible(), false)
  await click('Filtros')
  const duration = p.locator('tf-community-view [name=duration]')
  await duration.fill('1')
  await wait('Sin coincidencias')
  await duration.fill('')
  const search = p.locator('tf-community-view [name=search]')
  await search.fill('Estudio')
  await Promise.all([
    p.waitForRequest((r) => r.url().endsWith('/taskflow-communities') &&
      r.method() === 'POST' && r.postDataJSON().input?.query === 'Estudio'),
    search.press('Enter'),
  ])
  await p.locator('tf-community-view main:not([aria-busy])').waitFor()
  await search.fill('')
  await click(/Estudio con enfoque/)
  await wait('Detalle del curso')
  await shot('01-ficha')
  for (const width of [320, 360, 390, 430]) {
    await p.setViewportSize({ width, height: 844 })
    await p.addStyleTag({ content: 'html{font-size:21px!important}' })
    await checkFit()
    const tree = await p.locator('tf-community-view dialog').ariaSnapshot()
    assert.match(tree, /button "Comprar por Q100.00"/)
    assert.match(tree, /heading "Detalle del curso"/)
    await p.locator('tf-community-view #back').focus()
    await p.keyboard.press('Tab')
    assert.ok(
      await p.evaluate(() => document.querySelector('tf-community-view').shadowRoot.activeElement?.id === 'close'),
    )
    console.log('PASS U10', width, 'px · texto ampliado, teclado')
  }
  await p.setViewportSize({ width: 390, height: 844 })
  await p.addStyleTag({ content: 'html{font-size:16px!important}' })
  await click(/Comprar por Q/)
  await click('Confirmar y ver cuenta')
  await click('Ya transferí')
  await wait('Por verificar')
  await shot('02-pago-pendiente')
  const [o] = await act(actor, 'purchases')
  await click('Cerrar')
  await confirm(o)
  await act('operador', 'release', { id: o.id })
  await openVerified()
  await wait('Día 1 de 7')
  await click('Cerrar')
  assert.equal((await act(actor, 'purchases')).length, 1)
  assert.equal((await act('aula', 'stats')).rows[0].opens, 1)
  console.log('PASS A01 · clic confirmado abre la ficha y después la práctica sin otra venta')
  await click('Mi cuenta y compras')
  await click('Mis compras')
  await click(/Estudio con enfoque/)
  await wait('Tu rutina está lista')
  await shot('03-compra')
  await click('Empezar día 1')
  await wait('Día 1 de 7')
  await shot('04-dia-1')
  await click('Añadir a Hábitos')
  await wait('Quitar vínculo de Hábitos')
  await click('Completar actividad')
  await wait('1 de 3 actividades')
  offline = true
  await click('Completar actividad')
  await wait('2 de 3 actividades')
  assert.equal((await act(actor, 'home')).routines[0].completed, 1)
  offline = false
  await p.evaluate(() => window.dispatchEvent(new Event('online')))
  await p.waitForTimeout(350)
  assert.equal((await act(actor, 'home')).routines[0].completed, 2)
  console.log('PASS U09 · pendiente recuperado')
  await click('Cerrar')
  await p.locator('#tfGtHome').scrollIntoViewIfNeeded()
  await shot('05-inicio')
  await p.evaluate(() => document.querySelector('#menuItems [data-nav="habitos_global"]').click())
  const linked = p.locator('#tfGtHabits button').first()
  await linked.waitFor()
  assert.equal(await linked.getAttribute('aria-pressed'), 'true')
  await linked.click()
  await p.locator('#tfGtHabits button[aria-pressed="false"]').waitFor()
  assert.equal((await act(actor, 'home')).routines[0].completed, 1)
  await linked.click()
  await p.locator('#tfGtHabits button[aria-pressed="true"]').waitFor()
  await shot('11-habitos')
  await p.keyboard.press('Escape')
  await p.evaluate(() => {
    const el = document.querySelector('#windowContainer.open #windowContent .v27-window-head button')
    if (el) el.click()
  })
  console.log('PASS U06 · Hábitos, deshacer y restaurar actividad')
  await click(/Rutina de hoy/i)
  await wait('2 de 3 actividades')
  await click('Cerrar')
  await click(/Mis rutinas/)
  await click(/Estudio con enfoque/)
  await wait('2 de 3 actividades')
  console.log('PASS U01 U02 U03 U04 · accesos, compra y folio')
  await p.close()
  p = await load()
  await click(/Rutina de hoy/i)
  await wait('2 de 3 actividades')
  await shot('06-avance-recuperado')
  await switchTo('normal')
  assert.equal(await p.locator('tf-community-view dialog[open]').count(), 0)
  assert.equal(await p.locator('#tfGtHome').getByText('Estudio con enfoque').count(), 0)
  console.log('PASS U07 · navegador nuevo y cambio de titular')
  await click('Mi cuenta y compras')
  await click('Panel de creador')
  await click('Crear contenido')
  await p.locator('tf-community-view [name=title]').fill('Curso sin Premium')
  await click('Guardar borrador')
  await wait('Borrador guardado')
  await click('Cerrar')
  await click('Comunidades')
  await click('Crear grupo')
  const privacy = p.getByRole('switch', { name: 'Grupo privado' })
  await privacy.click()
  await wait('Solo por invitación o solicitud aprobada.')
  await privacy.click()
  await wait('Cualquier persona puede unirse.')
  await p.locator('tf-community-view [name=title]').fill('Mi comunidad gratis')
  await click('Crear grupo')
  await wait('Mi comunidad gratis')
  await checkNavigation()
  await click('Añadir evento o reto')
  await wait('Crear actividad')
  await click('Volver')
  await click('Abrir chat')
  await wait('Sin mensajes')
  await click('Hoy')
  await click('Administrar grupo')
  await wait('Miembros')
  console.log('PASS navegación adaptativa, privacidad, filtros, chat y acciones de grupo')
  await click('Cerrar')
  await sql`update tf_gt.people set premium_source=null,premium_until=null where uid='aula'`
  await switchTo('aula')
  await click('Comunidades')
  await click('Explorar')
  await click(/Mi comunidad gratis/)
  await click('Unirme')
  await wait('Mi comunidad gratis')
  await click('Cerrar')
  assert.equal((await act('aula', 'purchases')).length, 0)
  await click('Comunidades')
  await click('Crear grupo')
  await p.locator('tf-community-view [name=title]').fill('Círculo de estudios')
  await click('Crear grupo')
  await wait('Círculo de estudios')
  await click('Cerrar')
  await click('Mi cuenta y compras')
  await click('Panel de creador')
  await wait('Ventas habilitadas')
  await click(/Círculo de estudios/)
  await wait('Revisar grupo gratuito')
  await click('Revisar grupo gratuito')
  await wait('Gratis')
  assert.equal(await p.locator('tf-community-view [name=price]').count(), 0)
  await click('Volver')
  await wait('Revisar grupo gratuito')
  await click('Volver')
  console.log('PASS grupo creado por acceso rápido y reabierto en el editor')
  await click('Crear contenido')
  await p.locator('tf-community-view [name=title]').fill('Lectura de diez minutos')
  await p.locator('tf-community-view [name=result]').fill('Leer todos los días')
  await click('Añadir actividad')
  await p.locator('tf-community-view [name=name0]').fill('Lectura')
  await p.locator('tf-community-view [name=instructions0]').fill('Elige un capítulo para el día de hoy.')
  await click('Continuar al precio')
  await p.locator('tf-community-view [name=mode]').selectOption('once')
  await p.locator('tf-community-view [name=price]').fill('99.99')
  await p.locator('tf-community-view [name=days]').fill('30')
  await wait('Q99.99')
  await shot('12-precio')
  await click('Revisar antes de publicar')
  await click('Publicar')
  await wait('Detalle del curso')
  await click('Cerrar')
  console.log('PASS editor de creador verificado y borrador sin Premium')
  await click('Mi cuenta y compras')
  await click('Mis ganancias')
  await wait('Q900.00')
  await shot('07-ganancias')
  await click('Solicitar retiro')
  await wait('Q300.00')
  await wait('Q420.00')
  await wait('Q180.00')
  await shot('08-revision')
  await click('Verificar y solicitar')
  await p.getByLabel('Código de verificación').fill('627350')
  await click('Confirmar operación')
  await wait('Q300.00')
  const read = async () => (await sql`select * from tf_gt.payouts`)[0]
  for (const state of ['assigned', 'sending', 'paid'])
    await transfer('operador', await read(), state, {
      reference: key(),
      proof: key(),
      date: new Date().toISOString(),
    })
  await click('Actualizar saldo y solicitudes')
  await wait('Reservado')
  await p.waitForTimeout(250)
  await shot('09-retiro-conciliado')
  assert.equal((await act('aula', 'wallet')).sums.paid, 42000)
  console.log('PASS F04 F07 · retiro conciliado')
  await sql`update tf_gt.policy set sales=false,withdrawals=false,receiver=null,terms=null,retention_days=null,support=null,channel=null`
  await sql`update tf_gt.people set mfa_key=null,channel=null where uid='alumno0'`
  await switchTo('alumno0')
  await click('Comunidades')
  await click('Conocer Business')
  await click('Cambiar a Business gratis')
  await wait('Publica contenido gratuito')
  await click('Crear contenido')
  await p.locator('tf-community-view [name=title]').fill('Curso futuro')
  await click('Continuar al precio')
  await p.locator('tf-community-view [name=mode]').selectOption('once')
  await p.locator('tf-community-view [name=price]').fill('120.50')
  await click('Revisar antes de publicar')
  await wait('Borrador guardado. Las ventas de esta modalidad están en pausa.')
  assert.equal(await p.locator('tf-community-view').getByRole('button', { name: 'Publicar', exact: true }).count(), 0)
  await click('Volver al panel')
  await wait('Publica contenido gratuito')
  assert.equal((await act('alumno0','creator')).drafts.find(x => x.data.title === 'Curso futuro').data.price, 12050)
  assert.ok(!(await act('otro','catalog')).some(x => x.title === 'Curso futuro'))
  console.log('PASS curso con precio guardado sin activar ventas ni publicar por error')
  assert.equal(await p.locator('tf-community-view').getByText('Identidad y banco').count(),0)
  await click('Crear contenido')
  await shot('13-formatos')
  assert.equal(await p.locator('tf-community-view .formats input').count(),4)
  await p.locator('tf-community-view .formats label').filter({hasText:'Rutina'}).click()
  await p.locator('tf-community-view [name=title]').fill('Estudio de diez minutos')
  await p.locator('tf-community-view [name=result]').fill('Leer todos los días')
  await click('Añadir actividad')
  await p.locator('tf-community-view [name=name0]').fill('Lectura')
  await p.locator('tf-community-view [name=instructions0]').fill('Elige un capítulo para el día de hoy.')
  await click('Continuar al precio')
  await wait('Revisar antes de publicar')
  assert.equal(await p.locator('tf-community-view [name=price]').count(),0)
  await click('Revisar antes de publicar')
  await click('Publicar')
  await wait('Detalle de la rutina')
  const catalog=await act('otro','catalog')
  assert.equal(catalog.find(row => row.title === 'Estudio de diez minutos')?.price, 0)
  await wait('1 día de práctica')
  console.log('PASS rutina gratuita publicada, precio cero y catálogo de segunda cuenta GT')
  assert.deepEqual(errors, [])
} catch (e) {
  if (p && !p.isClosed()) {
    console.log(
      'state',
      await p.evaluate(() => [
        location.pathname,
        !!window.TaskFlowCommunities,
        document.querySelector('tf-community-view')?.shadowRoot?.querySelector('dialog')?.innerText?.slice(0, 900),
        document.getElementById('tfGtHome')?.getBoundingClientRect(),
      ]),
    )
    await p.screenshot({ path: shots + '/failure.png' })
  }
  throw e
} finally {
  await browser.close()
  await sql.end()
}
