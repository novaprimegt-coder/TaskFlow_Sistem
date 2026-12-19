import assert from 'node:assert/strict'
import { fresh, act, auth, sql, order, key, proof, publish, draft, sale, confirm, transfer } from './fixtures.mjs'
import { split } from '../common.mjs'
const ok = (id) => console.log('PASS', id)
const reject = async (promise) => assert.rejects(promise, (e) => [403, 409, 422, 404].includes(e.status))
const wallet = async (u = 'aula') => act(u, 'wallet')
try {
  await fresh()
  const free = await publish({ price: 0, kind: 'rutina' }, 'normal')
  await act('otro', 'join', free)
  assert.equal((await act('otro', 'home')).routines.length, 1)
  assert.equal((await act('otro', 'purchases')).length, 0)
  const unpaid = draft()
  await act('normal', 'save', unpaid)
  await reject(act('normal', 'publish', unpaid))
  assert.equal((await act('normal', 'creator')).drafts.length, 2)
  await reject(publish({ title: 'TáskFlow   Oficial', kind: 'grupo', price: 0 }, 'normal'))
  await reject(publish({ lessons: [] }))
  await reject(publish({ kind: 'colección', items: [] }))
  const room = await publish(
    { kind: 'grupo', private: true, price: 0, title: 'Club de lectura', items: [free.id] },
    'normal',
  )
  const inv = await act('normal', 'invite', { ...room, handle: 'mod' })
  await reject(act('otro', 'join', { ...room, invite: inv.id }))
  await act('mod', 'join', { ...room, invite: inv.id })
  await act('normal', 'role', { ...room, target: 'mod', role: 'moderator' })
  await act('mod', 'mute', { ...room, muted: true })
  await reject(act('mod', 'operations'))
  await reject(act('mod', 'role', { ...room, target: 'normal', role: 'admin' }))
  const send = { ...room, key: key(), body: 'Hola' }
  assert.deepEqual(await act('normal', 'send', send), await act('normal', 'send', send))
  assert.equal((await act('mod', 'chat', room)).length, 1)
  assert.equal((await act('mod', 'notices')).length, 0)
  await reject(act('otro', 'chat', room))
  const event = await act('normal', 'event', {
    ...room,
    kind: 'challenge',
    title: 'Empieza',
    goal: 3,
    routine: free.id,
    start: '2020-01-01',
    end: '2080-01-01',
  })
  await act('mod', 'participate', { ...room, event: event.id })
  const m = await act('mod', 'lesson', free)
  await act('mod', 'plan', { ...free, cycle: 1, days: [1], time: '14:25', remind: true })
  const progress = {
    ...free,
    key: key(),
    cycle: 1,
    activity: m.data.lessons[0].id,
    done: true,
    linked: true,
    rev: 0,
  }
  await act('mod', 'progress', progress)
  await act('mod', 'progress', progress)
  const hm = await act('mod', 'home')
  assert.equal(hm.habits.length, 1)
  assert.equal(hm.routines[0].completed, 1)
  assert.equal(hm.routines[0].schedule.remind, true)
  assert.equal((await act('mod', 'ranking', { ...room, event: event.id })).length, 0)
  await act('mod', 'participate', { ...room, event: event.id, show: true })
  assert.equal((await act('mod', 'ranking', { ...room, event: event.id }))[0].score, 1)
  await reject(act('mod', 'progress', { ...progress, key: key() }))
  await act('mod', 'progress', { ...progress, done: false, rev: 1, key: key() })
  assert.equal((await act('mod', 'home')).routines[0].completed, 0)
  assert.equal((await act('mod', 'ranking', { ...room, event: event.id })).length, 0)
  ok('U06 U08 · progreso, permisos, privacidad y reintento')
  await assert.rejects(publish({ kind: 'grupo', price: 10000, private: true }), /gratuitas/)
  await assert.rejects(publish({ kind: 'grupo', price: 1 }), /gratuitas/)
  const classroom = await publish({ kind: 'grupo', price: 0, private: true, title: 'Aula privada' })
  await assert.rejects(publish({ kind: 'colección', price: 100, items: [classroom.id] }), /gratuitas/)
  const inv2 = await act('aula', 'invite', classroom)
  assert.ok((await act('otro', 'join', { ...classroom, invite: inv2.id })).ok)
  assert.equal((await act('otro', 'detail', classroom)).days, null)
  await reject(order('normal', classroom))
  const v = await publish({ items: [classroom.id] })
  const first = await order('alumno0', v)
  await act('alumno0', 'sent', first)
  assert.equal((await order('alumno0', v)).id, first.id)
  await reject(act('otro', 'receipt', first))
  await reject(act('alumno0', 'lesson', v))
  await reject(act('alumno0', 'confirm', proof(first.id)))
  const bad = await act('operador', 'confirm', proof(first.id, 1))
  assert.ok(bad.review)
  assert.equal((await wallet()).sums.pending, undefined)
  const evidence = proof(first.id)
  const result = await act('operador', 'confirm', evidence)
  assert.equal(result.net, 10000)
  assert.equal(result.fee, 0)
  assert.equal((await act('operador', 'confirm', evidence)).duplicate, true)
  assert.equal((await act('alumno0', 'group', classroom)).title, 'Aula privada')
  assert.ok((await act('alumno0', 'detail', v)).owned)
  await reject(order('alumno0', v))
  await reject(act('alumno1', 'lesson', v))
  await act('operador', 'release', first)
  for (let i = 1; i < 9; i++) await sale('alumno' + i, v)
  assert.equal((await wallet()).sums.available, 90000)
  ok('U03 U04 U07 F05 · restauración, cuentas y pagos tardíos')
  const bank = (await wallet()).bank.id
  const req = await auth('aula', 'payout', { amount: 60000, bank })
  await reject(act('aula', 'payout', { ...req, amount: 60001 }))
  const jobs = await Promise.allSettled([
    act('aula', 'payout', req),
    act('aula', 'payout', await auth('aula', 'payout', { amount: 60000, bank })),
  ])
  assert.equal(jobs.filter((j) => j.status === 'fulfilled').length, 1)
  const paid = jobs.find((j) => j.status === 'fulfilled').value
  assert.equal((await wallet()).sums.available, 30000)
  assert.equal(paid.fee, 18000)
  assert.equal(paid.net, 42000)
  assert.equal((await wallet()).sums.commission ?? 0, 0)
  if (jobs[0].status === 'fulfilled') assert.equal((await act('aula', 'payout', req)).id, paid.id)
  const row = async () => (await sql`select * from tf_gt.payouts where id=${paid.id}`)[0]
  const r = await row()
  const race = await Promise.allSettled(['operador', 'equipo'].map((op) => transfer(op, r, 'assigned')))
  assert.equal(race.filter((j) => j.status === 'fulfilled').length, 1)
  const op = (await row()).operator
  await reject(transfer(op, await row(), 'sending', { amount: 60000 }))
  await transfer(op, await row(), 'sending')
  await transfer(op, await row(), 'uncertain')
  assert.equal((await wallet()).sums.reserved, 60000)
  await transfer(op, await row(), 'paid', { date: new Date().toISOString(), reference: key(), proof: key() })
  assert.equal((await wallet()).sums.paid, 42000)
  assert.equal((await wallet()).sums.commission, 18000)
  assert.equal((await wallet()).payouts[0].net, 42000)
  assert.equal((await sql`select amount from tf_gt.transfers where id=${paid.id}`)[0].amount, 42000)
  assert.equal((await wallet()).sums.reserved, 0)
  ok('F04 F07 · carreras, reserva y conciliación')
  const v2 = await publish({ price: 9999, kind: 'rutina' })
  const f = await sale('otro', v2, 9999)
  assert.equal(f.net, 9999)
  assert.equal(f.fee, 0)
  for (let i = 0; i <= 100000; i++) {
    const { net, fee } = split(i)
    assert.equal(net + fee, i)
  }
  const prior = await publish({ price: 10000, kind: 'rutina' })
  const pack = await publish({ kind: 'colección', items: [prior.id, v2.id] })
  assert.deepEqual((await act('otro', 'detail', pack)).added, [v2.id])
  const packOrder = await sale('otro', pack)
  assert.equal((await act('otro', 'home')).routines.filter((x) => x.item === v2.id).length, 1)
  for (const amount of [2000, 8000]) {
    const r = await act('operador', 'refund', { id: packOrder.id, amount, external: key(), reason: 'Prueba' })
    assert.deepEqual(r, { fee: 0, net: amount })
  }
  await reject(act('otro', 'lesson', prior))
  assert.ok((await act('otro', 'lesson', v2)).data)
  ok('F01 F06 U05 · reparto, solapamiento y devolución acumulada')
  await reject(act('viaje', 'catalog'))
  await reject(order('viaje', v))
  await reject(act('viaje', 'payout', { amount: 60000, bank }))
  await reject(wallet('ads'))
  await sql`update tf_gt.people set premium_until=now() where uid='aula'`
  assert.equal((await order('alumno11', v)).state, 'pending')
  assert.ok((await act('alumno0', 'lesson', v)).data)
  await sql`update tf_gt.people set premium_until=now()+interval '2 days' where uid='aula'`
  ok('F09 · región, venta sin Premium y separación ADS')
  const ad = await publish({})
  const t = key()
  await sql`insert into tf_gt.promotion_grants values(${ad.id},'ads')`
  await sql`insert into public.taskflow_ads_delivery_campaigns values('cmp','ads',true)`
  await sql`insert into public.taskflow_ads_delivery_selections values(${t},'cmp','x',null)`
  assert.ok((await sql`select public.tf_gt_target('otro','ads',${ad.id},1,'curso',${t},'cmp','x') ok`)[0].ok)
  const link = { ...ad, kind: 'curso', token: t }
  await reject(act('otro', 'openAd', link))
  await sql`update public.taskflow_ads_delivery_selections set click_at=now()`
  await reject(act('normal', 'openAd', link))
  assert.equal((await act('otro', 'openAd', link)).owned, false)
  await sale('otro', ad)
  assert.equal((await act('otro', 'openAd', link)).owned, true)
  const stats = (await act('ads', 'stats')).rows[0]
  assert.equal(stats.opens, 1)
  assert.equal(stats.sales, 0)
  await act('aula', 'withdrawOffer', ad)
  await reject(act('otro', 'openAd', link))
  assert.ok((await act('otro', 'lesson', ad)).data)
  ok('A01 A02 · selección, clic, agregados y oferta retirada')
  const beforeReturn = (await wallet()).sums.available
  await transfer(op, await row(), 'returned', { reason: 'Reintegro del banco', proof: key() })
  assert.equal((await wallet()).sums.paid, 0)
  assert.equal((await wallet()).sums.commission, 0)
  assert.equal((await wallet()).sums.available, beforeReturn + 60000)
  await reject(transfer(op, await row(), 'returned', { reason: 'Repetición', proof: key() }))
  await fresh()
  const b = (await wallet()).bank.id
  const add = async (value) =>
    sql`insert into tf_gt.ledger(uid,ref,kind,src,dst,amount) values('aula',${key()},'fixture','pending','available',${value})`
  await add(59999)
  await reject(act('aula', 'payout', { amount: 60000, bank: b }))
  await add(1)
  await act('aula', 'payout', await auth('aula', 'payout', { amount: 60000, bank: b }))
  assert.equal((await wallet()).sums.available, 0)
  await add(90000)
  for (const amount of [0, -1, 59999, 90001, 60000.5]) await reject(act('aula', 'payout', { amount, bank: b }))
  const rounded = await act('aula','payout', await auth('aula','payout',{ amount: 60005, bank: b }))
  assert.equal(rounded.fee, 18002)
  assert.equal(rounded.net, 42003)
  const latest = async () => (await sql`select * from tf_gt.payouts where id=${rounded.id}`)[0]
  for (const step of ['assigned','sending','uncertain','notSent'])
    await transfer('operador',await latest(),step,{reason:'Descartado',proof:key()})
  assert.equal((await wallet()).sums.available, 90000)
  assert.equal((await wallet()).sums.commission ?? 0, 0)
  const old = await auth('aula', 'payout', { amount: 60000, bank: b })
  await sql`update tf_gt.verification set state='old' where id=${b}`
  await reject(act('aula', 'payout', old))
  assert.equal((await wallet()).sums.available, 90000)
  await assert.rejects(sql`update tf_gt.ledger set amount=1`)
  ok('F02 F03 F08 · centavos, cambio de destino y registro inmutable')
} finally {
  await sql.end()
}
