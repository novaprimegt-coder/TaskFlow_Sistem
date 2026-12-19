// Supabase Edge. Firebase is the only browser identity. Deploy with built-in Supabase JWT check off.
import postgres from 'npm:postgres@3.4.7'
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@6.1.0'
import { workspace, permit, saveAvailability } from './accounts.mjs'
import { service } from './core.mjs'
import { check } from './common.mjs'
import { openFreeProfile } from './region.mjs'
const env = (key: string) => Deno.env.get('TF_GT_' + key) || ''
const connection = env('DATABASE_URL') || Deno.env.get('SUPABASE_DB_URL')
if (!connection) throw Error('Missing database connection')
const db = postgres(connection, { max: 1, prepare: false, ssl: 'verify-full', idle_timeout: 15, connect_timeout: 6 })
const keys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
)
const origin = 'https://novaprimegt-coder.github.io'
const cors = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Headers': 'authorization,content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  Vary: 'Origin',
}
const enc = new TextEncoder()
const b64 = (v: Uint8Array) => btoa(String.fromCharCode(...v))
const bytes = (s: string) => Uint8Array.from(atob(s), (v) => v.charCodeAt(0))
async function aes() {
  check(env('VAULT_KEY') && bytes(env('VAULT_KEY')).length === 32, 'Bóveda pendiente de configuración', 503)
  return crypto.subtle.importKey('raw', bytes(env('VAULT_KEY')), 'AES-GCM', false, ['encrypt', 'decrypt'])
}
async function gateway(route: string, body: unknown) {
  check(
    env('GATEWAY').startsWith('https://') && env('GATEWAY_TOKEN'),
    'Servicio privado pendiente de configuración',
    503,
  )
  const r = await fetch(env('GATEWAY') + '/' + route, {
    method: 'POST',
    headers: { authorization: 'Bearer ' + env('GATEWAY_TOKEN'), 'Content-Type': 'application/json' },
    redirect: 'error',
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  })
  check(r.ok, 'Servicio de verificación no disponible', 503)
  return r
}
import { paypalBusiness } from './business.mjs'
const client = Deno.env.get('TF_PAYPAL_CLIENT_ID')
const secret = Deno.env.get('TF_PAYPAL_CLIENT_SECRET')
const api = service(db, {
  businessPay: /^P-[A-Z0-9]+$/.test(env('BUSINESS_PLAN')) && Deno.env.get('TF_PAYPAL_MODE') === 'live' && client && secret
    ? paypalBusiness(client, secret, env('BUSINESS_PLAN')) : null,
  privateMedia: env('GATEWAY').startsWith('https://') && !!env('GATEWAY_TOKEN'),
  async seal(uid: string, v: unknown) {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const box = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: enc.encode(uid) },
      await aes(),
      enc.encode(JSON.stringify(v)),
    )
    return b64(iv) + '.' + b64(new Uint8Array(box))
  },
  async unseal(uid: string, v: string) {
    const [iv, box] = v.split('.').map(bytes)
    const raw = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData: enc.encode(uid) },
      await aes(),
      box,
    )
    return JSON.parse(new TextDecoder().decode(raw))
  },
  async send(subject: string, id: string, details: unknown) {
    await gateway('factor/send', { subject, id, details, ttl: 180 })
  },
  async verify(subject: string, id: string, code: string) {
    return (await (await gateway('factor/verify', { subject, id, code })).json()).verified === true
  },
  async upload(key: string, purpose: string, file: string) {
    const content = bytes(file),
      head = [...content.slice(0, 16)].map((x) => x.toString(16).padStart(2, '0')).join('')
    const mime = head.startsWith('ffd8ff')
      ? 'image/jpeg'
      : head.startsWith('89504e470d0a1a0a')
        ? 'image/png'
        : head.startsWith('494433') || /^ff(fb|f3|f2)/.test(head)
          ? 'audio/mpeg'
          : head.slice(8, 16) === '66747970'
            ? 'video/mp4'
            : ''
    const bytesCount = content.length
    check(
      mime &&
        bytesCount > 32 &&
        bytesCount <= (purpose === 'lesson' ? 12582912 : 4194304) &&
        (!['cover', 'proof'].includes(purpose) || mime.startsWith('image/')) &&
        (purpose !== 'chat' || !mime.startsWith('video/')),
      'Formato o tamaño no admitido',
      422,
    )
    const result = await (await gateway('assets/scan', { key, purpose, mime, file })).json()
    check(result.clean === true && result.key === key && result.mime === mime, 'Archivo en revisión', 422)
    return { mime, bytes: bytesCount }
  },
  async read(file: { storage_key: string; mime: string }) {
    const r = await gateway('assets/read', { key: file.storage_key })
    return new Response(r.body, { headers: { ...cors, 'Content-Type': file.mime } })
  },
})
Deno.serve(async (req) => {
  const response = (x: unknown, status = 200) => Response.json(x, { status, headers: cors })
  if (req.headers.get('Origin') !== origin) return response({}, 403)
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (req.method === 'GET' && new URL(req.url).pathname.endsWith('/health')) {
    try {
      const [row] = await db`select 1 from tf_gt.policy where singleton
        and to_regprocedure('public.tf_gt_target(text,text,uuid,integer,text,uuid,text,text)') is not null`
      const [ready] = await db`select to_regclass('tf_gt.signup_profiles') is not null as installed`
      return response({ ok: !!row, signup: ready?.installed ? 1 : 0 }, row ? 200 : 503)
    } catch {
      return response({ ok: false }, 503)
    }
  }
  if (req.method !== 'POST' || !req.headers.get('content-type')?.startsWith('application/json'))
    return response({}, 405)
  try {
    const token = (req.headers.get('Authorization') || '').match(/^Bearer ([^\s]+)$/)?.[1]
    if (!token) return response({}, 401)
    const project = 'taskflow-b0ece'
    const claims = await jwtVerify(token, keys, {
      algorithms: ['RS256'],
      issuer: 'https://securetoken.google.com/' + project,
      audience: project,
      requiredClaims: ['exp', 'iat', 'auth_time', 'sub'],
    }).catch(() => null)
    const uid = claims?.payload.sub
    if (
      !uid ||
      !/^[A-Za-z0-9_-]{3,128}$/.test(uid) ||
      Number(claims?.payload.iat) > Date.now() / 1000 ||
      Number(claims?.payload.auth_time) > Date.now() / 1000
    )
      return response({}, 401)
    const reader = req.body?.getReader()
    if (!reader) return response({}, 400)
    const chunks: Uint8Array<ArrayBuffer>[] = []
    let size = 0
    for (;;) {
      const part = await reader.read()
      if (part.done) break
      size += part.value.length
      if (size > 17 * 1024 * 1024) {
        await reader.cancel()
        return response({}, 413)
      }
      chunks.push(new Uint8Array(part.value))
    }
    const { action, input } = JSON.parse(await new Blob(chunks).text())
    if (action !== 'upload' && size > 220000) return response({}, 413)
    check((claims?.payload.firebase as {sign_in_provider?:string}|undefined)?.sign_in_provider !== 'anonymous')
    if (action === 'account') {
      return response(await workspace(db, uid, input?.register, input?.setup))
    }
    if (action === 'availability') return response(await saveAvailability(db, uid, input))
    const [account] = await db`select kind from tf_gt.account_roles where uid=${uid}`
    check(account, 'Completa el registro de la cuenta')
    permit(account.kind, action, input || {})
    if (action === 'home' || action === 'promotions' || action === 'checkTarget') {
      await openFreeProfile(db, uid, claims?.payload, async () => {
        const path = 'projects/' + project + '/databases/(default)/documents/users/' + uid + '/profile/registrationV204'
        const r = await fetch('https://firestore.googleapis.com/v1/' + path + '?mask.fieldPaths=country&mask.fieldPaths=locationConsent', {
          headers: { Authorization: 'Bearer ' + token }, redirect: 'error', cache: 'no-store',
          signal: AbortSignal.timeout(3500),
        })
        if (!r.ok) return null
        const doc = await r.json()
        return doc.name === path ? doc.fields : null
      })
    }
    const result = await api(uid, action, input)
    return result instanceof Response ? result : response(result)
  } catch (e) {
    const err = e as { status?: number; message?: string }
    if (err.status && [400, 403, 404, 409, 422, 429, 503].includes(err.status))
      return response({ error: err.message }, err.status)
    return response({ error: 'No se pudo confirmar. Consulta el historial antes de reintentar.' }, 503)
  }
})
