import { check, id, str, num, access, grant } from './common.mjs'
export async function member(s, u, key) {
  const [m] = await s`select m.*,o.creator,o.official,o.title,v.data from members m join offers o on o.id=m.room
    left join access_now a on a.item=m.room and a.uid=m.uid
    join versions v on v.id=o.id and v.version=coalesce(a.version,o.version)
    where m.uid=${u} and room=${key} and status='active' and (m.uid=o.creator or a.item is not null)`
  check(m, 'Necesitas una membresía vigente')
  const [custom] = await s`select * from room_settings where room=${key}`
  if (custom) m.data = { ...m.data, rules: custom.rules, locked: custom.locked }
  return m
}
export async function groups(c) {
  const { s, u, p, a, gt, cfg, staff, notify } = c
  if (a === 'readNotice') {
    await s`update outbox set read_at=coalesce(read_at,now()) where uid=${u} and id=${id(p.id)}`
    return { ok: true }
  }
  if (a === 'notices') return s`select * from outbox where uid=${u} order by created desc limit 100`
  if (a === 'block') {
    if (p.undo) await s`delete from blocks where uid=${u} and other=${str(p.target)}`
    else await s`insert into blocks values(${u},${str(p.target)}) on conflict do nothing`
    return { ok: true }
  }
  if (a === 'report') {
    check(['message', 'user', 'product', 'payment', 'support'].includes(p.kind))
    let evidence = null
    if (p.kind === 'message') {
      const [msg] = await s`select * from messages where id=${id(p.target)}`
      check(msg)
      await member(s, u, msg.room)
      evidence = s.json(msg)
    }
    const [r] =
      await s`insert into reports(uid,kind,target,reason,evidence) values(${u},${p.kind},${str(p.target)},${str(p.reason, 1000)},${evidence}) returning id`
    return r
  }
  if (a === 'reports') {
    if (p.review) staff('support')
    return s`select id,kind,reason,target,resolution,appeal,assignee from reports where uid=${u} or ${!!p.review} order by created desc`
  }
  if (a === 'review') {
    staff('support')
    const [r] = await s`select * from reports where id=${id(p.id)} and uid<>${u}`
    check(r)
    if (p.resolution) {
      await s`update reports set assignee=${u},resolution=${str(p.resolution, 1000)} where id=${r.id}`
      await notify(r.uid, 'resolution', r.id, 'Tu reporte tiene una respuesta')
    }
    return { evidence: r.evidence }
  }
  if (a === 'appeal') {
    check(
      (
        await s`update reports set appeal=${str(p.reason, 1000)} where uid=${u} and id=${id(p.id)} and resolution is not null and appeal is null`
      ).count,
    )
    return { ok: true }
  }
  if (a === 'groups') {
    return {
      groups:
        await s`select o.id,o.title,o.official,m.role,m.status,m.muted from members m join offers o on o.id=m.room left join access_now r on r.item=o.id and r.uid=m.uid where m.uid=${u} and (m.status='approved' or ((r.item is not null or o.creator=${u}) and m.status in ('active','left'))) order by o.title`,
      invites:
        await s`select i.id,i.room,o.title from invites i join offers o on o.id=i.room where i.target=${u} and accepted is null and expires>now() and o.published`,
    }
  }
  if (a === 'rejoin') {
    check(await access(s, u, id(p.id)))
    await s`update members set status='active' where room=${p.id} and uid=${u} and status='left'`
    return { ok: true }
  }
  if (
    ![
      'group',
      'settings',
      'invite',
      'role',
      'leave',
      'mute',
      'chat',
      'send',
      'pin',
      'hide',
      'like',
      'event',
      'participate',
      'ranking',
    ].includes(a)
  )
    return
  const k = id(p.id),
    m = await member(s, u, k)
  const admin = ['owner', 'admin'].includes(m.role),
    mod = admin || m.role === 'moderator'
  if (a === 'group') {
    const events =
      await s`select e.*,t.show_score,t.answer,(select count(*)::int from scores j where j.event=e.id and uid=${u}) score,
      (select count(*)::int from participation x where x.event=e.id and x.answer='Sí') yes,
      (select count(*)::int from participation x where x.event=e.id and x.answer='No') no
      from events e left join participation t on t.event=e.id and t.uid=${u} where room=${k} order by first_day desc`
    const members =
      await s`select m.uid,p.handle,m.role,m.restricted,m.status from members m join people p using(uid) where m.room=${k} and ((m.status='active' and (m.role='owner' or exists(select 1 from access_now r where r.uid=m.uid and r.item=m.room))) or (m.status='requested' and ${admin})) and not exists(select 1 from blocks where uid=${u} and other=m.uid) order by p.handle`
    return {
      title: m.title,
      official: m.official,
      items: m.data.items,
      rules: m.data.rules,
      locked: m.data.locked,
      role: m.role,
      admin,
      mod,
      restricted: m.restricted,
      muted: m.muted,
      events,
      members,
    }
  }
  if (a === 'settings') {
    check(admin)
    await s`insert into room_settings values(${k},${str(p.rules, 1000, 0)},${!!p.locked}) on conflict(room) do update set rules=excluded.rules,locked=excluded.locked`
    return { ok: true }
  }
  if (a === 'invite') {
    check(gt && cfg.communities && admin)
    const [target] = p.handle ? await s`select uid from local_users where handle=${str(p.handle)}` : []
    check(!p.handle || target, 'Usuario no disponible', 404)
    const [r] =
      await s`insert into invites(room,target,expires) values(${k},${target?.uid || null},now()+interval '48 hours') returning id`
    return r
  }
  if (a === 'role') {
    const [target] = await s`select * from members where room=${k} and uid=${str(p.target)} for update`
    check(target && mod && target.role !== 'owner' && target.uid !== u)
    if (p.role === 'approved') {
      check(admin && target.status === 'requested' && !m.data.price)
      await s`update members set status='approved' where room=${k} and uid=${target.uid}`
      await notify(target.uid, 'approved', k, 'Solicitud aceptada · ' + m.title)
    } else if (p.role === 'restrict' || p.role === 'allow') {
      check(target.role === 'member' || m.role === 'owner')
      await s`insert into moderation(room,actor,target,reason,decision) values(${k},${u},${p.target},${str(p.reason, 500)},${p.role})`
      await s`update members set restricted=${p.role === 'restrict'} where room=${k} and uid=${target.uid}`
    } else {
      check(m.role === 'owner' && ['admin', 'member', 'moderator'].includes(p.role) && target.status === 'active')
      await s`update members set role=${p.role} where room=${k} and uid=${target.uid}`
    }
    return { ok: true }
  }
  if (a === 'leave' || a === 'mute') {
    if (a === 'leave') {
      check(m.role !== 'owner')
      await s`update members set status='left',role='member' where room=${k} and uid=${u}`
      await s`update participation set show_score=false where uid=${u} and event in(select id from events where room=${k})`
    } else await s`update members set muted=${!!p.muted} where room=${k} and uid=${u}`
    return { ok: true }
  }
  if (a === 'chat') {
    check(!m.restricted)
    return s`select t.id,t.body,t.uid,t.file,t.pinned,t.reply,t.created,b.handle,(select count(*)::int from reactions where msg=t.id) likes,
      exists(select 1 from reactions where msg=t.id and uid=${u}) liked from messages t join people b using(uid)
      where room=${k} and not hidden and not exists(select 1 from blocks where (uid=${u} and other=t.uid) or (other=${u} and uid=t.uid))
      and (${!p.before} or (t.pinned,t.created,t.id)<(select pinned,created,id from messages where room=${k} and id=${p.before ? id(p.before) : null}))
      order by pinned desc,created desc,t.id desc limit 25`
  }
  if (a === 'send') {
    check(cfg.communities && !m.restricted && (!m.data.locked || mod))
    const text = str(p.body || '', 2000, p.file ? 0 : 1)
    const [rate] =
      await s`select count(*)::int sent,bool_or(body=${text} and room=${k} and created>now()-interval '8 seconds') repeat from messages where uid=${u} and created>now()-interval '1 minute'`
    check(rate.sent < 20 && !rate.repeat, 'Espera antes de repetir el mensaje', 429)
    if (p.file)
      check(
        (await s`select 1 from assets where owner=${u} and id=${id(p.file)} and checked and purpose='chat'`)
          .length,
      )
    if (p.reply)
      check((await s`select 1 from messages where id=${id(p.reply)} and room=${k} and not hidden`).length)
    const [r] =
      await s`insert into messages(room,uid,body,file,reply) values(${k},${u},${text},${p.file || null},${p.reply || null}) returning id`
    await s`insert into outbox(uid,topic,ref,body) select t.uid,'chat',${k + ':' + r.id}::text,${m.title} from members t where t.room=${k} and t.uid<>${u} and not muted and not restricted and status='active' and (t.uid=${m.creator} or exists(select 1 from access_now where uid=t.uid and item=t.room)) and not exists(select 1 from blocks where (uid=t.uid and other=${u}) or (other=t.uid and uid=${u}))`
    return r
  }
  if (['pin', 'like', 'hide'].includes(a)) {
    const msg = id(p.message)
    check(!m.restricted && (await s`select 1 from messages where id=${msg} and room=${k} and not hidden`).length)
    if (a === 'like') {
      if (p.undo) await s`delete from reactions where uid=${u} and msg=${msg}`
      else await s`insert into reactions values(${msg},${u}) on conflict do nothing`
    } else {
      check(mod)
      if (a === 'hide')
        await s`insert into moderation(room,actor,target,reason,decision) values(${k},${u},${msg},${str(p.reason, 500)},'hide')`
      await s`update messages set pinned=${a === 'pin' && !p.undo},hidden=${a === 'hide'} where id=${msg}`
    }
    return { ok: true }
  }
  if (a === 'event') {
    check(admin && ['challenge', 'event', 'poll', 'notice', 'test'].includes(p.kind) && p.start <= p.end)
    const challenge = p.kind === 'challenge'
    if (challenge) check(m.data.items.some((i) => i.id === p.routine && ['rutina', 'curso'].includes(i.kind)))
    const [r] =
      await s`insert into events(room,kind,title,first_day,last_day,goal,routine,method,promotable) values(${k},${p.kind},${str(p.title)},${str(p.start)},${str(p.end)},${challenge ? num(p.goal) : null},${challenge ? p.routine : null},${challenge ? 'Actividades únicas completadas' : null},${challenge && p.promote === true && m.role === 'owner'}) returning id`
    return r
  }
  const event = id(p.event)
  const [e] = await s`select * from events where room=${k} and id=${event}`
  check(e)
  if (a === 'participate') {
    check(!p.answer || ['Sí', 'No'].includes(p.answer))
    await s`insert into participation values(${event},${u},${p.show === true},${p.answer || null}) on conflict(event,uid) do update set show_score=excluded.show_score,answer=excluded.answer`
    return { ok: true }
  }
  return s`select p.handle,count(*)::int score from scores j join participation t using(event,uid) join people p using(uid) where event=${event} and show_score group by p.handle order by score desc limit 50`
}
