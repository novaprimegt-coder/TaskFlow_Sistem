export function check(ok, message = 'Acceso restringido', status = 403) {
  if (!ok) throw Object.assign(new Error(message), { status })
}
export function str(v, n = 150, min = 1) {
  check(
    typeof v === 'string' && v.trim().length >= min && v.trim().length <= n && !v.includes('\0'),
    'Revisa el texto y su longitud',
    422,
  )
  return v.trim()
}
export function num(v, min = 1, max = 1e9) {
  check(Number.isSafeInteger(v) && v >= min && v <= max, 'Revisa el monto o la cantidad', 422)
  return v
}
export function id(v) {
  check(/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(v), 'Identificador inválido', 422)
  return v.toLowerCase()
}
export const split = (price) => {
  const fee = Math.floor((30 * price + 50) / 100)
  return { fee, net: price - fee }
}
export const hash = async (v) =>
  Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(v)))),
    (b) => b.toString(16).padStart(2, '0'),
  ).join('')
export async function access(s, u, i) {
  return (
    await s`select a.*,v.data from access_now a join versions v on (v.id,v.version)=(a.item,a.version) where uid=${u} and item=${i}`
  )[0]
}
export async function grant(s, o, sale = null) {
  const { buyer, item, version, days } = o
  const [g] =
    await s`insert into grants(uid,item,version,sale) values(${buyer},${item},${version},${sale}) on conflict do nothing returning id`
  if (!g) return
  const items = [
    { child: item, edition: version },
    ...(await s`select child,edition from bundle where id=${item} and version=${version} order by position`),
  ]
  const [term] =
    await s`select case when ${days || 0}::int=0 then null else greatest(now(),(select max(ends) from rights where uid=${buyer} and item=${item} and not revoked)) + make_interval(days=>${days || 0}) end as end_at`
  for (const { child, edition } of items) {
    await s`insert into rights(uid,item,version,source,ends) values(${buyer},${child},${edition},${g.id},${term.end_at})`
    const [v] = await s`select kind from offers where id=${child}`
    if (v.kind === 'grupo')
      await s`insert into members(room,uid,status) values(${child},${buyer},'active') on conflict(room,uid) do update set status='active'`
    if (['curso', 'rutina'].includes(v.kind))
      await s`insert into enrollment(uid,item) values(${buyer},${child}) on conflict do nothing`
  }
}
export async function available(s, uid) {
  return Number((await s`select amount from balances where uid=${uid} and account='available'`)[0]?.amount || 0)
}
export async function lock(s, w) {
  await s`select pg_advisory_xact_lock(hashtextextended(${w},0))`
}
export async function offer(s, i) {
  const [v] =
    await s`select o.*,(o.kind<>'grupo' and exists(select from badges b where b.uid=o.creator)) as badge,coalesce(b.profile->>'name',p.handle) seller,b.profile->>'slogan' slogan,b.profile->>'activity' activity,p.description bio, (o.price=0 or t.uid is not null) sellable from offers o join local_users p on p.uid=o.creator left join signup_profiles b on b.uid=o.creator and b.kind='business' left join sellers t on t.uid=o.creator where o.id=${i} and o.published for share of o`
  check(v, 'Esta ficha no está disponible', 404)
  return v
}
export const cleanOffer = ({ creator, sellable, promote, updated, ...v }) => v
export async function list(s, u, promo = false) {
  const rows =
    await s`select o.*,(o.kind<>'grupo' and exists(select from badges b where b.uid=o.creator)) as badge,coalesce(b.profile->>'name',p.handle) seller,b.profile->>'slogan' slogan,b.profile->>'activity' activity,p.description bio, a.item is not null owned from offers o join local_users p on p.uid=o.creator left join signup_profiles b on b.uid=o.creator and b.kind='business' left join access_now a on a.item=o.id and a.uid=${u}
    where published and (price=0 or exists(select 1 from sellers where uid=o.creator))
    and (not private or promote or o.creator=${u} or a.item is not null)
    and (not ${promo} or ((not private or promote) and (o.creator=${u} or exists(select 1 from promotion_grants g where g.item=o.id and g.uid=${u}))))
    order by badge desc,updated desc,o.id`
  return rows.map(cleanOffer)
}
