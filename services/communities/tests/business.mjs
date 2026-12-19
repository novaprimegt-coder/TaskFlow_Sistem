import assert from 'node:assert/strict'
import { fresh,act,sql,publish,draft,key } from './fixtures.mjs'
import { service } from '../core.mjs'
import { paypalBusiness } from '../business.mjs'
try {
  await fresh()
  const personal = 'otro'
  assert.equal((await act(personal,'home')).business,false)
  for (const kind of ['curso','colección','rutina']) {
    for (const op of ['save','publish']) await assert.rejects(act(personal,op,draft({kind,price:0})), /Business/)
  }
  await assert.rejects(act(personal,'startBadge',{paid:true}), /Business/)
  const course = await publish({price:0})
  await act(personal,'join',course)
  await assert.rejects(act(personal,'business'),/cambiar/)
  assert.equal((await act(personal,'home')).routines.length,1)
  await publish({title:'Otro curso',price:0},'normal')
  await assert.rejects(act('aula','startBadge'),/pausa/)
  console.log('PASS Personal, cambio a Business bloqueado, compras conservadas y bloqueo de cobros')
  const sub = {id:'I-TEST', plan_id:'P-TEST', status:'APPROVAL_PENDING',
    links:[{rel:'approve',href:'https://www.paypal.com/test'}]}
  let creates = 0
  const api = service(sql,{businessPay:{plan:sub.plan_id,create:async ref=>{
    creates++; sub.custom_id=ref;return sub
  },read:async()=>sub}})
  const call = (a='confirmBadge') => api('aula',a,{key:key(),paid:true,amount:0})
  await Promise.all([call('startBadge'),call('startBadge')])
  assert.equal(creates,1)
  assert.equal((await call()).paid,false)
  const now = Date.now()
  sub.status='ACTIVE'
  sub.billing_info={last_payment:{amount:{currency_code:'USD',value:'3.99'},time:new Date(now-3000).toISOString()},
    next_billing_time:new Date(now+30*86400000).toISOString()}
  assert.equal((await call()).paid,false)
  sub.billing_info.last_payment.amount.value='4.00'
  sub.plan_id='P-OTHER'
  await assert.rejects(call(),/incorrecta/)
  sub.plan_id='P-TEST'
  assert.equal((await call()).paid,true)
  assert.equal((await act(personal,'catalog'))[0].id,course.id)
  assert.equal((await act(personal,'detail',course)).badge,true)
  await sql`update tf_gt.business_checks set paid_until=now()-interval '1 second'`
  assert.equal((await act(personal,'detail',course)).badge,false)
  assert.equal((await call()).paid,false)
  sub.billing_info.last_payment.time=new Date().toISOString()
  assert.equal((await call()).paid,true)
  await sql`update tf_gt.business_checks set revoked_at=now()`
  assert.equal((await act(personal,'detail',course)).badge,false)
  await assert.rejects(call(),/disponible/)
  console.log('PASS suscripción simulada, importe, plan, unicidad, prioridad, vencimiento, renovación y revocación')
  const gateway=paypalBusiness('test','test','P-TEST',async url=>Response.json(url.endsWith('token') ?
    {access_token:'test'}:{id:'P-TEST',status:'ACTIVE',billing_cycles:[{tenure_type:'REGULAR',total_cycles:0,
    frequency:{interval_unit:'YEAR',interval_count:1},pricing_scheme:{fixed_price:{value:'4.00',currency_code:'USD'}}}]}))
  await assert.rejects(gateway.create(key()),/mes/)
  console.log('PASS plan anual rechazado')
} finally { await sql.end() }
