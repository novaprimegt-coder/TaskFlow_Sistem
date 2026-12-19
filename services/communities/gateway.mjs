// Private sidecar, behind a TLS reverse proxy. Never serve this directory as static content.
import { createServer } from 'node:http'
import { createCipheriv, createDecipheriv, randomBytes, randomInt, timingSafeEqual, createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { mkdir, writeFile, readFile, rm, mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { check, id, str } from './common.mjs'
function command(name, args, input) {
  return new Promise((ok, fail) => {
    const child = spawn(name, args, { stdio: ['pipe', 'ignore', 'ignore'], timeout: 11000 })
    child.on('error', fail)
    child.on('close', (code) => (code === 0 ? ok() : fail(Error('Unavailable'))))
    child.stdin.on('error', fail)
    child.stdin.end(input)
  })
}
const digest = (v) => createHash('sha256').update(v).digest()
const mimes = ['image/jpeg', 'image/png', 'video/mp4', 'audio/mpeg']
export function createGateway({ secret, storage, assetKey, send = deliver, scan = inspect }) {
  check(secret.length >= 32 && assetKey.length === 32 && storage.startsWith('/'))
  const codes = new Map()
  async function action(path, p) {
    if (path.startsWith('/factor/')) {
      const k = id(p.id),
        to = str(p.subject, 240)
      check(/^[\w.+-]+@[\w.-]+\.[a-z]{2,30}$/i.test(to))
      if (path === '/factor/send') {
        const code = String(randomInt(10000000, 100000000))
        const info = p.details
        check(['bank', 'verifyBank', 'inspect', 'transfer', 'payout'].includes(info.op))
        const names = {
          bank: 'Cambio o alta bancaria',
          verifyBank: 'Revisión bancaria',
          inspect: 'Consulta privada',
          transfer: 'Desembolso',
          payout: 'Retiro',
        }
        const data = [
          names[info.op],
          info.amount ? 'Q' + (Number(info.amount) / 100).toFixed(2) : '',
          info.last4 ? 'Destino terminado en ' + String(info.last4).slice(-4) : '',
          info.ref || '',
          info.state || '',
        ]
          .join(' · ')
          .replace(/[\r\n]/g, ' ')
        for (const [k, v] of codes) if (v.until < Date.now()) codes.delete(k)
        check(!codes.has(k))
        await send(to, data, code)
        codes.set(k, { to, hash: digest(code), until: Date.now() + 180000, tries: 0 })
        return { ok: true }
      }
      if (path === '/factor/verify') {
        const entry = codes.get(k)
        const verified =
          !!entry &&
          entry.until > Date.now() &&
          entry.to === to &&
          ++entry.tries <= 5 &&
          timingSafeEqual(entry.hash, digest(str(p.code, 32)))
        if (verified || entry?.tries >= 5) codes.delete(k)
        return { verified }
      }
    }
    if (path === '/assets/scan') {
      const key = id(p.key),
        mime = p.mime,
        data = Buffer.from(p.file, 'base64')
      check(mimes.includes(mime) && data.length <= 12582912 && data.length > 32)
      await scan(data, mime)
      await mkdir(storage, { recursive: true, mode: 0o700 })
      const iv = randomBytes(12),
        cipher = createCipheriv('aes-256-gcm', assetKey, iv)
      cipher.setAAD(Buffer.from(key))
      const encrypted = Buffer.concat([cipher.update(data), cipher.final()])
      await writeFile(join(storage, key), Buffer.concat([iv, cipher.getAuthTag(), encrypted]), {
        mode: 0o600,
        flag: 'wx',
      })
      return { key, clean: true, mime }
    }
    if (path === '/assets/read') {
      const key = id(p.key),
        buf = await readFile(join(storage, key))
      const dec = createDecipheriv('aes-256-gcm', assetKey, buf.subarray(0, 12))
      dec.setAAD(Buffer.from(key))
      dec.setAuthTag(buf.subarray(12, 28))
      return Buffer.concat([dec.update(buf.subarray(28)), dec.final()])
    }
    check(false)
  }
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    try {
      check(
        req.method === 'POST' &&
          timingSafeEqual(digest(req.headers.authorization || ''), digest('Bearer ' + secret)),
      )
      const chunks = []
      let bytes = 0
      for await (const part of req) {
        bytes += part.length
        check(bytes < 17 * 1024 ** 2)
        chunks.push(part)
      }
      const value = await action(req.url, JSON.parse(Buffer.concat(chunks).toString()))
      res.setHeader('Content-Type', Buffer.isBuffer(value) ? 'application/octet-stream' : 'application/json')
      res.end(Buffer.isBuffer(value) ? value : JSON.stringify(value))
    } catch {
      res.writeHead(403).end('{}')
    }
  })
}
async function deliver(to, details, code) {
  // The destination is from trusted enrollment only. A separate mail factor must be authorized by operations.
  await command(
    '/usr/sbin/sendmail',
    ['-i', '--', to],
    `To: ${to}\nSubject: TaskFlow | Verifica tu solicitud\nContent-Type: text/plain; charset=UTF-8\n\n${details}\nCódigo de un solo uso: ${code}. Vence en 3 minutos. No lo compartas. Si no reconoces la operación, contacta a soporte.\n`,
  )
}
async function inspect(data, mime) {
  const dir = await mkdtemp(join(tmpdir(), 'gt-'))
  const path = join(dir, 'incoming')
  try {
    await writeFile(path, data, { mode: 0o600, flag: 'wx' })
    await command('/usr/bin/clamdscan', ['--fdpass', '--no-summary', path])
    await command('/usr/bin/ffmpeg', [
      '-nostdin',
      '-protocol_whitelist',
      'file',
      '-format_whitelist',
      { 'video/mp4': 'mov', 'audio/mpeg': 'mp3', 'image/jpeg': 'jpeg_pipe', 'image/png': 'png_pipe' }[mime],
      '-xerror',
      '-v',
      'error',
      '-threads',
      '1',
      '-i',
      path,
      '-f',
      'null',
      '-',
    ])
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { TF_GT_GATEWAY_TOKEN: secret, TF_GT_STORAGE: storage, TF_GT_ASSET_KEY } = process.env
  createGateway({ secret, storage, assetKey: Buffer.from(TF_GT_ASSET_KEY, 'base64') }).listen(8184, '127.0.0.1')
}
