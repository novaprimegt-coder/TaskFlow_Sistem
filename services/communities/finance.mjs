import { check, num, id, str, split, lock, available, access, offer, grant } from './common.mjs'

export async function finance(c) {
  const { s, u, p, a, me, gt, cfg, ops, staff, mfa, notify } = c
  const move = async (who, ref, kind, src, dst, cents) => {
    if (cents)
      await s`insert into ledger(uid,ref,kind,src,dst,amount) values(${who},${ref},${kind},${src},${dst},${cents})`
  }
  const issue = async (ref, amount, cause, owner, action) => {
    await s`insert into differences(ref,amount,cause,owner,action) values(${ref},${amount},${cause},${owner},${action})`
    return { review: true }
  }
  if (a === 'order') {
    check(
      gt && cfg.sales && cfg.communities && cfg.terms && cfg.support && cfg.release_days != null,
      'Ventas en pausa',
    )
    const v = await offer(s, id(p.id))
    check(
      v.kind !== 'grupo' && v.sellable &&
        v.price > 0 &&
        v.creator !== u &&
        v.price === p.price &&
        v.version === p.version &&
        p.terms === (v.mode === 'life' ? cfg.lifetime_terms : cfg.terms),
      'La oferta cambió. Revisa su ficha',
      409,
    )
    check(
      me.channel === cfg.channel && (cfg.channel === 'direct' ? !!cfg.receiver : !!ops[cfg.channel]),
      'Canal no habilitado',
    )
    const [prev] =
      await s`select id,state from orders where buyer=${u} and item=${v.id} and state in ('pending','checking','review')`
    if (prev) return prev
    if (await access(s, u, v.id))
      check(['month', 'year'].includes(v.mode) && p.renew === true, 'Ya tienes acceso', 409)
    else if (v.kind === 'colección')
      check(
        (
          await s`select 1 from bundle b where id=${v.id} and version=${v.version} and not exists(select 1 from access_now where uid=${u} and item=b.child)`
        ).length,
        'Ya tienes la colección',
        409,
      )
    const receipt = {
      title: v.title,
      kind: v.kind,
      seller: v.seller,
      price: v.price,
      currency: 'GTQ',
      days: v.days,
      mode: v.mode,
      items: v.summary.items,
      receiver: cfg.channel === 'direct' ? cfg.receiver : null,
      terms: p.terms,
      support: cfg.support,
      releaseDays: cfg.release_days,
    }
    const [o] =
      await s`insert into orders(buyer,creator,item,version,price,channel,receipt,state) values(${u},${v.creator},${v.id},${v.version},${v.price},${cfg.channel},${s.json(receipt)},'pending') returning id,state`
    return o
  }
  if (a === 'purchases' || a === 'receipt') {
    const list =
      await s`select o.id,o.item,o.version,o.price,o.channel,o.receipt,o.state,o.created,o.confirmed,o.refunded,o.disputed,o.cancelled,r.ends,r.revoked,
      exists(select 1 from access_now n where n.uid=o.buyer and n.item=o.item) active
      from orders o left join grants g on g.sale=o.id left join rights r on r.source=g.id and r.item=o.item where buyer=${u} and (${a === 'purchases'} or o.id=${a === 'receipt' ? id(p.id) : null}) order by o.created desc`
    if (a === 'receipt') {
      check(list.length)
      const adjustments = await s`select external_id,amount,at from adjustments where order_id=${p.id} order by at`
      return { ...list[0], adjustments }
    }
    return list
  }
  if (a === 'sent' || a === 'cancel') {
    const [o] = await s`select * from orders where id=${id(p.id)} and buyer=${u} for update`
    check(o)
    if (a === 'sent' && o.state === 'pending' && o.channel === 'direct')
      await s`update orders set state='checking' where id=${o.id}`
    else if (a === 'cancel' && o.state === 'pending') await s`update orders set state='cancelled' where id=${o.id}`
    else if (a === 'cancel' && o.state === 'confirmed') await s`update orders set cancelled=true where id=${o.id}`
    return { id: o.id }
  }
  if (a === 'confirm' || a === 'rejectPayment') {
    if (!c.provider) staff('finance')
    const [o] = await s`select * from orders where id=${id(p.id)} for update`
    check(o && o.buyer !== u && o.creator !== u)
    if (a === 'rejectPayment') {
      check(!c.provider && ['pending', 'review', 'checking'].includes(o.state))
      await s`update orders set state='failed' where id=${o.id}`
      await notify(o.buyer, 'failed', o.id, str(p.reason))
      return { ok: true }
    }
    const x = str(p.external),
      event = str(p.event || x),
      time = new Date(p.date)
    await lock(s, 'payment:' + o.channel + ':' + x)
    const [prior] =
      await s`select * from payments where channel=${o.channel} and (external_id=${x} or event_id=${event})`
    const valid =
      p.amount === o.price &&
      p.currency === 'GTQ' &&
      p.reference === o.id &&
      time >= o.created &&
      time.getTime() <= Date.now() + 1000 &&
      (o.channel === 'direct'
        ? !c.provider && p.receiver === o.receipt.receiver
        : c.provider === o.channel && p.buyer === o.buyer)
    if (valid && prior?.order_id === o.id && prior.external_id === x) return { id: o.id, duplicate: true }
    if (!valid || prior || !['checking', 'pending', 'review'].includes(o.state)) {
      if (['pending', 'checking'].includes(o.state)) await s`update orders set state='review' where id=${o.id}`
      return issue(
        o.id,
        o.price,
        'Diferencia en la confirmación',
        u,
        'Cotejar el abono único, la referencia, la fecha y el destinatario',
      )
    }
    await lock(s, 'wallet:' + o.creator)
    await s`insert into payments values(${o.channel},${x},${event},${o.id},${o.price},${time})`
    await s`update orders set state='confirmed',confirmed=now(),release_at=now()+make_interval(days=>${o.receipt.releaseDays}) where id=${o.id}`
    await move(o.creator, o.id, 'sale', 'clearing', 'pending', o.price)
    await grant(s, { ...o, days: o.receipt.days }, o.id)
    if (cfg.attribution_hours)
      await s`insert into attribution select ${o.id},token from clicks where uid=${o.buyer} and item=${o.item} and version=${o.version} and opened<=${o.created} and opened>=now()-make_interval(hours=>${cfg.attribution_hours}) order by opened desc limit 1`
    await notify(o.buyer, 'confirmed', o.id, 'Compra confirmada · ' + o.receipt.title)
    await notify(o.creator, 'sale', o.id, 'Venta confirmada · ' + o.receipt.title)
    return { id: o.id, fee: 0, net: o.price }
  }
  if (['refund', 'hold', 'resolve', 'release'].includes(a)) {
    staff('finance')
    const [o] = await s`select *,release_at<=now() due from orders where id=${id(p.id)} for update`
    check(o && o.creator !== u && o.buyer !== u && o.state === 'confirmed', 'Venta no disponible', 409)
    await lock(s, 'wallet:' + o.creator)
    const base = o.price - o.refunded,
      bucket = o.released ? 'available' : 'pending'
    async function freeze() {
      if (o.released && (await available(s, o.creator)) < 0) {
        await s`update payouts set state='held' where uid=${o.creator} and state in ('reserved','assigned')`
        await issue(
          o.id,
          Math.abs(await available(s, o.creator)),
          'Fondos reservados o pagados',
          u,
          'Revisar reservas y recuperar solo según contrato',
        )
      }
    }
    if (a === 'release') {
      check(o.due && !o.released && !o.disputed, 'Aún no se puede liberar', 409)
      await move(o.creator, o.id, a, 'pending', 'available', base)
      await s`update orders set released=true where id=${o.id}`
    } else if (a === 'hold' || a === 'resolve') {
      const hold = a === 'hold'
      check(hold !== o.disputed, 'Estado de disputa incorrecto', 409)
      await move(o.creator, o.id, a + ':' + p.key, hold ? bucket : 'dispute', hold ? 'dispute' : bucket, base)
      await s`update orders set disputed=${hold} where id=${o.id}`
      await freeze()
    } else {
      const amount = num(p.amount, 1, base),
        external = str(p.external)
      const k = 'refund:' + external
      await s`insert into adjustments values(${external},${o.id},${amount},${str(p.reason)},now())`
      await move(o.creator, o.id, k, o.disputed ? 'dispute' : bucket, 'clearing', amount)
      await s`update orders set refunded=refunded+${amount},state=case when ${amount === base} then 'refunded' else state end,disputed=disputed and ${amount < base} where id=${o.id}`
      if (amount === base)
        await s`update rights set revoked=true where source in(select id from grants where sale=${o.id})`
      await freeze()
      const debt = Math.max(0, -(await available(s, o.creator)))
      if (debt) await move(o.creator, o.id, k, 'recovery', 'available', debt)
      await notify(o.buyer, 'refund', o.id + ':' + p.key, 'Devolución registrada · ' + o.receipt.title)
      return { fee: 0, net: amount }
    }
    return { ok: true }
  }
  if (a === 'wallet') {
    const sums = Object.fromEntries(
      (await s`select * from balances where uid=${u}`).map((x) => [x.account, Number(x.amount)]),
    )
    const [bank] =
      await s`select id,bank,kind,last4 from verification where uid=${u} and state='current' and sealed is not null and expires>now()`
    const rows =
      await s`select l.ref,l.kind,l.src,l.dst,l.amount,l.at,o.receipt->>'title' title,o.price,o.refunded,o.released,o.disputed from ledger l left join orders o on o.id=l.ref where l.uid=${u} order by seq desc`
    return {
      sums,
      bank,
      payDays: cfg.pay_weekdays,
      enabled: !!(gt && cfg.withdrawals && bank && me.identity_verified),
      rows,
      payouts:
        await s`select p.id,p.amount,p.fee,p.amount-p.fee net,p.state,p.created,p.reason,v.bank,v.last4,t.paid_at,right(t.reference,6) reference from payouts p join verification v on v.id=p.bank_id left join transfers t on t.id=p.id where p.uid=${u} order by p.created desc`,
    }
  }
  if (a === 'payout') {
    check(cfg.withdrawals && gt && me.identity_verified)
    await lock(s, 'wallet:' + u)
    const amount = num(p.amount, 60000)
    const { fee, net } = split(amount)
    const [bank] =
      await s`select id from verification where uid=${u} and state='current' and sealed is not null and expires>now() and id=${id(p.bank)} for share`
    check(bank, 'Verifica la cuenta de destino')
    check(amount <= (await available(s, u)), 'Saldo disponible insuficiente', 409)
    check(
      !(await s`select 1 from balances where uid=${u} and account='recovery' and amount<0`).length,
      'Saldo en revisión',
    )
    await mfa()
    const [r] =
      await s`insert into payouts(uid,bank_id,amount,fee,state) values(${u},${bank.id},${amount},${fee},'reserved') returning id,state`
    await move(u, r.id, 'reserve', 'available', 'reserved', amount)
    await notify(u, 'reserved', r.id, 'Solicitud reservada')
    return { ...r, amount, fee, net }
  }
  if (a === 'transfer') {
    staff('finance')
    const [r] = await s`select * from payouts where id=${id(p.id)} for update`
    check(r && r.uid !== u && r.state === p.expected, 'La solicitud cambió. Actualiza la lista', 409)
    const transitions = {
      reserved: ['assigned', 'rejected'],
      assigned: ['sending', 'rejected'],
      sending: ['uncertain', 'paid'],
      uncertain: ['paid', 'notSent'],
      held: ['rejected'],
      paid: ['returned'],
    }
    check(
      transitions[r.state]?.includes(p.state) && (!r.operator || r.operator === u),
      'Operación o responsable incorrecto',
      409,
    )
    await lock(s, 'wallet:' + r.uid)
    const net = r.amount - r.fee
    const bankAmount = ['sending', 'uncertain', 'paid', 'notSent', 'returned'].includes(p.state)
    check(p.amount === (bankAmount ? net : r.amount) && p.bank === r.bank_id, 'El importe o destino no coincide', 422)
    if (p.state === 'sending')
      check(
        cfg.withdrawals &&
          (await available(s, r.uid)) >= 0 &&
          (
            await s`select 1 from local_users m join verification v using(uid) where m.uid=${r.uid} and m.identity_verified and v.id=${r.bank_id} and v.state='current' and v.expires>now() and (select pay_weekdays is null or extract(dow from current_date)::int=any(pay_weekdays) from policy)`
          ).length,
        'Verifica el destino antes del envío',
      )
    if (p.state !== 'assigned') await mfa()
    if (p.state === 'paid') {
      const when = new Date(p.date)
      check(when >= r.created && when.getTime() <= Date.now() + 1000, 'Fecha incorrecta', 422)
      check(
        (await s`select 1 from assets where owner=${u} and id=${id(p.proof)} and checked and purpose='proof'`)
          .length,
        'Falta el comprobante privado',
      )
      await s`insert into transfers values(${r.id},${str(p.reference)},${when},${net},${str(p.proof)})`
      await move(r.uid, r.id, 'transfer', 'reserved', 'paid', net)
      await move(r.uid, r.id, 'withdrawalFee', 'reserved', 'commission', r.fee)
    } else if (['rejected', 'notSent', 'returned'].includes(p.state)) {
      str(p.reason)
      if (p.state !== 'rejected')
        await s`insert into adjustments(external_id,amount,reason) values(${str(p.proof)},${net},${r.id + ' ' + p.reason})`
      if (p.state === 'returned') {
        await s`update verification set state='old' where id=${r.bank_id}`
        await move(r.uid, r.id, 'returned', 'paid', 'available', net)
        await move(r.uid, r.id, 'feeReversal', 'commission', 'available', r.fee)
      } else await move(r.uid, r.id, p.state, 'reserved', 'available', r.amount)
      const [rec] = await s`select amount from balances where uid=${r.uid} and account='recovery'`
      if (rec?.amount < 0)
        await move(r.uid, r.id, 'offset', 'available', 'recovery', Math.min(r.amount, -Number(rec.amount)))
    }
    await s`update payouts set state=${p.state},operator=${u},updated=now(),reason=${p.reason || null} where id=${r.id}`
    await notify(r.uid, p.state, r.id, 'Retiro · ' + p.state)
    return { id: r.id, state: p.state }
  }
  if (a === 'operations') {
    staff('finance')
    return {
      payouts:
        await s`select p.*,p.amount-p.fee net,v.bank,v.last4 from payouts p join verification v on v.id=p.bank_id order by created desc`,
      sales:
        await s`select id,state,price,channel,disputed,refunded,released,created,release_at,release_at<=now() due from orders order by created desc`,
      differences: await s`select * from differences where resolved is null`,
    }
  }
  if (a === 'reconcile') {
    staff('finance')
    const day = str(p.day, 10)
    const [r] =
      await s`select (select coalesce(sum(amount),0) from payments where paid_at::date=${day}::date) gross,
      (select coalesce(sum(amount),0) from adjustments where order_id is not null and at::date=${day}::date) refunds,
      (select coalesce(sum(amount),0) from transfers where paid_at::date=${day}::date) paid,
      (select coalesce(sum(l.amount),0) from ledger l join payments t on t.order_id=l.ref where t.paid_at::date=${day}::date and kind='sale') split`
    await s`insert into settlements(day,operator,receipt_total,refund_total,payout_total,external_fees,fx_difference) values(${day},${u},${p.gross},${p.refunds},${p.paid},${num(p.fees ?? 0, 0)},${num(p.fx ?? 0, -1e9)})`
    for (const k of ['gross', 'refunds', 'paid', 'split']) {
      const diff = Number(r[k]) - num(k === 'split' ? Number(r.gross) : p[k], 0, Number.MAX_SAFE_INTEGER)
      if (diff) await issue(day, diff, k + ' · ' + str(p.cause), u, str(p.next))
    }
    return r
  }
  if (a === 'closeDifference') {
    staff('finance')
    check(
      (await s`update differences set resolved=${str(p.reason)} where id=${id(p.id)} and resolved is null`).count,
    )
    return { ok: true }
  }
}
