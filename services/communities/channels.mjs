import { check, str, hash } from './common.mjs'
// Call only from an authenticated server. Never accept an amount, seller or success flag from a return URL.
export async function cardEvent(raw, headers, hook, lookup, order, confirm) {
  const msg = hook.verify(raw, headers)
  const tx = await lookup(msg)
  check(
    tx &&
      tx.id &&
      tx.order &&
      tx.state === 'paid' &&
      tx.currency === 'GTQ' &&
      tx.environment === hook.environment &&
      tx.merchant === hook.merchant,
    'Cobro sin verificar',
  )
  const o = await order(tx.order)
  check(o.channel === 'card' && o.id === tx.order && o.price === tx.amount && tx.buyer === o.buyer)
  return confirm({ ...tx, id: o.id, external: tx.id, event: str(headers['svix-id']), reference: o.id }, 'card')
}
export async function playPurchase({ token, uid, order, play, confirm }) {
  check(order.channel === 'play' && order.buyer === uid && play.packageName && play.sku)
  const p = await play.lookup(play.packageName, play.sku, str(token, 4096))
  check(
    p.packageName === play.packageName &&
      p.sku === play.sku &&
      p.account === (await hash(uid)) &&
      p.order === order.id,
  )
  if (p.state === 'PENDING') return { pending: true }
  check(p.state === 'PURCHASED' && p.currency === 'GTQ' && p.amount === order.price && p.quantity === 1)
  const external = await hash(token)
  const result = await confirm(
    {
      id: order.id,
      reference: order.id,
      buyer: uid,
      amount: p.amount,
      currency: 'GTQ',
      date: p.date,
      external,
      event: external,
    },
    'play',
  )
  if (!result.review && !p.acknowledged) await play.acknowledge(play.packageName, p.sku, token)
  return result
}
