import { check, id, str, hash, lock, access } from './common.mjs'
import { content } from './content.mjs'
import { finance } from './finance.mjs'
import { groups, member } from './groups.mjs'

import { badge } from './business.mjs'
const read = new Set(
  'home catalog promotions creator library saves detail lesson wallet purchases receipt operations groups group chat ranking notices reports media stats checkTarget'.split(
    ' ',
  ),
)
const sensitive = new Set(['bank', 'verifyBank', 'inspect', 'transfer', 'payout'])
const fingerprint = ({ key, code, challenge, ...rest }) =>
  hash(Object.entries(rest).sort(([a], [b]) => a.localeCompare(b)))

async function dispatch(c) {
  const { s, u, p, a, gt, me, ops, mfa, staff, cfg } = c
  if (a === 'business') {
    check(gt && cfg.communities)
    await s`update people set business=true where uid=${u}`
    return { business:true }
  }
  if (a === 'startBadge' || a === 'confirmBadge') return badge(c)
  if (['creator','bio','bank'].includes(a) ||
      (['publish','save'].includes(a) && p.data?.kind !== 'grupo') ||
      (a === 'upload' && ['lesson','cover'].includes(p.purpose)))
    check(me.business, 'Necesitas una cuenta Business para crear productos')
  if (a === 'challenge') {
    check(sensitive.has(p.op) && me.mfa_key && ops.send, 'Activa la verificación adicional')
    if (['verifyBank', 'inspect', 'transfer'].includes(p.op))
      staff(p.op === 'transfer' || p.input?.folio ? 'finance' : 'identity')
    const [n] = await s`select count(*)::int n from challenges_mfa where uid=${u} and expires>now()`
    check(n.n < 6, 'Espera para pedir otro código', 429)
    const [r] =
      await s`insert into challenges_mfa(uid,op,fingerprint,expires) values(${u},${p.op},${await fingerprint(p.input)},now()+interval '3 minutes') returning id`
    const input = p.input
    const [dest] =
      input.bank && p.op !== 'bank'
        ? await s`select last4 from verification where id=${id(input.bank)} and (uid=${u} or ${me.staff.includes('finance')})`
        : []
    await ops.send(me.mfa_key, r.id, {
      op: p.op,
      amount: input.amount || null,
      last4: dest?.last4 || input.number?.slice(-4) || '',
      ref: input.id || null,
      state: input.state || null,
    })
    return r
  }
  if (a === 'bank') {
    check(gt && cfg.retention_days && ops.seal, 'Verificación de creador no habilitada')
    const bank = str(p.bank, 70),
      kind = str(p.type, 30),
      number = str(p.number, 30)
    check(/^\d{6,30}$/.test(number) && /^\d{13}$/.test(p.dpi), 'Revisa el DPI y el número de cuenta', 422)
    await mfa()
    const sealed = await ops.seal(u, { number, dpi: p.dpi, owner: str(p.owner) })
    const [r] =
      await s`insert into verification(uid,sealed,bank,kind,last4,expires) values(${u},${sealed},${bank},${kind},${number.slice(-4)},now()+make_interval(days=>${cfg.retention_days})) returning id`
    return r
  }
  if (a === 'identities') {
    staff('identity')
    return s`select id,bank,kind,last4,created from verification where state='pending' and expires>now() and uid<>${u}`
  }
  if (a === 'verifyBank' || a === 'inspect') {
    staff(p.folio ? 'finance' : 'identity')
    const [v] =
      await s`select * from verification where id=${id(p.id)} and uid<>${u} and sealed is not null and expires>now() for update`
    check(v)
    if (p.folio)
      check(
        a === 'inspect' &&
          (
            await s`select 1 from payouts where operator=${u} and id=${id(p.folio)} and bank_id=${v.id} and state in ('assigned','sending','uncertain')`
          ).length,
      )
    else check(v.state === 'pending')
    await mfa()
    if (a === 'inspect') {
      const data = await ops.unseal(v.uid, v.sealed)
      if (p.folio) delete data.dpi
      return { ...data, bank: v.bank, type: v.kind }
    }
    if (p.approved) {
      check(p.identity === true && p.ownership === true)
      await lock(s, 'wallet:' + v.uid)
      await s`update verification set state='old' where uid=${v.uid} and state='current'`
      await s`update people set identity_verified=true where uid=${v.uid}`
    }
    await s`update verification set state=${p.approved ? 'current' : 'rejected'},reviewer=${u} where id=${v.id}`
    await c.notify(v.uid, 'bank', v.id, p.approved ? 'Destino verificado' : 'Revisa la verificación de tu cuenta')
    return { ok: true }
  }
  if (a === 'upload') {
    check(
      ops.upload &&
        (cfg.communities || p.purpose === 'proof') &&
        ['cover', 'lesson', 'chat', 'proof'].includes(p.purpose),
    )
    if (p.purpose === 'proof') staff('finance')
    if (p.purpose === 'chat') check(!(await member(s, u, id(p.room))).restricted)
    else check(gt)
    const key = crypto.randomUUID()
    const { mime, bytes } = await ops.upload(key, p.purpose, p.file)
    const [r] =
      await s`insert into assets(owner,storage_key,mime,bytes,purpose,checked) values(${u},${key},${mime},${bytes},${p.purpose},true) returning id`
    return r
  }
  if (a === 'media') {
    const [file] = await s`select * from assets where id=${id(p.id)} and checked`
    check(file && ops.read)
    if (file.purpose === 'proof') {
      staff('finance')
      check((await s`select 1 from transfers where proof=${file.id}`).length)
    }
    if (file.owner !== u) {
      if (file.purpose === 'lesson')
        check((await access(s, u, id(p.item)))?.data.lessons.some((l) => l.file === p.id))
      if (file.purpose === 'cover')
        check(gt && (await s`select 1 from offers where published and summary->>'cover'=${p.id}`).length)
      if (file.purpose === 'chat') {
        check(!(await member(s, u, id(p.room))).restricted)
        check(
          (
            await s`select 1 from messages where file=${p.id} and room=${p.room} and not hidden and not exists(select 1 from blocks where uid=${u} and other=${file.owner} or other=${u} and uid=${file.owner})`
          ).length,
        )
      }
    }
    return ops.read(file)
  }
  if (a === 'checkTarget' || a === 'openAd') {
    check(gt && cfg.communities && cfg.promotions)
    let owner = u
    const target =
      p.kind === 'reto'
        ? (
            await s`select room,title from events where id=${id(p.id)} and promotable and kind='challenge' and current_date between first_day and last_day`
          )[0]
        : null
    const resolved = target?.room || p.id
    if (a === 'openAd') {
      const [t] =
        await s`select t.* from targets t join public.taskflow_ads_delivery_selections d on d.selection_token=t.token and d.creative_id=t.creative and d.campaign_id=t.campaign
        where t.uid=${u} and t.token=${id(p.token)} and t.item=${id(p.id)} and t.version=${p.version} and d.click_at is not null`
      check(t, 'No se pudo verificar el clic')
      owner = t.owner
      await s`insert into clicks values(${t.token},${u},${owner},${resolved},${t.version},${t.campaign},now()) on conflict do nothing`
    } else if (p.owner && p.owner !== u) {
      staff('ads')
      owner = p.owner
    }
    const [r] = await s`select public.tf_gt_target(${u},${owner},${id(p.id)},${p.version},${str(p.kind)}) ok`
    check(r.ok, 'Esta promoción ya no está disponible')
    return { ok: true, owned: !!(await access(s, u, resolved)), resolved, challenge: target?.title }
  }
  if (a === 'stats') {
    check(gt && cfg.promotions)
    return {
      attributed: !!cfg.attribution_hours,
      rows: await s`select c.campaign,count(distinct c.token)::int opens,count(o.id)::int sales,coalesce(sum(o.refunded),0) refunds,coalesce(sum(o.price-o.refunded),0) net from clicks c left join attribution a using(token) left join orders o on o.id=a.order_id where c.owner=${u} group by c.campaign`,
    }
  }
  return (await content(c)) ?? (await finance(c)) ?? (await groups(c))
}

