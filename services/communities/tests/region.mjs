import assert from 'node:assert/strict'
import { fresh, sql, act, draft } from './fixtures.mjs'
import { openFreeProfile } from '../region.mjs'

await fresh()
const fields = { country: {stringValue: 'GT'}, locationConsent: {booleanValue: true} }
try {
  await sql`update tf_gt.policy set sales=false,withdrawals=false,channel=null,retention_days=null,terms=null,support=null`
  for(const name of ['comercio','movil','usuarioGT','fuera','pais','conflicto','rechazo','ajeno','soloPerfil','anon','sinRegistro','otraRegion','sinPermiso'])
    await sql`insert into tf_gt.account_roles(uid,kind) values(${name},${name==='comercio'?'business':'personal'})`
  await sql`insert into tf_gt.account_roles(uid,kind) values('agency','ads'),('intl','ads')`
  await sql`insert into public.taskflow_ads_advertiser_enrollment values ('agency','GT'),('intl','MX')`
  const enter = (uid,extra = {},region = fields) =>
    openFreeProfile(sql, uid, {sub:uid, ...extra}, async () => region)
  const phone = {phone_number:'+50200000000'}
  await Promise.all([enter('comercio',phone),enter('comercio',phone),enter('movil',phone)])
  await enter('agency',{},null)
  await enter('intl',{},null)
  assert.deepEqual(await act('agency','promotions'),[])
  await assert.rejects(act('agency','home'),/ADS Manager/)
  await assert.rejects(act('intl','promotions'),/pendiente/)
  await enter('fuera',phone,{...fields,country:{stringValue:'MX'}})
  await enter('pais',{}, {...fields,country:{stringValue:'US'}})
  await enter('rechazo',{}, {...fields,locationConsent:{booleanValue:false}})
  await enter('conflicto',{phone_number:'+12020000000'})
  await enter('ajeno',{...phone,sub:'otro'})
  await enter('viaje')
  const normal = {firebase:{sign_in_provider:'password'}}
  await enter('soloPerfil')
  await enter('usuarioGT',normal)
  await enter('sinRegistro',normal,null)
  await enter('otraRegion',normal,{...fields,country:{stringValue:'MX'}})
  await enter('sinPermiso',normal,{...fields,locationConsent:{booleanValue:false}})
  await enter('anon',{...phone,firebase:{sign_in_provider:'anonymous'}})
  for (const uid of ['fuera','pais','rechazo','conflicto','ajeno','viaje','soloPerfil','anon','sinRegistro','otraRegion','sinPermiso'])
    assert.equal((await act(uid,'home')).enabled,false)
  for (const uid of ['comercio','movil','usuarioGT']) {
    const profile = await act(uid,'home')
    assert.equal(profile.enabled,true)
    assert.equal(profile.bankEnabled,false)
    assert.deepEqual(profile.staff,[])
    if (uid !== 'comercio') {await assert.rejects(act(uid,'creator'),/Business/); continue}
    const c = await act(uid,'creator')
    assert.deepEqual(c.periods,[])
    assert.equal(c.premium,false)
    assert.equal(c.verified,false)
    assert.equal((await sql`select channel from tf_gt.people where uid=${uid}`)[0].channel,null)
    assert.equal((await sql`select count(*)::int n from tf_gt.audit where actor=${uid} and action='free_access'`)[0].n,1)
  }
  const room = await act('comercio', 'publish', draft({kind:'grupo',price:0,title:'Grupo libre'}))
  await act('movil', 'join', room)
  assert.equal((await act('movil','group',room)).title,'Grupo libre')
  assert.equal((await sql`select count(*)::int n from tf_gt.orders`)[0].n,0)
  const free = draft({price:0,mode:'free'})
  await act('comercio','publish',free)
  assert.ok((await act('movil','catalog')).some(d=>d.id===free.id))
  await assert.rejects(act('comercio','publish',draft()),/Modalidad deshabilitada/)
  console.log('PASS verificación GT, acceso gratuito, consentimiento, país contradictorio, concurrencia y restricción de ventas')
} finally {
  await sql.end()
}
