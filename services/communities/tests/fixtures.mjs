import postgres from 'postgres'
import { readFile } from 'node:fs/promises'
import { service } from '../core.mjs'
import assert from 'node:assert/strict'
export const key = () => crypto.randomUUID()
export const query = process.env.TF_TEST_DB
if (!/^postgres:\/\/postgres@127\.0\.0\.1:55791\/postgres$/.test(query || ''))
  throw Error('Requires disposable local test database on port 55791')
export const sql = postgres(query, { max: 8, onnotice: () => {} })
export const api = service(sql, {
  send: async () => {},
  verify: async (_, x, v) => v === '627350',
  seal: async () => 'synthetic',
  unseal: async () => ({ number: '00000000', dpi: '0000000000000' }),
})
export const act = (uid, a, p = {}) => api(uid, a, { key: key(), ...p })
export async function auth(uid, op, p) {
  const { id } = await act(uid, 'challenge', { op, input: p })
  return { ...p, challenge: id, code: '627350', key: key() }
}
export async function fresh() {
  const db = postgres(query, { max: 1, onnotice: () => {} })
  if ((await db`select exists(select from pg_namespace where nspname='tf_gt') initialized`)[0].initialized) {
    assert.equal(
      (
        await db`select current_setting('tf_gt.testing',true) setting,exists(select from pg_roles where rolname='tf_test_only') test`
      )[0].test,
      true,
    )
    await db.unsafe(
      'drop function public.tf_gt_target;drop schema tf_gt cascade;drop table public.taskflow_ads_delivery_campaigns,public.taskflow_ads_delivery_selections;drop table public.taskflow_ads_advertiser_enrollment,public.taskflow_admin_registered_users,public.taskflow_ads_registered_users,public.taskflow_ads_drive_uploads;drop role tf_test_only;drop role service_role;',
    )
  }
  await db.unsafe(
    'create table public.taskflow_ads_advertiser_enrollment(owner_uid text primary key,registration_country text);create table public.taskflow_admin_registered_users(uid text);create table public.taskflow_ads_registered_users(uid text);create table public.taskflow_ads_drive_uploads(owner_uid text);create role tf_test_only;create role service_role;create table public.taskflow_ads_delivery_campaigns(campaign_id text,owner_uid text,is_eligible boolean);create table public.taskflow_ads_delivery_selections(selection_token uuid,campaign_id text,creative_id text,click_at timestamptz);',
  )
  for (const f of ['001.sql', '002-ads.sql', '003-free-communities.sql', '004-business.sql','005-exclusive.sql','006-signup.sql'])
    await db.unsafe(await readFile(new URL('../' + f, import.meta.url), 'utf8'))
  await db.end()
  await sql`update tf_gt.policy set communities=true,sales=true,withdrawals=true,promotions=true,channel='direct',terms='Acceso personal. Solicita revisión desde Mis compras.',receiver='Banco de ejemplo · 00000000',support='Soporte de TaskFlow',release_days=0,retention_days=15,periods=array['once','month','year']`
  for (const uid of [
    'aula',
    'otro',
    'operador',
    'equipo',
    'mod',
    'viaje',
    'normal',
    'socio',
    'ads',
    ...Array.from({ length: 12 }, (_, i) => 'alumno' + i),
  ]) {
    await sql`insert into tf_gt.account_roles(uid,kind) values(${uid},${['aula','normal','socio'].includes(uid)?'business':uid==='ads'?'ads':'personal'})`
    const country = uid === 'viaje' ? 'MX' : 'GT',
      pro = uid === 'aula'
    await sql`insert into tf_gt.people(uid,business,handle,account_country,channel_country,channel,reviewed,premium_source,premium_until,identity_verified,staff,mfa_key) values(${uid},${['aula','normal'].includes(uid)},${pro ? 'Aula Norte' : uid},${country},'GT','direct',true,'synthetic',${pro ? new Date(Date.now() + 86400000) : null},${pro},${['operador', 'equipo'].includes(uid) ? ['finance', 'identity', 'support', 'ads'] : []},'ficticio')`
  }
  await sql`insert into tf_gt.verification(uid,bank,kind,last4,state,sealed,expires) values('aula','Banco de ejemplo','Ahorros','4821','current','synthetic',now()+interval '1 day')`
}
export function draft(extra = {}) {
  return {
    id: key(),
    data: {
      title: 'Estudio con enfoque',
      kind: 'curso',
      mode: 'once',
      price: 10000,
      days: 90,
      topic: 'Técnicas de estudio',
      sample: 'Separa 15 minutos para leer un capítulo sin interrupciones.',
      result: 'Aprende a preparar una sesión de estudio y resumir lo aprendido.',
      lessons: Array.from({ length: 7 }, (_, i) =>
        ['Elegir un tema', 'Leer sin distracciones', 'Resumir tres ideas'].map((name, j) => ({
          name,
          id: key(),
          minutes: [2, 15, 5][j],
          instructions: 'Elige una lectura breve. Subraya una idea y explícasela a otra persona.',
          example: 'Un párrafo de tu libro favorito.',
          day: i + 1,
        })),
      ).flat(),
      ...extra,
    },
  }
}
export const publish = (extra, u = 'aula') => act(u, 'publish', draft(extra))
export async function order(u, v) {
  const d = await act(u, 'detail', v)
  return act(u, 'order', { ...v, price: d.price, terms: d.terms })
}
export const proof = (id, amount = 10000) => ({
  id,
  reference: id,
  amount,
  date: new Date().toISOString(),
  currency: 'GTQ',
  receiver: 'Banco de ejemplo · 00000000',
  external: key(),
})
export async function confirm(o, amount = 10000) {
  const r = await act('operador', 'confirm', proof(o.id, amount))
  assert.ok(!r.review)
  return r
}
export async function sale(u, v, amount = 10000) {
  const o = await order(u, v)
  const r = await confirm(o, amount)
  await act('operador', 'release', o)
  return r
}
export const debit = (amount, bank) => ({ amount, bank })
export async function transfer(user, r, state, extra = {}) {
  if (state === 'paid')
    await sql`insert into tf_gt.assets(id,owner,purpose,checked,bytes,mime,storage_key) values(${extra.proof},${user},'proof',true,100,'image/png',${key()})`
  const p = { id: r.id, amount: ['assigned', 'rejected'].includes(state) ? r.amount : r.amount - r.fee, bank: r.bank_id, expected: r.state, state, ...extra }
  return act(user, 'transfer', state === 'assigned' ? p : await auth(user, 'transfer', p))
}
