import { fresh, sql, key, draft, api, act, auth, publish, sale, order, proof, transfer } from './fixtures.mjs'
import { createGateway } from '../gateway.mjs'
import { playPurchase, cardEvent } from '../channels.mjs'
import { hash } from '../common.mjs'
import { randomBytes } from 'node:crypto'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'

const storage = await mkdtemp(join(tmpdir(), 'gt-test-'))
const secret = randomBytes(32).toString('hex')
const media = randomBytes(150)
let otp
const srv = createGateway({
  secret,
  storage,
  assetKey: randomBytes(32),
  send: async (to, data, code) => {
    otp = code
  },
  scan: async (data) => assert.deepEqual(data, media),
})
srv.listen(0, '127.0.0.1')
await once(srv, 'listening')
const request = (path, v, token = secret) =>
  fetch('http://127.0.0.1:' + srv.address().port + '/' + path, {
    method: 'POST',
    body: JSON.stringify(v),
    headers: { Authorization: 'Bearer ' + token },
  })
const op = (a, p) => act('operador', a, p)
try {
  const challenge = { id: key(), subject: 'factor@example.invalid', details: { op: 'payout', amount: 60000 } }
  assert.equal((await request('factor/send', challenge, 'bad')).status, 403)
  assert.equal((await request('factor/send', challenge)).status, 200)
  const verify = async (code) => (await (await request('factor/verify', { ...challenge, code })).json()).verified
  assert.equal(await verify('bad'), false)
  assert.equal(await verify(otp), true)
  assert.equal(await verify(otp), false)
  const file = { key: key(), file: media.toString('base64'), mime: 'image/jpeg' }
  assert.equal(
    (await request('assets/scan', { ...file, file: Buffer.from('blocked').toString('base64') })).status,
    403,
  )
  assert.equal((await request('assets/scan', file)).status, 200)
  assert.notDeepEqual(await readFile(join(storage, file.key)), media)
  assert.deepEqual(Buffer.from(await (await request('assets/read', { key: file.key })).arrayBuffer()), media)
  console.log('PASS factor de un uso y archivo cifrado · entrega y análisis simulados')
  await fresh()
  await sql`insert into tf_gt.account_roles values('pilot','personal')`
  assert.equal((await act('pilot', 'home')).enabled, false)
  const stamp = new Date(Date.now() - 10000)
  const sync = async (country, when) =>
    (await sql`select tf_gt.attest('pilot','Piloto','GT',${country},'direct','proof_test',${when}) ok`)[0].ok
  assert.equal(await sync('GT', stamp), true)
  assert.equal((await act('pilot', 'home')).enabled, true)
  assert.equal(await sync('MX', new Date(stamp.getTime() + 5000)), true)
  assert.equal(await sync('GT', stamp), false)
  assert.equal((await act('pilot', 'home')).enabled, false)
  await assert.rejects(act('pilot', 'attest', { country: 'GT' }))
  await sql`insert into tf_gt.verification(uid,sealed,last4,expires) values('pilot','synthetic','0000',now()-interval '5 seconds')`
  assert.equal(Number((await sql`select tf_gt.purge_expired() n`)[0].n), 1)
  assert.equal((await sql`select sealed from tf_gt.verification where uid='pilot'`)[0].sealed, null)
  console.log('PASS alta privada, bloqueo de evidencia antigua y purga de datos vencidos')
  const product = draft({ mode: 'month', days: 30 })
  await sql`update tf_gt.people set premium_source=null where uid='aula'`
  assert.equal((await act('aula', 'creator')).verified, true)
  assert.equal((await act('aula', 'creator')).premium, false)
  const v = await act('aula', 'publish', product)
  const ticket = await sale('otro', v)
  const r = await act('otro', 'receipt', ticket)
  const updated = await act('aula', 'publish', { ...product, version: 1, data: { ...product.data, price: 2500 } })
  assert.equal((await act('otro', 'receipt', ticket)).price, 10000)
  assert.equal((await act('otro', 'lesson', v)).data.price, 10000)
  const renewal = await act('otro', 'order', { ...updated, price: 2500, terms: r.receipt.terms, renew: true })
  await op('confirm', proof(renewal.id, 2500))
  const r2 = await act('otro', 'receipt', renewal)
  assert.equal(r2.ends - r.ends, 30 * 86400000)
  await act('otro', 'cancel', renewal)
  assert.ok((await act('otro', 'receipt', renewal)).active)
  await op('hold', ticket)
  assert.equal((await act('aula', 'wallet')).sums.dispute, 10000)
  await op('resolve', ticket)
  assert.equal((await act('aula', 'wallet')).sums.dispute, 0)
  const date = (await sql`select (now() at time zone 'America/Guatemala')::date::text d`)[0].d
  const settlement = await op('reconcile', { day: date, gross: 12500, refunds: 0, paid: 0, fees: 120 })
  assert.equal(+settlement.split, 12500)
  assert.equal((await op('operations')).differences.length, 0)
  await op('reconcile', { day: date, gross: 12499, refunds: 0, paid: 0, cause: 'Ficticio', next: 'Cotejar' })
  assert.equal((await op('operations')).differences.length, 1)
  console.log('PASS precio histórico, renovación, cancelación, disputa y conciliación diaria')
  await act('otro', 'bookmark', { id: v.id, name: 'Favoritas' })
  await act('otro', 'bookmark', { id: v.id, name: 'Lecturas' })
  assert.equal((await act('otro', 'saves')).length, 2)
  await act('otro', 'bookmark', { id: v.id, name: 'Favoritas', remove: true })
  assert.equal((await act('otro', 'saves')).length, 1)
  const privateRoom = await publish({ title: 'Aula de pruebas', kind: 'grupo', private: true, price: 0 })
  await act('mod', 'join', privateRoom)
  await act('aula', 'role', { ...privateRoom, target: 'mod', role: 'approved' })
  await act('mod', 'join', privateRoom)
  await act('aula', 'settings', { ...privateRoom, locked: true, rules: 'Solo avisos' })
  await assert.rejects(act('mod', 'send', { ...privateRoom, body: 'hola' }))
  await act('aula', 'settings', { ...privateRoom, locked: false, rules: 'Conversación' })
  const m = await act('mod', 'send', { ...privateRoom, body: 'hola' })
  await act('aula', 'hide', { ...privateRoom, message: m.id, reason: 'Prueba' })
  assert.equal((await act('mod', 'chat', privateRoom)).length, 0)
  await act('mod', 'leave', privateRoom)
  await assert.rejects(act('mod', 'chat', privateRoom))
  await act('mod', 'rejoin', privateRoom)
  const linked = await publish({ kind: 'rutina', price: 0 })
  const pub = await publish({ kind: 'grupo', price: 0, title: 'Grupo abierto', items: [linked.id] })
  const contest = await act('aula', 'event', {
    ...pub,
    kind: 'challenge',
    routine: linked.id,
    title: 'Reto de lectura',
    start: '2020-01-01',
    end: '2080-01-01',
    goal: 2,
    promote: true,
  })
  await sql`insert into tf_gt.promotion_grants values(${pub.id},'ads')`
  assert.ok((await act('ads', 'promotions')).find((d) => d.id === contest.id && d.kind === 'reto'))
  assert.equal((await act('ads', 'checkTarget', { id: contest.id, kind: 'reto', version: 1 })).resolved, pub.id)
  await assert.rejects(act('normal', 'checkTarget', { id: contest.id, kind: 'reto', version: 1 }))
  const kit = await publish({ kind: 'colección', items: [pub.id] })
  await sale('alumno1', kit)
  assert.ok((await act('alumno1', 'lesson', linked)).data)
  await assert.rejects(publish({ kind: 'colección', items: [pub.id, linked.id] }))
  console.log('PASS reto patrocinado, permisos y paquete con grupo y rutina anidados')
  await act('aula', 'withdrawOffer', kit)
  assert.equal((await act('alumno1', 'detail', kit)).owned, true)
  await assert.rejects(act('otro', 'detail', kit))
  await sql`update tf_gt.policy set communities=false,sales=false,withdrawals=false,promotions=false`
  await assert.rejects(order('alumno1', updated))
  await assert.rejects(act('otro', 'catalog'))
  assert.equal((await act('otro', 'lesson', v)).data.price, 2500)
  assert.equal((await act('otro', 'receipt', ticket)).price, 10000)
  console.log('PASS controles apagados, marcadores, solicitud, moderación y acceso vigente')
  const uid = 'test',
    orderId = key()
  const data = {
    packageName: 'example.test',
    sku: 'curso',
    account: await hash(uid),
    order: orderId,
    state: 'PENDING',
    currency: 'GTQ',
    amount: 10000,
    quantity: 1,
  }
  let confirmations = 0,
    ack = 0
  const call = () =>
    playPurchase({
      uid,
      token: 'synthetic',
      order: { channel: 'play', buyer: uid, id: orderId, price: 10000 },
      play: {
        packageName: 'example.test',
        sku: 'curso',
        lookup: async () => data,
        acknowledge: async () => ack++,
      },
      confirm: async () => {
        confirmations++
        return {}
      },
    })
  assert.ok((await call()).pending)
  data.state = 'PURCHASED'
  data.currency = 'USD'
  await assert.rejects(call())
  assert.equal(confirmations, 0)
  data.currency = 'GTQ'
  await call()
  assert.equal(ack, 1)
  await assert.rejects(
    cardEvent(
      'bad',
      {},
      {
        verify() {
          throw Error('inválida')
        },
      },
      () => {},
      () => {},
      () => confirmations++,
    ),
  )
  assert.equal(confirmations, 1)
  console.log('PASS contratos aislados de pago · sin SDK, firma ni proveedor real')
  await fresh()
  await sql`insert into tf_gt.account_roles values('pilot','personal')`
  const high = await publish({ price: 100000 })
  const cash = await sale('otro', high, 100000)
  const bank = (await act('aula', 'wallet')).bank.id
  const payout = await act('aula', 'payout', await auth('aula', 'payout', { amount: 60000, bank }))
  await op('refund', { id: cash.id, amount: 100000, reason: 'Prueba', external: key() })
  const [held] = await sql`select * from tf_gt.payouts where id=${payout.id}`
  assert.equal(held.state, 'held')
  await transfer('operador', held, 'rejected', { reason: 'Reembolso confirmado' })
  const w = await act('aula', 'wallet')
  assert.equal(w.sums.available, 0)
  assert.equal(w.sums.reserved, 0)
  assert.equal(w.sums.recovery, 0)
  console.log('PASS devolución durante reserva sin duplicar disponible')
} finally {
  srv.close()
  await sql.end()
  await rm(storage, { recursive: true, force: true })
}
