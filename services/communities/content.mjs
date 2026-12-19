import { check, str, id, num, grant, available, access, offer, list, cleanOffer } from './common.mjs'

async function validate(s, u, d, cfg, me) {
  check(['curso', 'rutina', 'colección', 'grupo'].includes(d.kind), 'Selecciona un tipo', 422)
  const title = str(d.title, 90),
    kind = d.kind,
    group = kind === 'grupo',
    pack = kind === 'colección'
  const official =
    title
      .normalize('NFD')
      .replace(/[^a-z0-9]/gi, '')
      .toLowerCase() === 'taskflowoficial'
  check(!official || (group && me.staff.includes('official')), 'Nombre reservado a TaskFlow')
  const price = num(d.price, 0),
    mode = price ? d.mode : 'free'
  if (price) {
    check(
      cfg.sales &&
        cfg.terms &&
        cfg.support &&
        cfg.periods?.includes(mode) &&
        ['once', 'month', 'year', 'life'].includes(mode),
      'Modalidad deshabilitada',
    )
    check(
      (await s`select 1 from sellers where uid=${u}`).length,
      'Verifica tu identidad y tu cuenta bancaria para vender',
    )
    if (mode === 'life') check(cfg.lifetime_terms, 'Faltan condiciones de vigencia')
  }
  const days = group || mode === 'life' ? null : !price && !d.days ? null : num(d.days)
  const data = {
    title,
    kind,
    price,
    days,
    mode,
    official,
    private: !!d.private,
    promote: !!d.promote,
    topic: str(d.topic || 'General', 50),
    result: str(d.result || (group ? title : ''), 500),
    sample: str(d.sample || '', 1000, 0),
    rules: str(d.rules || '', 1000, 0),
    locked: !!d.locked,
    cover: d.cover ? id(d.cover) : null,
    lessons: [],
    items: [],
    terms: mode === 'life' ? cfg.lifetime_terms : cfg.terms,
  }
  async function asset(key, type) {
    if (key)
      check(
        (await s`select 1 from assets where id=${id(key)} and owner=${u} and checked and purpose=${type}`).length,
        'Archivo no verificado',
        422,
      )
  }
  await asset(data.cover, 'cover')
  const ids = new Set()
  if (!pack && !group) {
    check(
      Array.isArray(d.lessons) && d.lessons.length > 0 && d.lessons.length <= 730,
      'Añade lecciones por día',
      422,
    )
    for (const l of d.lessons) {
      check(!ids.has(id(l.id)), 'Actividad repetida', 422)
      ids.add(l.id)
      await asset(l.file, 'lesson')
      data.lessons.push({
        id: l.id,
        day: num(l.day, 1, 730),
        name: str(l.name, 120),
        minutes: num(l.minutes, 1, 1440),
        instructions: str(l.instructions, 5000),
        example: str(l.example || '', 600, 0),
        file: l.file || null,
      })
    }
    data.lessons.sort((a, b) => a.day - b.day)
    check(data.lessons[0].day === 1, 'Se necesita una actividad el día 1', 422)
  }
  check(Array.isArray(d.items || []) && (d.items || []).length <= 50, 'Revisa los elementos', 422)
  for (const key of d.items || []) {
    const child = await offer(s, id(key))
    check(
      child.creator === u &&
        child.id !== d.id &&
        !ids.has(child.id) &&
        child.kind !== 'colección' &&
        (!group || child.kind !== 'grupo'),
      'Revisa elementos, duplicados y permisos',
      422,
    )
    check(!child.price || price, 'Un producto de pago requiere una oferta de pago', 422)
    ids.add(child.id)
    data.items.push({ id: child.id, version: child.version, title: child.title, kind: child.kind })
    // Resolve the frozen children, never the newly edited catalog.
    for (const nested of child.summary.items) {
      check(
        !ids.has(nested.id) && nested.id !== d.id && data.items.length < 100,
        'Hay contenido repetido o una referencia circular',
        422,
      )
      const [allowed] = await s`select 1 from offers where id=${nested.id} and creator=${u} and published`
      check(allowed, 'Un elemento incluido ya no está disponible', 422)
      ids.add(nested.id)
      data.items.push(nested)
    }
  }
  if (pack) {
    check(data.items.length, 'Añade contenido a la colección', 422)
    check(!price || data.items.some(x => x.kind !== 'grupo'), 'Las comunidades siempre son gratuitas', 422)
  }
  return data
}
export async function content(c) {
  const { s, u, p, a, me, gt, cfg, ops } = c
  if (a === 'home') {
    const routines = me.business ? [] : await s`select e.*,a.ends,v.data->>'title' title,v.data->>'kind' kind,
     (select count(*)::int from progress p where p.uid=e.uid and p.item=e.item and p.cycle=e.cycle and done and exists(select 1 from jsonb_array_elements(v.data->'lessons') l where l->>'id'=p.activity::text)) completed,
     (select min((l->>'day')::int) from jsonb_array_elements(v.data->'lessons') l where not exists(select 1 from progress p where p.uid=e.uid and p.item=e.item and p.cycle=e.cycle and done and p.activity::text=l->>'id')) as "day",
     (select jsonb_object_agg(d,m) from (select l->>'day' d,sum((l->>'minutes')::int) m
       from jsonb_array_elements(v.data->'lessons') l group by l->>'day') durations) as "dayMinutes",
     (v.data->'lessons'->-1->>'day')::int total,jsonb_array_length(v.data->'lessons') activities
     from enrollment e join access_now a using(uid,item) join versions v on (v.id,v.version)=(e.item,a.version)
     where e.uid=${u} order by e.pinned desc,e.updated desc`
    const habits = me.business ? [] :
      await s`select p.item,p.activity,p.done,p.rev,p.cycle,l->>'name' name from progress p join enrollment e using(uid,item,cycle) join access_now a using(uid,item) join versions v on(v.id,v.version)=(p.item,a.version) cross join jsonb_array_elements(v.data->'lessons') l where p.uid=${u} and p.linked and l->>'id'=p.activity::text`
    for (const r of routines) {
      r.minutes=Number(r.dayMinutes?.[r.day] || 0)
      delete r.dayMinutes
    }
    return {
      business: me.business,
      badgeEnabled: !!ops.businessPay,
      badgePaid: !!(await s`select 1 from badges where uid=${u}`).length,
      badgePending: !!(await s`select 1 from business_checks where uid=${u} and subscription is not null and revoked_at is null`).length,
      routines,
      habits,
      gt,
      enabled: gt && cfg.communities,
      privateMedia: ops.privateMedia !== false,
      bankEnabled: !!(cfg.retention_days && me.mfa_key && (cfg.sales || cfg.withdrawals)),
      staff: me.staff,
      handle: me.handle,
      support: cfg.support,
      history: !!(await s`select 1 from orders where buyer=${u} or creator=${u} limit 1`).length,
    }
  }
  if (a === 'catalog' || a === 'promotions') {
    check(gt && cfg.communities && (a !== 'promotions' || cfg.promotions))
    const rows = await list(s, u, a === 'promotions')
    if (a === 'promotions') {
      const challenges =
        await s`select e.id,e.room,e.title from events e where room=any(${rows.filter((o) => o.kind === 'grupo').map((o) => o.id)}::uuid[]) and e.promotable and e.kind='challenge' and current_date between first_day and last_day`
      for (const event of challenges)
        rows.push({
          id: event.id,
          title: event.title,
          kind: 'reto',
          version: rows.find((x) => x.id === event.room).version,
        })
      return rows.map(({ id, title, kind, version, summary }) => ({
        id,
        title,
        kind,
        version,
        summary: { duration: summary?.duration || 0 },
      }))
    }
    const page = num(p.page ?? 0, 0, 100000)
    const query = String(p.query || '')
      .trim()
      .toLocaleLowerCase('es')
    return rows
      .filter(
        (d) =>
          (!query || [d.title, d.seller, d.topic].join(' ').toLocaleLowerCase('es').includes(query)) &&
          (!p.duration || d.summary.duration <= p.duration) &&
          (!p.budget || d.price <= p.budget),
      )
      .slice(page * 40, (page + 1) * 40)
  }
  if (a === 'bio') {
    check(gt && cfg.communities)
    await s`update people set description=${str(p.description, 500, 0)} where uid=${u}`
    return { ok: true }
  }
  if (a === 'creator') {
    check(gt && cfg.communities)
    return {
      brand: (await s`select profile->>'name' as name,profile->>'slogan' as slogan,profile->>'activity' as activity
        from signup_profiles where uid=${u} and kind='business'`)[0],
      description: me.description,
      premium: !!me.premium_source?.trim() && me.premium_until > new Date(),
      verified: !!(await s`select 1 from sellers where uid=${u}`).length,
      terms: cfg.terms,
      periods: cfg.sales ? cfg.periods : [],
      draftPeriods: cfg.periods || [],
      drafts:
        await s`select d.id,d.data,o.version,o.published from drafts d left join offers o using(id) where d.creator=${u} order by d.updated desc`,
    }
  }
  if (a === 'save' || a === 'publish' || a === 'withdrawOffer') {
    check(gt && cfg.communities)
    const key = id(p.id)
    if (a === 'withdrawOffer') {
      check((await s`update offers set published=false where id=${key} and creator=${u}`).count)
      return { id: key }
    }
    let d = p.data
    check(d && JSON.stringify(d).length < 180000, 'Borrador demasiado grande', 422)
    if (d.kind === 'grupo') {
      check(d.price === 0, 'Las comunidades siempre son gratuitas', 422)
      d = { ...d, days: null, mode: 'free' }
    }
    const written =
      await s`insert into drafts values(${key},${u},${s.json(d)},now()) on conflict(id) do update set data=excluded.data,updated=now() where drafts.creator=${u} returning id`
    check(written.length)
    if (a === 'save') return { id: key }
    const v = await validate(s, u, { ...d, id: key }, cfg, me)
    const { result, sample, cover, rules, items, lessons } = v
    const summary = {
      result,
      sample,
      cover,
      rules,
      items,
      duration: lessons.at(-1)?.day || 0,
      minutes: lessons.filter((l) => l.day === 1).reduce((n, l) => n + l.minutes, 0),
    }
    const [row] =
      await s`insert into offers(id,creator,kind,version,private,promote,official,title,topic,price,days,mode,summary)
     values(${key},${u},${v.kind},1,${v.private},${v.promote},${v.official},${v.title},${v.topic},${v.price},${v.days},${v.mode},${s.json(summary)})
     on conflict(id) do update set version=offers.version+1,private=excluded.private,promote=excluded.promote,title=excluded.title,topic=excluded.topic,price=excluded.price,days=excluded.days,mode=excluded.mode,summary=excluded.summary,published=true,updated=now()
     where offers.kind=excluded.kind and offers.official=excluded.official and offers.version=${p.version || 0} returning id,version`
    check(row, 'La versión cambió. Reabre el borrador', 409)
    await s`insert into versions values(${key},${row.version},${s.json(v)})`
    for (const [i, x] of items.entries())
      await s`insert into bundle values(${key},${row.version},${i},${x.id},${x.version})`
    if (v.kind === 'grupo')
      await s`insert into members(room,uid,role,status) values(${key},${u},'owner','active') on conflict do nothing`
    return row
  }
  if (a === 'saves')
    return s`select b.name,b.item,o.title,o.kind,o.summary->'items' items,exists(select 1 from access_now a where a.item=b.item and a.uid=b.uid) owned from bookmarks b join offers o on o.id=b.item where uid=${u} order by name,title`
  if (a === 'bookmark') {
    const name = str(p.name, 60),
      key = id(p.id)
    if (p.remove) await s`delete from bookmarks where uid=${u} and name=${name} and item=${key}`
    else {
      check((gt && cfg.communities) || (await access(s, u, key)))
      await s`insert into bookmarks values(${u},${name},${key}) on conflict do nothing`
    }
    return { ok: true }
  }
  if (['detail', 'join'].includes(a)) {
    const key = id(p.id),
      right = await access(s, u, key)
    if (
      right &&
      (!gt ||
        !cfg.communities ||
        !(await s`select 1 from offers o join local_users p on o.creator=p.uid where o.id=${key} and published`)
          .length)
    )
      return { owned: true, id: key, kind: right.data.kind, title: right.data.title, items: right.data.items }
    check(gt && cfg.communities)
    const v = await offer(s, key)
    const rights =
      await s`select item,ends from access_now where uid=${u} and item=any(${v.summary.items.map((x) => x.id)}::uuid[])`
    const owned = rights.map((x) => x.item)
    const [pending] =
      await s`select id,state from orders where buyer=${u} and item=${key} and state in ('pending','checking','review')`
    const [m] = await s`select status from members where room=${key} and uid=${u}`
    const all = v.kind === 'colección' && owned.length === v.summary.items.length
    if (right && v.kind === 'colección') v.summary.items = right.data.items
    if (a === 'detail')
      return {
        ...cleanOffer(v),
        owned: !!right || all || (v.creator === u && v.kind === 'grupo'),
        added: owned,
        rights,
        pending,
        status: m?.status,
        terms: v.mode === 'life' ? cfg.lifetime_terms : cfg.terms,
        support: cfg.support,
        canBuy:
          v.sellable &&
          cfg.sales &&
          me.channel === cfg.channel &&
          (cfg.channel === 'direct' ? !!cfg.receiver : !!ops[cfg.channel]),
        mine: v.creator === u,
      }
    check(v.price === 0 && v.version === p.version)
    if (v.kind === 'grupo' && v.private && !right && v.creator !== u) {
      if (p.invite) {
        const accepted =
          await s`update invites set accepted=${u} where id=${id(p.invite)} and room=${key} and expires>now() and accepted is null and (target is null or target=${u}) returning id`
        check(accepted.length, 'Invitación vencida o ya utilizada')
      } else if (m?.status !== 'approved') {
        await s`insert into members(room,uid,status) values(${key},${u},'requested') on conflict(room,uid) do update set status='requested'`
        return { requested: true }
      }
    }
    await grant(s, { buyer: u, item: key, version: v.version, days: v.days })
    if (v.kind === 'grupo') await s`update members set status='active' where room=${key} and uid=${u}`
    return { ok: true }
  }
  if (a === 'library') {
    return s`select a.item,a.ends,v.data->>'title' title,v.data->>'kind' kind,v.data->'items' items from access_now a join versions v on (v.id,v.version)=(a.item,a.version) where uid=${u} order by a.starts desc`
  }
  if (['lesson', 'plan', 'progress', 'repeat'].includes(a)) {
    const key = id(p.id),
      right = await access(s, u, key)
    check(right, 'Revisa tu vigencia en Mis compras')
    const [e] = await s`select * from enrollment where uid=${u} and item=${key} for update`
    check(e)
    if (a === 'lesson') {
      await s`update enrollment set updated=now(),started_at=coalesce(started_at,now()) where uid=${u} and item=${key}`
      const progress = await s`select * from progress where uid=${u} and item=${key} and cycle=${e.cycle}`
      return { data: right.data, ends: right.ends, progress, e }
    }
    check(p.cycle === e.cycle, 'Se inició otro ciclo. Actualiza la rutina', 409)
    if (a === 'plan') {
      if (p.pinned) await s`update enrollment set pinned=false where uid=${u} and pinned`
      check(
        /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(p.time) &&
          Array.isArray(p.days) &&
          p.days.every((x) => Number.isInteger(x) && x >= 0 && x <= 6),
        'Revisa el horario',
        422,
      )
      await s`update enrollment set pinned=${!!p.pinned},paused=${!!p.paused},schedule=${s.json({ days: p.days, time: p.time, remind: !!p.remind })} where uid=${u} and item=${key}`
      return { ok: true }
    }
    if (a === 'repeat') {
      await s`update enrollment set cycle=cycle+1,updated=now() where uid=${u} and item=${key}`
      return { ok: true }
    }
    const activity = id(p.activity)
    check(right.data.lessons.some((l) => l.id === activity))
    const [old] =
      await s`select * from progress where uid=${u} and item=${key} and cycle=${e.cycle} and activity=${activity}`
    check((old?.rev || 0) === p.rev, 'Hay cambios en otro dispositivo. Revisa el avance', 409)
    const done = typeof p.done === 'boolean' ? p.done : !!old?.done,
      linked = typeof p.linked === 'boolean' ? p.linked : !!old?.linked
    const [r] =
      await s`insert into progress(uid,item,cycle,activity,done,linked,seconds) values(${u},${key},${e.cycle},${activity},${done},${linked},${num(p.seconds ?? old?.seconds ?? 0, 0, 86400)})
      on conflict(uid,item,cycle,activity) do update set done=excluded.done,linked=excluded.linked,seconds=excluded.seconds,rev=progress.rev+1,updated=now() returning rev`
    if (done && !old?.done)
      await s`insert into scores select t.event,t.uid,${activity},${e.cycle},current_date from participation t join events v on v.id=t.event join members m on m.room=v.room and t.uid=m.uid where m.status='active' and v.kind='challenge' and v.routine=${key} and t.uid=${u} and current_date between first_day and last_day on conflict do nothing`
    if (!done)
      await s`delete from scores where uid=${u} and cycle=${e.cycle} and activity=${activity} and event in(select id from events where routine=${key})`
    await s`update enrollment set updated=now() where uid=${u} and item=${key}`
    return r
  }
}