export function service(sql, ops = {}) {
  return async function run(u, a, p = {}, provider = null) {
    check(typeof a === 'string' && /^[A-Za-z]+$/.test(a) && p && typeof p === 'object', 'Acción inválida', 400)
    const write = !read.has(a)
    const ref = typeof p.id === 'string' && /^[0-9a-f-]{36}$/i.test(p.id) ? p.id : null
    try {
      return await sql.begin(async (s) => {
        await s`set local search_path=pg_catalog,tf_gt`
        await s`set local time zone 'America/Guatemala'`
        await s`set local lock_timeout='4s'`
        if (write) await lock(s, 'action:' + u)
        const [me] =
          await s`select *,exists(select 1 from local_users where uid=${u}) gt from people where uid=${u} and active`
        if (!me && a === 'home') return { enabled: false, habits: [], routines: [], staff: [] }
        check(me, 'Cuenta pendiente de validación')
        const [cfg] = await s`select * from policy`
        const fp = write ? await fingerprint(p) : null
        const memo = write && !['inspect', 'challenge', 'upload', 'review'].includes(a)
        if (memo) {
          const [seen] = await s`select * from retries where uid=${u} and action=${a} and nonce=${id(p.key)}`
          if (seen) {
            check(seen.fingerprint === fp, 'Clave usada para otra operación', 409)
            return seen.result
          }
        }
        const staff = (role) => check(me.staff.includes(role))
        const notify = async (who, topic, key, body) =>
          s`insert into outbox(uid,topic,ref,body) values(${who},${topic},${key},${body}) on conflict do nothing`
        const mfa = async () => {
          const [r] =
            await s`select * from challenges_mfa where id=${id(p.challenge)} and uid=${u} and op=${a} and expires>now() and not used and tries<5 for update`
          check(
            r && r.fingerprint === fp && ops.verify && (await ops.verify(me.mfa_key, r.id, str(p.code, 32))),
            'Código vencido o datos distintos',
          )
          await s`update challenges_mfa set used=true where id=${r.id}`
        }
        const result = await dispatch({ s, u, p, a, me, gt: me.gt, cfg, ops, mfa, staff, notify, provider })
        check(result !== undefined, 'Acción desconocida', 404)
        if (write || ['operations', 'wallet', 'media'].includes(a))
          await s`insert into audit(actor,action,ref,detail) values(${u},${a},${ref || result?.id || null},${a === 'transfer' ? p.state : null})`
        if (memo) await s`insert into retries values(${u},${a},${p.key},${fp},${s.json(result)})`
        return result
      })
    } catch (err) {
      if (write)
        await sql
          .begin(async (s) => {
            await s`insert into tf_gt.audit(actor,action,ref,detail) values(${u},${a},${ref},'denied')`
            if (sensitive.has(a) && /^[0-9a-f-]{36}$/i.test(p.challenge))
              await s`update tf_gt.challenges_mfa set tries=tries+1 where uid=${u} and id=${p.challenge}`
          })
          .catch(() => {})
      if (err.code === '23505') check(false, 'Referencia ya registrada', 409)
      throw err
    }
  }
}
