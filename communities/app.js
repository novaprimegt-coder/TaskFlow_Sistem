;(() => {
  'use strict'
  if (window.TaskFlowCommunities) return
  const base = new URL('.', document.currentScript.src)
  const apiURL = 'https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/taskflow-communities'
  const current = () => (window.TaskFlowFirebase?.workspaceUser || window.TaskFlowFirebase?.getUser)?.()?.uid || ''
  const seller = () => window.TaskFlowFirebase?.workspaceKind?.()==='business' || home.business === true
  const exitSeller = () => window.TaskFlowFirebase?.logout?.()
  const uuid = () => crypto.randomUUID()
  const esc = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    )
  const Q = (n) =>
    new Intl.NumberFormat('es-GT', { style: 'currency', currency: 'GTQ' })
      .format((n || 0) / 100)
      .replace(/^GTQ\s*|^Q\s*/, 'Q')
  const money = (v) => {
    const t = String(v).trim()
    if (!/^\d{1,8}([.,]\d{1,2})?$/.test(t)) throw Error('Usa quetzales con un máximo de dos decimales')
    return Math.round(Number(t.replace(',', '.')) * 100)
  }
  const date = (t) =>
    t
      ? new Intl.DateTimeFormat('es-GT', { dateStyle: 'medium', timeZone: 'America/Guatemala' }).format(
          new Date(t),
        )
      : 'Sin vencimiento'
  const labels = {
    pending: 'En proceso',
    checking: 'Por verificar',
    review: 'Pago en revisión',
    confirmed: 'Confirmada',
    refunded: 'Reembolsada',
    failed: 'Fallida',
    cancelled: 'Cancelada',
    reserved: 'Reservado',
    assigned: 'En revisión',
    sending: 'En transferencia',
    uncertain: 'En conciliación',
    paid: 'Pagado',
    rejected: 'Rechazado',
    returned: 'Devuelto',
    notSent: 'Envío descartado',
    held: 'Retenido',
    once: 'Pago único',
    free: 'Gratis',
    month: 'Mensual',
    year: 'Anual',
    life: 'Vitalicia',
    sale: 'Venta',
    release: 'Liberación',
    reserve: 'Reserva',
    transfer: 'Transferencia',
    withdrawalFee: 'Comisión por retiro',
    feeReversal: 'Devolución de comisión',
    commission: 'Comisión',
    hold: 'Retención',
    resolve: 'Resolución',
    refund: 'Devolución',
    available: 'Disponible',
    dispute: 'En disputa',
    recovery: 'En revisión',
    clearing: 'Cobro',
    member: 'Participante',
    owner: 'Creador',
    admin: 'Administrador',
    moderator: 'Moderador',
  }
  const label = (s) => labels[s?.split(':')[0]] || s
  const symbols = {
    book: 'M12 6C8 3 5 4 2 5v14q6-2 10 1 4-3 10-1V5q-5-2-10 1v14',
    list: 'm2 7 2 2 4-5M11 7h11M2 17l2 2 4-5m3 3h11',
    layers: 'M12 3 2 8l10 5 10-5Z M2 12l10 5 10-5M2 16l10 5 10-5',
    people: 'M14 21v-3a6 6 0 0 0-12 0v3M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0m3-4q7 4 0 8m1 3q6 0 6 7',
    compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Zm-5.6-4.4-2.8 6-6 2.8 2.8-6 6-2.8Z',
    mail: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2Zm-1 2 8 6q1 1 2 0l8-6',
    create: 'M14 5H5q-2 0-2 2v12q0 2 2 2h12q2 0 2-2v-8m-9 3 1-4 8-8 3 3-8 8-4 1ZM17 4l3 3',
    wallet: 'M20 8H5a2.5 2.5 0 0 1 0-5h13v5M2.5 6v12A2 2 0 0 0 5 21h15V8m1 5h-5a2 2 0 0 0 0 4h5v-4Z',
    receipt: 'M5 21V3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2ZM9 10h6m-6 4h4',
    chat: 'M6 18H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-8l-5 4v-4ZM7 9h10M7 13h6',
    lock: 'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM7 10V8a5 5 0 0 1 10 0v2m-5 5v2',
    calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2-3v6m10-6v6M3 11h18M7 15h2m4 0h3m-9 3h2',
    search: 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-2 6 6 6',
    filters: 'M2 6h4m4 0h12M2 17h12m4 0h4M10 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm8 11a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 5 2.2c-1.3 1-2 1-2 2.8m0 3h.01',
    bell: 'M4 17h16l-2-4V9a6 6 0 1 0-12 0v4l-2 4Zm6 3q2 3 4 0M12 2v1',
    save: 'M6 3h12v18l-6-4-6 4V3Z',
    send: 'm2 3 20 9-20 9 4-9-4-9Zm4 9h16',
    play: 'm7 4 12 8-12 8V4Z',
    right: 'm9 6 6 6-6 6',
    back: 'm10 5-7 7 7 7M3 12h18',
    tick: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0m-14 0 3 3 6-7',
    circle: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    plus: 'M12 3v18M3 12h18',
    clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
    close: 'm6 6 12 12M18 6 6 18',
  }
  const icon = (k) =>
    `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[k]}"/></svg>`
  const emblem = (sym) => `<span class="emblem" data-symbol="${sym}" aria-hidden="true">${icon(sym)}</span>`
  const section = (name, count) =>
    `<h2 class="section">${esc(name)}${count == null ? '' : '<span>' + count + '</span>'}</h2>`
  const banner = (type, body) => card(`<div class="copy">${body}</div>`, 'hero art ' + type)
  const kindIcon = (kind) =>
    ({ grupo: 'people', curso: 'book', rutina: 'list', colección: 'layers' })[kind] || 'book'
  const empty = (sym, heading, copy, action = '') =>
    card(emblem(sym) + '<h3>' + esc(heading) + '</h3>' + hint(copy) + action, 'empty')
  const pair = (a, b) => `<div class="pair"><span>${a}</span><strong>${b}</strong></div>`
  const card = (s, cls = 'card') => `<section class="${cls}">${s}</section>`
  const title = (t) => `<h2>${esc(t)}</h2>`
  const hint = (t) => `<small>${esc(t)}</small>`
  const sellerLine = d => hint(d.seller) + (d.badge ?
    '<span class="bizBadge" title="Suscripción Business activa">✓ Business verificado</span>' : '')
  const formatPicker = value => '<fieldset class="formats"><legend>Tipo de contenido</legend>' +
    Object.entries({ curso:'Curso', rutina:'Rutina', colección:'Colección', grupo:'Comunidad' }).map(([key,text]) =>
      `<label><input type="radio" name="kind" value="${key}" ${value === key ? 'checked' : ''}><span>${icon(kindIcon(key))}${text}</span></label>`
    ).join('') + '</fieldset>'
  const input = (name, text, value = '', attr = '') =>
    `<label>${esc(text)}<input name="${name}" value="${esc(value)}" ${attr}></label>`
  const area = (name, text, value = '') =>
    `<label>${esc(text)}<textarea name="${name}">${esc(value)}</textarea></label>`
  const check = (name, text, value) =>
    `<label><input type="checkbox" name="${name}" ${value ? 'checked' : ''}>${esc(text)}</label>`
  const select = (name, text, values, value) =>
    `<label>${esc(text)}<select name="${name}">${Object.entries(values)
      .map(([k, v]) => `<option value="${esc(k)}" ${value === k ? 'selected' : ''}>${esc(v)}</option>`)
      .join('')}</select></label>`
  const workspaceStyle=document.createElement('style')
  workspaceStyle.textContent='html[data-tf-business] body > :not(tf-community-view,#tfEntryProgress,#tfEntryAdV56,#tfInteractionAdV57){display:none!important}html[data-tf-business] body{background:#061327!important}'
  document.head.append(workspaceStyle)
  const stylesheet = `<link rel="stylesheet" href="${new URL('styles.css?v=business1', base)}">`
  const brand = `<span class="brand" aria-hidden="true"><svg viewBox="0 0 24 26" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path fill="#090926" d="M12 1 22 7v12l-10 6L2 19V7Z"/><path d="M7 9h10M7 13h7M7 17h10"/></svg><b>TaskFlow</b></span>`
  const host = document.createElement('tf-community-view')
  const root = host.attachShadow({ mode: 'open' })
  root.innerHTML =
    stylesheet +
    `<dialog aria-labelledby="heading"><header><div><button aria-label="Volver" id="back">${icon('back')}</button><div class="heading">${brand}<h1 tabindex="-1" id="heading"></h1></div><button aria-label="Cerrar" id="close">${icon('close')}</button></div></header><main></main><aside role="status" id="note"></aside></dialog>`
  const $ = (sel) => root.querySelector(sel),
    all = (sel) => Array.from(root.querySelectorAll(sel)),
    val = (n) => ($('[name="' + n + '"]:checked') || $('[name="' + n + '"]'))?.value || '',
    on = (n) => !!$('[name="' + n + '"]')?.checked
  const dialog = $('dialog'),
    main = $('main')
  let uid = '',
    session = 0,
    home = {},
    stack = [],
    page = 0,
    seq = 0,
    lastFocus,
    oldOverflow,
    loading = false,
    flushing = false
  let urls = [],
    actions = new Map(),
    filter = {},
    reply = '',
    reminded = '',
    draft = null
  const note = (t) => {
    $('#note').textContent = t || ''
  }
  function button(html, fn, cls = '', extra = '') {
    const k = ++seq
    actions.set(k, fn)
    return `<button type="button" data-action="${k}" class="${cls}" ${extra}>${html}</button>`
  }
  const primary = (t, f) => button(esc(t), f, 'primary')
  const link = (t, f) => button(esc(t), f, 'link')
  function action(t, sym, fn, cls = 'primary') {
    return button(icon(sym) + '<span>' + esc(t) + '</span>', fn, cls)
  }
  function row(text, fn, sub = '', sym = 'book', attr = '') {
    return button(
      emblem(sym) + `<span class="grow"><strong>${esc(text)}</strong>${sub ? hint(sub) : ''}</span>` + icon('right'),
      fn, 'item', attr,
    )
  }
  const shortcut = (text, sub, sym, fn) =>
    row(text, fn, sub, sym, `aria-label="${esc(text)}"`)
  function tabs(names, i, fn, icons = [], badge = 0) {
    return '<nav class="tabs">' + names.map((x, j) => button(
      (icons[j] ? icon(icons[j]) : '') + '<span>' + esc(x) + '</span>' +
        (badge && j === 2 ? `<b class="counter" aria-hidden="true">${badge > 99 ? '99+' : badge}</b>` : ''),
      () => fn(j), '', `aria-pressed="${i === j}"`,
    )).join('') + '</nav>'
  }
  const searchBox = (text, value) =>
    `<label class="search">${icon('search')}<input name="search" type="search" enterkeyhint="search" placeholder="${esc(text)}" aria-label="${esc(text)}" value="${esc(value)}"></label>`
  async function perform(e) {
    const b = e.target.closest?.('button[data-action]')
    if (!b || b.disabled) return
    const fn = actions.get(+b.dataset.action)
    if (!fn) return
    b.disabled = true
    const epoch = session
    try {
      note('')
      await fn(b)
    } catch (err) {
      if (epoch === session) note(err.message || 'No se pudo completar la operación')
    } finally {
      b.disabled = false
    }
  }
  root.addEventListener('click', perform)
  async function api(action, input = {}, retry = true) {
    const who = uid,
      epoch = session
    if (!who || who !== current()) throw Error('Inicia sesión para continuar')
    const token = await (window.TaskFlowFirebase.workspaceToken || window.TaskFlowFirebase.getIdToken)(!retry)
    if (!token || current() !== who || session !== epoch) throw Error('Revisa tu sesión')
    let res
    try {
      res = await fetch(apiURL, {
        method: 'POST',
        credentials: 'omit',
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, input: { key: uuid(), ...input } }),
        signal: AbortSignal.timeout(action === 'upload' ? 28000 : 12500),
      })
    } catch {
      throw Object.assign(Error('Sin conexión. Vuelve a intentarlo.'), { network: true })
    }
    if (res.status === 401 && retry) return api(action, input, false)
    const result = action === 'media' && res.ok ? await res.blob() : await res.json().catch(() => null)
    if (who !== current() || session !== epoch) throw Error('La sesión cambió')
    if (!res.ok || !result)
      throw Object.assign(Error(result?.error || 'No se pudo confirmar. Revisa el historial.'), {
        network: res.status >= 500,
      })
    return result
  }
  function dispose() {
    urls.forEach(URL.revokeObjectURL)
    urls = []
    main.querySelectorAll('video,audio').forEach((x) => x.pause())
  }
  function close() {
    ++page
    stack = []
    dispose()
    main.replaceChildren()
    actions.clear()
    note('')
    reply = ''
    draft = null
    if (dialog.open) {
      dialog.close()
      document.documentElement.style.overflow = oldOverflow
      lastFocus?.focus?.({ preventScroll: true })
    }
  }
  async function render() {
    // No abrir el panel por encima del anuncio inicial si la red respondió tarde.
    if(seller()&&!dialog.open&&document.querySelector('#tfEntryAdV56[open]')){
      await new Promise(resolve=>document.addEventListener('taskflow:entry-ad-complete',resolve,{once:true}))
      if(!seller())return
    }
    const entry = stack.at(-1)
    if (!entry) return close()
    const currentPage = ++page
    const rootSeller = seller() && stack.length === 1
    for(const b of [$('#back'),$('#close')]) b.style.visibility = rootSeller ? 'hidden' : ''
    if (!dialog.open) {
      lastFocus = document.activeElement?.shadowRoot?.activeElement || document.activeElement
      $('#heading').textContent = ''
      oldOverflow = document.documentElement.style.overflow
      document.documentElement.style.overflow = 'hidden'
      dialog.showModal()
    }
    const prev = actions
    actions = new Map()
    note('')
    main.setAttribute('aria-busy', 'true')
    const slow = setTimeout(() => {
      if (currentPage === page) note('Cargando…')
    }, 350)
    try {
      const [heading, html, init] = await entry.fn(...entry.args)
      if (currentPage !== page) return
      dispose()
      note('')
      $('#heading').textContent = heading
      main.innerHTML = html
      $('#heading').focus({ preventScroll: true })
      init?.()
      dialog.scrollTop = entry.y || 0
    } catch (err) {
      if (currentPage !== page) return
      actions = prev
      if (!main.childElementCount) {
        $('#heading').textContent = 'TaskFlow'
        main.innerHTML = button('Reintentar', render) + (seller() ? button('Cerrar sesión',exitSeller) : link('Volver', back))
      } else if (stack.length > 1) stack.pop()
      note(err.message)
    } finally {
      clearTimeout(slow)
      if (currentPage === page) main.removeAttribute('aria-busy')
    }
  }
  function go(fn, ...args) {
    if (stack.length) stack.at(-1).y = dialog.scrollTop
    stack.push({ fn, args })
    return render()
  }
  function replace(fn, ...args) {
    stack.pop()
    return go(fn, ...args)
  }
  function replaceRoot() { stack=[]; return go(creator) }
  function back() {
    if(seller() && stack.length <= 1) return
    stack.pop()
    return render()
  }
  $('#back').onclick = back
  $('#close').onclick = () => seller() ? replaceRoot() : close()
  dialog.oncancel = (e) => {
    e.preventDefault()
    back()
  }
  function fallback(t) {
    return `<p class="sub">${esc(t)}</p>`
  }
  const expiry = (d) =>
    d.days
      ? 'Acceso por ' + d.days + (d.days === 1 ? ' día' : ' días')
      : d.mode === 'life'
        ? 'Vitalicia según condiciones'
        : 'Acceso sin vencimiento'
  function shelf(id, anchor, markup, append = false) {
    if (!anchor) return
    let box = document.getElementById(id)
    if (!markup) {
      box?.remove()
      return
    }
    if (!box) {
      box = document.createElement('tf-quick-access')
      box.id = id
      box.style.cssText =
        'display:block!important;grid-column:1/-1;width:100%;margin-block:.65rem;position:relative'
      const view = box.attachShadow({ mode: 'open' })
      view.innerHTML = stylesheet + '<div class="stack"></div>'
      view.addEventListener('click', async (e) => {
        const b = e.target.closest('button')
        if (!b) return
        const { to, item, activity } = b.dataset
        if (to === 'habit') {
          const h = home.habits.find((h) => h.item === item && h.activity === activity)
          if (!h) return
          b.disabled = true
          try {
            await updateProgress({ id: item, cycle: h.cycle, activity, rev: h.rev, done: !h.done })
            await refresh()
          } catch (e) {
            b.title = e.message
            b.append(' · ' + e.message)
          } finally {
            b.disabled = false
          }
          return
        }
        window.TaskFlowFirebase?.closeProfile?.()
        const fn = { practice, library, communities, creator, purchases, wallet, more }[to]
        if (fn) go(fn, ...(item ? [item] : []))
      })
      if (append) anchor.append(box)
      else anchor.before(box)
    }
    const view = box.shadowRoot.querySelector('div')
    if (box._html !== markup) {
      box._html = markup
      view.innerHTML = markup
    }
  }
  function mount() {
    if (!document.body) return
    if (!host.isConnected) document.body.append(host)
    if (seller()) return
    const allowed = uid && (home.enabled || home.history || home.routines?.length)
    const quick = (to, t, sym, sub = '') =>
      `<button class="item" data-to="${to}" aria-label="${t}">${emblem(sym)}<span class="grow"><strong>${t}</strong>${sub ? hint(sub) : ''}</span>${icon('right')}</button>`
    const active = home.routines?.filter((x) => x.day && !x.paused) || [],
      r = active[0]
    let tile = r
      ? `<button data-to="practice" data-item="${r.item}" class="hero resume"><span class="kicker">${icon('play')} Rutina de hoy</span><strong>${esc(r.title)}</strong>${pair(hint('Día ' + r.day + ' de ' + r.total), '<span class="aqua">Continuar ' + icon('right') + '</span>')}${r.activities ? '<progress aria-label="Avance de la rutina" max="' + r.activities + '" value="' + r.completed + '"></progress>' : ''}</button>`
      : ''
    const communityLink = quick('communities', 'Comunidades', 'people')
    const retry = uid && !allowed && (home.unavailable || (home.enabled === false && home.gt == null))
    tile += '<div class="hubs">' +
      (home.enabled ? quick('communities', 'Comunidades', 'people', 'Grupos y cursos') : '') +
      quick('library', 'Mis rutinas', 'layers',
        !active.length ? 'Ver biblioteca' : active.length + (active.length === 1 ? ' activa' : ' activas')) +
      '</div>' + quick('more', 'Mi cuenta y compras', 'wallet')
    shelf(
      'tfGtHome',
      document.getElementById('v32MandatoryMissions') || document.querySelector('.wrap')?.lastElementChild,
      allowed ? tile : retry ? communityLink : '',
    )
    shelf(
      'tfGtProfile',
      document.getElementById('tfProfileUserBox'),
      allowed
        ? (home.enabled ? communityLink : '') + quick('purchases', 'Mis compras', 'receipt')
        : retry ? communityLink : '',
      true,
    )
    const h = document.querySelector('#windowContainer.open #windowContent .v27-kind-chip.habits')
    if (h)
      shelf(
        'tfGtHabits',
        document.getElementById('windowContent')?.firstElementChild,
        allowed && home.habits.length
          ? section('Mis rutinas') +
              home.habits
                .map(
                  (x) =>
                    `<button data-to="habit" data-activity="${x.activity}" data-item="${x.item}" aria-pressed="${x.done}">${icon(x.done ? 'tick' : 'circle')}${esc(x.name)}</button>`,
                )
                .join('')
          : '',
      )
    else document.getElementById('tfGtHabits')?.remove()
  }
  async function refresh() {
    if (uid) {
      home = await api('home')
      mount()
    }
  }
  function queueKey() {
    return 'tf_gt_pending_v1:' + uid
  }
  const pending = () => {
    try {
      return JSON.parse(localStorage.getItem(queueKey()) || '[]')
    } catch {
      return []
    }
  }
  async function flush() {
    if (!uid || flushing) return
    flushing = true
    const epoch = session
    try {
      while (pending().length) {
        const first = pending()[0]
        try {
          await api('progress', first)
        } catch (e) {
          if (e.network) return
          if (epoch !== session) return
          note(e.message)
          if (e.message.includes('otro dispositivo')) {
            localStorage.setItem(
              queueKey(),
              JSON.stringify(pending().filter((x) => x.activity !== first.activity || x.id !== first.id)),
            )
            continue
          }
          return
        }
        if (epoch !== session) return
        localStorage.setItem(queueKey(), JSON.stringify(pending().filter((x) => x.key !== first.key)))
      }
    } finally {
      flushing = false
    }
  }
  async function updateProgress(p) {
    const sellerLine = d => hint(d.seller) + (d.badge ?
    '<span class="bizBadge" title="Suscripción Business activa">✓ Business verificado</span>' : '')
  const formatPicker = value => '<fieldset class="formats"><legend>Tipo de contenido</legend>' +
    Object.entries({ curso:'Curso', rutina:'Rutina', colección:'Colección', grupo:'Comunidad' }).map(([key,text]) =>
      `<label><input type="radio" name="kind" value="${key}" ${value === key ? 'checked' : ''}><span>${icon(kindIcon(key))}${text}</span></label>`
    ).join('') + '</fieldset>'
  const input = { key: uuid(), ...p }
    if (!pending().length)
      try {
        return await api('progress', input)
      } catch (e) {
        if (!e.network) throw e
      }
    localStorage.setItem(queueKey(), JSON.stringify([...pending(), input]))
    return { rev: p.rev + 1, offline: true }
  }
  async function library(tab = 0) {
    const data = tab === 2 ? await api('saves') : tab === 1 ? await api('library') : (await api('home')).routines
    const entries = data
      .map(
        (x) =>
          `<div data-search="${esc((x.title + ' ' + (x.name || '')).toLowerCase())}">${row(x.title, () => (tab === 2 && !x.owned ? go(detail, x.item) : openItem(x.item, x.kind || 'rutina', x.items)), tab === 2 ? x.name : tab === 1 ? label(x.kind) : (x.pinned ? 'Fijada · ' : '') + (x.day ? 'Día ' + x.day + ' de ' + x.total : 'Completada'))}${
            tab === 2
              ? link('Quitar de ' + x.name, async () => {
                  await api('bookmark', { id: x.item, name: x.name, remove: true })
                  await render()
                })
              : ''
          }</div>`,
      )
      .join('')
    return [
      'Mis rutinas',
      tabs(['Recientes', 'Biblioteca', 'Guardados'], tab, (i) => replace(library, i), ['clock','layers','save']) +
        (entries ? searchBox('Buscar en mis rutinas', filter.library) + entries :
          empty(tab === 2 ? 'save' : 'layers', ['Aún no tienes rutinas', 'Tu biblioteca está vacía', 'Sin elementos guardados'][tab],
            tab === 2 ? 'Guarda una ficha para volver a ella cuando quieras.' : 'Explora el catálogo y elige una rutina para empezar.')) +
        (home.enabled ? action('Explorar', 'compass', () => go(communities, 1)) : ''),
      () => search('library'),
    ]
  }
  function search(k) {
    const q = $('[name="search"]')
    if (!q) return
    q.oninput = () => {
      filter[k] = q.value
      all('[data-search]').forEach((x) => (x.hidden = !x.dataset.search.includes(q.value.trim().toLowerCase())))
    }
    q.oninput()
  }
  function openItem(id, kind, items) {
    return kind === 'grupo' ? go(group, id) : kind === 'colección' ? go(collection, items) : go(practice, id)
  }
  async function collection(items = []) {
    return ['Tu colección', items.map((x) => row(x.title, () => openItem(x.id, x.kind), x.kind)).join('')]
  }
  function more() {
    return [
      'Mi cuenta',
      section('Actividad') +
        row('Mis compras', () => go(purchases), '', 'receipt') +
        row('Notificaciones', () => go(notices), '', 'bell') +
        section('Ayuda') +
        row('Ayuda y reportes', () => go(support), '', 'help') +
        (home.staff.includes('finance') ? row('Operaciones', () => go(operations)) : '') +
        (home.staff.includes('identity') ? row('Verificación de creadores', () => go(identities)) : '') +
        (home.staff.includes('support') ? row('Revisar reportes', () => go(support, true)) : ''),
    ]
  }
  async function notices() {
    const data = await api('notices')
    return [
      'Notificaciones',
      data
        .map((x) =>
          row(
            (x.read_at ? '' : '• ') + x.body,
            async () => {
              await api('readNotice', { id: x.id })
              return ['confirmed', 'failed', 'refund'].includes(x.topic)
                ? go(receipt, x.ref.split(':')[0])
                : x.topic === 'chat'
                  ? go(group, x.ref.split(':')[0], 2)
                  : x.topic === 'approved'
                    ? go(communities, 2)
                    : x.topic === 'resolution'
                      ? go(support)
                      : go(wallet)
            },
            date(x.created),
          ),
        )
        .join('') || hint('No hay avisos nuevos.'),
    ]
  }
  async function media(b, file, extra = {}, pos = 0, save) {
    const epoch = page
    const blob = await api('media', { id: file, ...extra })
    if (page !== epoch) return
    const el = document.createElement(
      blob.type.startsWith('image') ? 'img' : blob.type.startsWith('audio') ? 'audio' : 'video',
    )
    el.controls = true
    el.playsInline = true
    el.alt = 'Material de la publicación'
    el.src = URL.createObjectURL(blob)
    urls.push(el.src)
    let previous = pos
    el.onloadedmetadata = () => {
      if (pos) el.currentTime = pos
    }
    if (save)
      el.ontimeupdate = () => {
        const n = Math.floor(el.currentTime)
        if (Math.abs(n - previous) >= 10) {
          previous = n
          save(n)
        }
      }
    b.after(el)
    b.remove()
  }
  async function upload(n, purpose, room) {
    const file = $('[name="' + n + '"]')?.files?.[0]
    if (!file) return null
    if (file.size > (purpose === 'lesson' ? 12 : 4) * 1024 ** 2) throw Error('Archivo demasiado grande')
    const reader = new FileReader(),
      raw = await new Promise((res, rej) => {
        reader.onload = () => res(reader.result)
        reader.onerror = () => rej(Error('No se pudo leer'))
        reader.readAsDataURL(file)
      })
    return (await api('upload', { purpose, room, file: raw.split(',')[1] })).id
  }
  const filebox = (name, t, accept) => home.privateMedia === false ? '' : input(name, t, '', `type="file" accept="${accept}"`)
  async function practice(id, day, selected) {
    const data = await api('lesson', { id })
    return practiceView(id, data, day, selected)
  }
  function practiceView(id, { data, ends, progress, e }, day, selected) {
    const { lessons } = data
    const progressMap = new Map(progress.map((x) => [x.activity, x]))
    for (const l of lessons)
      if (!progressMap.has(l.id)) {
        const x = { activity: l.id, rev: 0 }
        progressMap.set(l.id, x)
        progress.push(x)
      }
    for (const q of pending())
      if (q.id === id && q.cycle === e.cycle && progressMap.has(q.activity))
        Object.assign(progressMap.get(q.activity), q, { rev: q.rev + 1 })
    const done = (l) => progressMap.get(l.id).done
    const next = lessons.find((l) => !done(l))
    day = day || next?.day || lessons.at(-1).day
    const days = [...new Set(lessons.map((l) => l.day))],
      i = days.indexOf(day),
      today = lessons.filter((l) => l.day === day)
    const active = today.find((l) => l.id === selected) || today.find((l) => !done(l)) || today[0]
    const now = progressMap.get(active.id),
      count = today.filter(done).length
    const local = (d, sel) => replace(practiceView, id, { data, ends, progress, e }, d, sel)
    const sync = async (l, change) => {
      const state = progressMap.get(l.id)
      const saved = await updateProgress({ id, cycle: e.cycle, activity: l.id, rev: state.rev, ...change })
      Object.assign(state, change, { rev: saved.rev })
      if ('seconds' in change) return
      if (!saved.offline) refresh().catch(() => {})
      else {
        const r = home.routines.find((r) => r.item === id)
        if (r) {
          r.day = lessons.find((l) => !done(l))?.day
          r.completed = lessons.filter(done).length
          mount()
        }
      }
      await local(day, change.done ? null : l.id)
      if (saved.offline) note('Avance pendiente de sincronización')
    }
    return [
      data.title,
      (next
        ? ''
        : card(
            title('Práctica completada') +
              hint(lessons.length + ' actividades · Ciclo ' + e.cycle) +
              button('Repetir en otro ciclo', async () => {
                await api('repeat', { id, cycle: e.cycle })
                await replace(practice, id)
              }),
            'hero',
          )) +
        card(pair(
          '<h3>Día ' + day + ' de ' + days.at(-1) + '</h3>',
          '<span class="aqua">' + count + ' de ' + today.length + ' actividades</span>',
        ) + `<progress aria-label="Avance de hoy" max="${today.length}" value="${count}"></progress>`, 'hero resume') +
        today
          .map((l) =>
            button(
              icon(done(l) ? 'tick' : 'circle') +
                `<span class="grow">${esc(l.name)}</span>${hint(done(l) ? 'Listo' : l.minutes + ' min')}`,
              () => sync(l, { done: !done(l) }),
              'task' + (l.id === active.id ? ' current' : ''),
              `aria-pressed="${!!done(l)}"`,
            ),
          )
          .join('') +
        card(
          `<span class="kicker">${active.minutes} min · Instrucciones</span><h3>${esc(active.name)}</h3><p>${esc(active.instructions)}</p>` +
            (active.example ? hint('Ejemplo · ' + active.example) : '') +
            (active.file
              ? button('Abrir material', (b) =>
                  media(b, active.file, { item: id }, now.seconds, (n) =>
                    sync(active, { seconds: n }).catch(() => note('Posición pendiente')),
                  ),
                )
              : '') +
            primary(now.done ? 'Deshacer actividad' : 'Completar actividad', () =>
              sync(active, { done: !now.done }),
            ) +
            link(now.linked ? 'Quitar vínculo de Hábitos' : 'Añadir a Hábitos', () =>
              sync(active, { linked: !now.linked }),
            ),
        ) +
        (today.length > 1
          ? select('review', 'Repasar actividad', Object.fromEntries(today.map((l) => [l.id, l.name])), active.id)
          : '') +
        '<div class="row">' +
        (i > 0 ? button('Anterior', () => local(days[i - 1])) : '') +
        (days[i + 1] ? button('Día ' + days[i + 1] + ' →', () => local(days[i + 1])) : '') +
        '</div>' +
        link('Planificar y fijar', () => go(plan, id, e, ends)) +
        hint('Ciclo ' + e.cycle + ' · ' + date(ends)) +
        (pending().some((q) => q.id === id) ? hint('Sincronización pendiente') : ''),
      () => {
        if ($('[name="review"]')) $('[name="review"]').onchange = () => local(day, val('review'))
      },
    ]
  }
  function plan(id, e, ends) {
    const d = e.schedule || {}
    const duration = home.routines.find(r => r.item === id)?.minutes
    const suggestion = window.TaskFlowAccountSetup?.suggestion(home.routines, id, duration)
    return [
      'Plan de práctica',
      hint(
        'Vigencia · ' + date(ends) + '. Pausar los recordatorios conserva el avance y la fecha de vencimiento.',
      ) +
        check('pin', 'Fijar en Inicio', e.pinned) +
        check('pause', 'Pausar recordatorios', e.paused) +
        check('remind', 'Recordarme mientras uso TaskFlow', d.remind) +
        input('time', 'Hora de Guatemala', d.time || '07:00', 'type="time"') +
        '<section class="card">' +
        ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
          .map((v, i) => check('d' + i, v, d.days?.includes(i)))
          .join('') +
        '</section>' +
        hint('Los días sin práctica cuentan como descanso. No se modifican tus hábitos.') +
        (suggestion ? hint(suggestion) : '') +
        primary('Guardar plan', async () => {
          const time = val('time'),
            days = Array.from({ length: 7 }, (_, i) => i).filter((i) => on('d' + i))
          if (on('remind') && !days.length) throw Error('Selecciona tus días de práctica')
          const overlap = home.routines.some(
            (x) => x.item !== id && !x.paused && x.schedule.time === time && days.some((d) => x.schedule.days?.includes(d)),
          )
          const conflict = !on('pause') && time && days.length && duration &&
            window.TaskFlowAccountSetup?.conflicts(home.routines, id, time, days, duration)
          if (conflict) {
            if (!confirm('Ese bloque coincide con otra actividad o reduce tu descanso esta semana. ¿Quieres guardar este horario de todos modos?')) return
          } else if (overlap && !confirm('Hay otra rutina a esa hora. ¿Conservar ambos horarios?')) return
          await api('plan', {
            id,
            cycle: e.cycle,
            time,
            days,
            remind: on('remind'),
            pinned: on('pin'),
            paused: on('pause'),
          })
          await refresh()
          stack.pop()
          await replace(practice, id)
        }),
    ]
  }
  async function bookmark(id) {
    const names = [...new Set((await api('saves')).map((x) => x.name))]
    return go(() => [
      'Guardar en colección',
      names
        .map((name) =>
          button(esc(name), async () => {
            await api('bookmark', { id, name })
            await back()
          }),
        )
        .join('') +
        input('name', 'Colección nueva', 'Favoritas') +
        primary('Guardar', async () => {
          await api('bookmark', { id, name: val('name') })
          await back()
        }),
    ])
  }
  async function detail(id, invite = '', renew = false) {
    const d = await api('detail', { id })
    const x = d.summary || { items: d.items || [] }
    const owned = d.owned && !renew,
      btn = owned
        ? primary(
            d.kind === 'grupo' ? 'Abrir grupo' : d.kind === 'colección' ? 'Abrir' : 'Continuar',
            async () => {
              if (d.status === 'left') await api('rejoin', { id })
              return openItem(id, d.kind, x.items)
            },
          )
        : d.pending
          ? primary('Consultar pago', () => go(receipt, d.pending.id))
          : d.price
            ? d.canBuy && !d.mine
              ? primary((renew ? 'Renovar por ' : 'Comprar por ') + Q(d.price), () => go(checkout, d, renew))
              : hint(d.mine ? 'Esta es tu ficha pública.' : 'Las ventas están en pausa para este canal.')
            : primary(
                d.kind === 'grupo'
                  ? d.private && !invite && d.status !== 'approved'
                    ? 'Solicitar acceso'
                    : 'Unirme'
                  : 'Empezar',
                async () => {
                  const r = await api('join', { id, version: d.version, invite })
                  if (r.requested) return note('Solicitud enviada')
                  await refresh()
                  return openItem(id, d.kind, x.items)
                },
              )
    return [
      'Detalle ' + (['colección', 'rutina'].includes(d.kind) ? 'de la ' : 'del ') + d.kind,
      banner(d.kind === 'grupo' ? 'circle' : 'learning',
        `<div class="kicker">${esc(d.topic)}</div>${title(d.title)}${sellerLine(d)}`) +
        (d.slogan ? hint(d.slogan) : '') + (d.activity ? hint(d.activity) : '') +
        (d.bio ? hint(d.bio) : '') +
        (x.cover ? button('Ver portada', (b) => media(b, x.cover)) : '') +
        (x.result && x.result !== d.title ? `<p>${esc(x.result)}</p>` : '') +
        (d.kind === 'grupo' && (!d.private || owned) && x.rules ? card('<h3>Reglas</h3><p>' + esc(x.rules) + '</p>') : '') +
        (x.duration
          ? `<div class="metrics"><div>${icon('calendar')}<strong>${x.duration} ${x.duration === 1 ? 'día' : 'días'} de práctica</strong></div><div>${icon('clock')}<strong>${x.minutes} ${x.minutes === 1 ? 'minuto' : 'minutos'} el primer día</strong></div></div>`
          : '') +
        (x.minutes && !owned && window.TaskFlowAccountSetup?.suggestion
          ? hint(window.TaskFlowAccountSetup.suggestion(home.routines, id, x.minutes)) : '') +
        (x.items.length
          ? card(
              '<strong>Incluye</strong>' +
                x.items
                  .map((z) =>
                    pair(
                      esc(z.title),
                      d.added?.includes(z.id)
                        ? 'Ya lo tienes · ' + date(d.rights?.find((w) => w.item === z.id)?.ends)
                        : 'Nuevo · ' + esc(z.kind),
                    ),
                  )
                  .join('') +
                (d.added?.length && !owned
                  ? hint('Se mantiene el precio del paquete. Cada acceso conserva su vigencia.')
                  : ''),
            )
          : '') +
        (x.sample ? `<details><summary>Ver una clase de muestra</summary><p>${esc(x.sample)}</p></details>` : '') +
        card((d.mode ? pair(esc(label(d.mode)), expiry(d)) : '') +
          (d.price ? hint(d.terms + ' · ' + d.support) : '') + btn) +
        action('Guardar en colección', 'save', () => bookmark(id), 'secondary') +
        link('Reportar ficha', () => go(report, 'product', id)),
    ]
  }
  function checkout(d, renew) {
    const key = uuid()
    return [
      'Confirmar compra',
      title(d.title) +
        sellerLine(d) +
        card(
          pair('Precio total', Q(d.price)) +
            pair(label(d.mode), expiry(d)) +
            hint('Transferencia o depósito · Guatemala') +
            hint(d.terms) +
            hint('No hay renovación automática.'),
        ) +
        primary('Confirmar y ver cuenta', async () => {
          const order = await api('order', {
            id: d.id,
            version: d.version,
            price: d.price,
            terms: d.terms,
            renew,
            key,
          })
          await replace(receipt, order.id)
        }) +
        link('Volver', back),
    ]
  }
  async function purchases() {
    const data = await api('purchases')
    return [
      'Mis compras',
      button('Restaurar compras', async () => {
        await refresh()
        await render()
        note('Historial actualizado para esta cuenta')
      }) +
        data
          .map((x) =>
            row(
              x.receipt.title,
              () => go(receipt, x.id),
              label(x.state) + ' · ' + Q(x.price) + ' · ' + date(x.created),
            ),
          )
          .join('') +
        (!data.length ? hint('Aquí aparecerán tus compras y los pagos pendientes.') : '') +
        link('Ayuda y reclamos', () => go(support)),
    ]
  }
  async function receipt(id, full = false) {
    const o = await api('receipt', { id }),
      v = o.receipt
    const pending = ['pending', 'checking', 'review'].includes(o.state),
      ok = o.state === 'confirmed' && o.active
    if (ok && !full) {
      refresh().catch(() => {})
      const routine = ['curso', 'rutina'].includes(v.kind)
      return [
        'Mis compras',
        `<div class="success">${icon('tick')}${title(routine ? 'Tu rutina está lista' : 'Tu acceso está listo')}<strong>${esc(v.title)}</strong></div>` +
          card(
            '<strong class="aqua">' +
              (routine ? 'Guardada en Mis rutinas' : 'Guardado en tu biblioteca') +
              '</strong>' +
              hint('Puedes empezar cuando quieras.'),
            'hero',
          ) +
          primary(
            routine
              ? home.routines?.find((r) => r.item === o.item)?.completed
                ? 'Continuar'
                : 'Empezar día 1'
              : 'Abrir',
            () => openItem(o.item, v.kind, v.items),
          ) +
          link('Ver recibo', () => go(receipt, id, true)),
      ]
    }
    const copy = (t) => navigator.clipboard.writeText(t).then(() => note('Copiado'))
    return [
      'Mis compras',
      title(v.title) +
        hint(v.seller) +
        card(
          pair(label(o.state), Q(o.price)) +
            hint('Folio · ' + o.id) +
            hint(
              date(o.confirmed || o.created) +
                ' · ' +
                label(v.mode) +
                ' · ' +
                (o.ends ? 'Hasta ' + date(o.ends) : expiry(v)),
            ) +
            hint('Canal · ' + (o.channel === 'direct' ? 'Transferencia o depósito' : o.channel)) +
            (o.refunded ? pair('Reembolso', Q(o.refunded)) : '') +
            (o.disputed ? hint('En revisión') : '') +
            hint(v.terms) +
            hint('Recibo interno. No es factura certificada.'),
        ) +
        o.adjustments
          .map((x) =>
            card(pair('Devolución · ' + date(x.at), Q(x.amount)) + hint('Referencia · ' + x.external_id)),
          )
          .join('') +
        (o.state === 'pending' && o.channel === 'direct'
          ? card(
              '<strong>Cuenta oficial</strong>' +
                esc(v.receiver) +
                button('Copiar cuenta', () => copy(v.receiver)) +
                button('Copiar referencia', () => copy(o.id)) +
                hint('Usa el importe exacto y el folio como referencia. Espera la verificación del abono.') +
                primary('Ya transferí', async () => {
                  await api('sent', { id })
                  await render()
                }) +
                link('Cancelar orden', async () => {
                  await api('cancel', { id })
                  await render()
                }),
            )
          : '') +
        (pending
          ? hint('No repitas el pago. Consulta el mismo folio en Mis compras.') +
            button('Consultar estado', render)
          : '') +
        (ok ? primary('Continuar', () => openItem(o.item, v.kind, v.items)) : '') +
        (['month', 'year'].includes(v.mode)
          ? hint('Renovación voluntaria · ' + date(o.ends)) +
            button('Revisar renovación', () => go(detail, o.item, '', true)) +
            (ok && !o.cancelled
              ? link('Cancelar renovación', async () => {
                  await api('cancel', { id })
                  await render()
                })
              : '')
          : '') +
        hint(v.support) +
        link('Solicitar revisión', () => go(report, 'payment', id)),
    ]
  }
  async function communities(tab = 0, offset = 0) {
    if (!home.enabled) {
      await window.TaskFlowRegistrationV204?.flush?.()
      await refresh()
      if (!home.enabled)
        return [
          'Comunidades',
          card(title('Acceso gratuito en Guatemala') +
            hint('Revisa que tu cuenta de TaskFlow tenga el registro completo y el país confirmado.')) +
            primary('Volver a verificar', render),
        ]
    }
    const data = tab === 1 ? null : await api('groups')
    const approved = data?.groups.filter(x => x.status === 'approved') || []
    if (data) filter.pendingInvites = data.invites.length + approved.length
    let html = tabs(['Mis grupos', 'Explorar', 'Invitaciones'], tab, (i) => replace(communities, i),
      ['people', 'compass', 'mail'], filter.pendingInvites),
      init
    if (tab === 0) {
      const mine = data.groups.filter(x => x.status !== 'approved')

      if (mine.length) {
        html += section('Tus grupos', mine.length)
        html += mine.map(x => row(
          x.title,
          async () => {
            if (x.status === 'left') await api('rejoin', { id: x.id })
            await go(group, x.id)
          },
          x.status === 'left' ? 'Volver a entrar' : x.official ? 'Oficial · Novedades y retos' : label(x.role),
          'people',
        )).join('')
      } else {
        html += banner('circle',
          title('Tu comunidad') +
          '<p>Explora las comunidades y únete gratis.</p>')
      }
      html += section('Accesos rápidos') +
        shortcut('Explorar catálogo', 'Grupos, cursos y rutinas', 'compass', () => replace(communities, 1)) +
        shortcut('Mis rutinas', 'Biblioteca y progreso', 'layers', () => go(library))
    } else if (tab === 1) {
      const rows = await api('catalog', {
        page: offset,
        query: filter.explore,
        duration: filter.duration,
        budget: filter.price ? money(filter.price) : null,
      })
      const filtered = filter.duration || filter.price
      html +=
        searchBox('Título, creador o tema', filter.explore) +
        '<div class="tools">' +
        button(icon('filters') + 'Filtros', b => {
          const panel = $('#filters')
          panel.hidden = !panel.hidden
          b.setAttribute('aria-expanded', String(!panel.hidden))
        }, 'secondary', `aria-controls="filters" aria-expanded="${!!filtered}"`) +
        action('Buscar', 'search', () => replace(communities, 1, 0), 'primary') +
        '</div>' +
        `<div id="filters" class="tools" ${filtered ? '' : 'hidden'}>${input('duration', 'Máx. días', filter.duration, 'inputmode="numeric"')}${input('price', 'Máx. Q', filter.price, 'inputmode="decimal"')}</div>` +
        section('Catálogo') +
        rows.map((d,i) => {
          const cost = d.owned ? 'Abrir' : d.price ? Q(d.price) : 'Gratis'
          return button(
            emblem(kindIcon(d.kind)) +
            `<span class="grow"><span class="type">${esc(d.kind)} · ${esc(d.topic)}</span><strong>${esc(d.title)}</strong>${sellerLine(d)}</span><span class="price">${cost}</span>`,
            () => go(detail, d.id), 'item offer', `data-offer="${i}"`,
          )
        }).join('') +
        '<div id="emptyOffers" hidden></div>' +
        (offset ? link('Página anterior', () => replace(communities, 1, offset - 1)) : '') +
        (rows.length === 40 ? link('Ver más', () => replace(communities, 1, offset + 1)) : '')
      init = () => {
        const apply = () => {
          filter.explore = val('search')
          filter.duration = val('duration')
          filter.price = val('price')
          all('[data-offer]').forEach((x, i) => {
            const d = rows[i]
            x.hidden =
              ![d.title, d.seller, d.topic]
                .join(' ')
                .toLowerCase()
                .includes(filter.explore.trim().toLowerCase()) ||
              (!!filter.duration && d.summary.duration > +filter.duration) ||
              (!!filter.price && d.price > Number(filter.price.replace(',', '.')) * 100)
          })
          const emptyOffers = $('#emptyOffers')
          emptyOffers.hidden = !!$('[data-offer]:not([hidden])')
          if (!emptyOffers.hidden) {
            const hasQuery = filter.explore.trim() || filter.duration || filter.price || offset
            emptyOffers.innerHTML = hasQuery
              ? empty('search', 'Sin coincidencias', 'Prueba otro título o ajusta los filtros de la búsqueda.')
              : empty('compass', 'El catálogo está vacío', 'Aquí verás los grupos, cursos y rutinas que se publiquen.')
          }
        }
        all('input').forEach(x => {
          x.oninput = apply
          x.onkeydown = e => {
            if (e.key === 'Enter' && !e.isComposing) {
              e.preventDefault()
              $('.tools .primary').click()
            }
          }
        })
        apply()
      }
    } else {
      const invites = data.invites.map(x => row(x.title, () => go(detail, x.room, x.id), 'Invitación', 'mail')).join('') +
        approved.map(x => row(x.title, () => go(detail, x.id), 'Solicitud aceptada', 'people')).join('')
      html += invites
        ? section('Por revisar', data.invites.length + approved.length) + invites + hint('Abre la ficha para unirte gratis.')
        : empty('mail', 'Sin invitaciones pendientes', 'Aquí aparecerán las invitaciones y las solicitudes aceptadas.',
            action('Explorar grupos', 'compass', () => replace(communities, 1), 'secondary inline'))
    }
    return ['Comunidades', html, init]
  }
  function newGroup() {
    const id = uuid()
    return [
      'Crear grupo',
      banner('circle compact', title('Nuevo grupo') + hint('Crear y participar es gratis.')) +
        card(
          input('title', 'Nombre', '', 'maxlength="90" placeholder="Ej. Club de lectura"') +
          '<label>Reglas <span class="optional">Opcional</span><textarea name="rules" maxlength="1000" placeholder="¿Qué acuerdos deben respetar los miembros?"></textarea></label>' +
          '<label class="privacy">' + icon('lock') + '<span><strong>Grupo privado</strong>' +
          '<small id="privacyNote">Cualquier persona puede unirse.</small></span>' +
          '<input type="checkbox" name="private" role="switch" aria-label="Grupo privado" aria-describedby="privacyNote"></label>',
        ) +
        action('Crear grupo', 'plus', async () => {
          await api('publish', {
            id,
            data: { title: val('title'), kind: 'grupo', private: on('private'), rules: val('rules'), price: 0 },
          })
          await replace(group, id)
        }),
      () => {
        const toggle = $('[name="private"]')
        toggle.onchange = () => {
          $('#privacyNote').textContent = toggle.checked
            ? 'Solo por invitación o solicitud aprobada.'
            : 'Cualquier persona puede unirse.'
        }
      },
    ]
  }
  async function group(id, tab = 0, before = null) {
    const g = await api('group', { id })
    const run = async (a, p) => {
      await api(a, { id, ...p })
      await render()
    }
    let html = tabs(['Hoy', 'Contenido', 'Chat', 'Más'], tab, (i) => {
      reply = ''
      return replace(group, id, i)
    }, ['calendar', 'book', 'chat', 'list'])
    const events = g.events
      .map((e) =>
        card(
          '<strong>' +
            esc(e.title) +
            '</strong>' +
            hint(e.first_day.slice(0, 10) + ' — ' + e.last_day.slice(0, 10)) +
            (e.kind === 'challenge'
              ? hint(e.method + ' · ' + e.score + ' de ' + e.goal) +
                hint('Hábito · ' + g.items.find((x) => x.id === e.routine)?.title) +
                (e.show_score === null
                  ? button('Participar en privado', () => run('participate', { event: e.id }))
                  : button(e.show_score ? 'Dejar de publicar mi avance' : 'Publicar mi avance', () =>
                      run('participate', { event: e.id, show: !e.show_score }),
                    )) +
                link('Clasificación voluntaria', () =>
                  go(async () => [
                    'Clasificación',
                    (await api('ranking', { id, event: e.id }))
                      .map((x) => pair(esc(x.handle), x.score))
                      .join('') || hint('Sin participantes visibles'),
                  ]),
                )
              : '') +
            (['poll', 'test'].includes(e.kind)
              ? hint('Sí · ' + e.yes + '   No · ' + e.no) +
                ['Sí', 'No']
                  .map((answer) =>
                    button((e.answer === answer ? '✓ ' : '') + answer, () =>
                      run('participate', { event: e.id, answer }),
                    ),
                  )
                  .join('')
              : ''),
        ),
      )
      .join('')
    if (tab === 0) {
      const members = g.members.filter(x => x.status === 'active').length
      const role = g.official ? 'Grupo oficial' : label(g.role)
      html += banner('circle compact', '<span class="kicker">' + esc(role) + '</span>' +
        title(members + (members === 1 ? ' miembro' : ' miembros')) +
        hint(g.items.length + (g.items.length === 1 ? ' recurso' : ' recursos') +
          ' · ' + g.events.length + (g.events.length === 1 ? ' evento' : ' eventos')))
      const r = home.routines?.find((x) => x.day && g.items.some((y) => y.id === x.item))
      if (r)
        html += button(
          '<span class="aqua">Tu siguiente actividad</span><strong>' +
            esc(r.title) +
            '</strong>' +
            pair(hint('Día ' + r.day + ' de ' + r.total), 'Continuar →'),
          () => go(practice, r.item),
          'hero',
        )
      html += (events ? section('Actividad del grupo') + events : '') +
        section('Accesos rápidos') +
        shortcut('Abrir chat', g.locked && !g.mod ? 'Solo lectura' : 'Mensajes del grupo', 'chat', () => replace(group, id, 2))
      html += g.admin
        ? shortcut('Añadir evento o reto', 'Programar una actividad', 'calendar', () => go(eventForm, id, g.items)) +
          shortcut('Administrar grupo', 'Invitaciones, reglas y miembros', 'people', () => replace(group, id, 3))
        : shortcut('Ver grupo', 'Reglas, eventos y miembros', 'people', () => replace(group, id, 3))
    } else if (tab === 1)
      html +=
        g.items.map((x) => row(x.title, () => openItem(x.id, x.kind), x.kind)).join('') ||
        empty('book', 'Sin material por ahora', 'El contenido que se añada al grupo aparecerá aquí.')
    else if (tab === 2) {
      if (g.restricted)
        return [
          g.title,
          html +
            hint('Chat restringido. Tu acceso al material se conserva.') +
            link('Pedir revisión', () => go(report, 'support', id)),
        ]
      const msgs = await api('chat', { id, before })
      const key = uuid()
      html +=
        '<div class="tools">' +
        action(g.muted ? 'Activar avisos' : 'Silenciar chat', 'bell', () => run('mute', { muted: !g.muted }), 'secondary') +
        button('Actualizar mensajes', () => replace(group, id, 2), 'secondary') + '</div>'
      if (!g.locked || g.mod)
        html +=
          '<section class="card compose">' + area('body', reply ? 'Respuesta' : 'Mensaje') +
          filebox('attachment', 'Foto o MP3 · hasta 4 MB', 'image/jpeg,image/png,audio/mpeg') +
          action('Enviar', 'send', async (b) => {
            b.textContent = 'Envío pendiente…'
            try {
              const file = await upload('attachment', 'chat', id)
              await api('send', { id, body: val('body'), file, reply: reply || null, key })
              reply = ''
              await replace(group, id, 2)
            } catch (e) {
              b.textContent = 'Reintentar envío'
              throw e
            }
          }) + '</section>'
      if (!msgs.length) html += empty('chat', 'Sin mensajes', 'Las conversaciones del grupo aparecerán aquí.')
      html += msgs
        .map((x) =>
          card(
            pair(esc(x.handle), x.pinned ? 'Fijado' : date(x.created)) +
              (x.reply
                ? hint('Respuesta a · ' + (msgs.find((v) => v.id === x.reply)?.body || x.reply).slice(0, 70))
                : '') +
              '<p>' +
              esc(x.body) +
              '</p>' +
              (x.file ? button('Abrir archivo', (b) => media(b, x.file, { room: id })) : '') +
              '<div class="row">' +
              link((x.liked ? '♥ ' : '♡ ') + x.likes, () => run('like', { message: x.id, undo: x.liked })) +
              link('Responder', () => {
                reply = x.id
                replace(group, id, 2)
              }) +
              '</div>' +
              '<details><summary>Opciones</summary>' +
              link('Reportar mensaje', () => go(report, 'message', x.id)) +
              (g.mod
                ? link(x.pinned ? 'Desfijar' : 'Fijar', () => run('pin', { message: x.id, undo: x.pinned })) +
                  link('Ocultar', () => run('hide', { message: x.id, reason: prompt('Motivo de moderación') }))
                : '') +
              '</details>',
          ),
        )
        .join('')
      if (msgs.length === 25) html += button('Mensajes anteriores', () => go(group, id, 2, msgs.at(-1).id))
    } else {
      html +=
        card(
          '<h3>Reglas y permisos</h3>' +
            hint(g.rules || 'Respeta a los demás participantes.') +
            hint(label(g.role) + (g.locked ? ' · Solo el equipo publica' : '')),
        ) + events
      if (g.admin)
        html +=
          '<details><summary>Administrar reglas</summary>' +
          area('rules', 'Reglas', g.rules) +
          check('locked', 'Restringir publicaciones al equipo', g.locked) +
          button('Guardar reglas', () => run('settings', { rules: val('rules'), locked: on('locked') })) +
          '</details>' +
          button('Añadir evento o reto', () => go(eventForm, id, g.items)) +
          '<section class="card">' + input('handle', 'Invitar por usuario') +
          button('Invitar', async () => {
            await api('invite', { id, handle: val('handle') })
            note('Invitación creada')
          }) +
          link('Copiar enlace de invitación', async () => {
            const v = await api('invite', { id })
            await navigator.clipboard.writeText(location.origin + location.pathname + '#grupo=' + id + '.' + v.id)
            note('Enlace copiado. Vence en 48 horas.')
          }) + '</section>'
      html +=
        section('Miembros') +
        g.members
          .map(
            (m) =>
              `<details><summary>${esc(m.handle)} · ${m.status === 'requested' ? 'Solicitud' : label(m.role)}</summary>` +
              (m.status === 'requested'
                ? button('Aceptar', () => run('role', { target: m.uid, role: 'approved' }))
                : (m.uid === uid
                    ? ''
                    : link('Bloquear', () => run('block', { target: m.uid })) +
                      link('Reportar usuario', () => go(report, 'user', m.uid))) +
                  (g.mod && m.role !== 'owner' && m.uid !== uid
                    ? button(m.restricted ? 'Permitir chat' : 'Restringir chat', () =>
                        run('role', {
                          target: m.uid,
                          role: m.restricted ? 'allow' : 'restrict',
                          reason: prompt('Motivo de moderación'),
                        }),
                      ) +
                      (g.role === 'owner'
                        ? ['admin', 'moderator', 'member']
                            .map((role) => link(label(role), () => run('role', { target: m.uid, role })))
                            .join('')
                        : '')
                    : '')) +
              '</details>',
          )
          .join('')
      if (g.role !== 'owner')
        html += link('Salir del grupo', async () => {
          if (
            confirm(
              'Conservarás tu avance. Puedes volver desde Mis grupos. ¿Salir?',
            )
          ) {
            await api('leave', { id })
            await back()
          }
        })
    }
    return [(g.official ? '✓ ' : '') + g.title, html]
  }
  function eventForm(id, items) {
    return [
      'Crear actividad',
      select('kind', 'Tipo', {
        event: 'Evento',
        challenge: 'Reto',
        notice: 'Comunicado',
        poll: 'Encuesta',
        test: 'Prueba voluntaria',
      }) +
        input('title', 'Título') +
        input('start', 'Desde', '', 'type="date"') +
        input('end', 'Hasta', '', 'type="date"') +
        input('goal', 'Meta de actividades únicas para el reto', '1', 'type="number"') +
        select('routine', 'Rutina vinculada al reto', Object.fromEntries(items.map((x) => [x.id, x.title]))) +
        check('promoteEvent', 'Autorizar en ADS el título de este reto como patrocinado') +
        primary('Guardar', async () => {
          await api('event', {
            id,
            kind: val('kind'),
            title: val('title'),
            start: val('start'),
            end: val('end'),
            routine: val('routine'),
            goal: Number(val('goal')),
            promote: on('promoteEvent'),
          })
          await back()
        }),
    ]
  }
  function report(kind, target) {
    return [
      'Pedir revisión',
      area('reason', 'Motivo') +
        hint('No adjuntes datos bancarios ni documentos personales.') +
        primary('Enviar a soporte', async () => {
          const r = await api('report', { kind, target, reason: val('reason') })
          await replace(support)
          note('Folio ' + r.id)
        }),
    ]
  }
  async function support(review = false) {
    const rows = await api('reports', { review })
    return [
      'Reportes',
      hint(home.support) +
        (!review ? button('Contactar a soporte', () => go(report, 'support', 'TaskFlow')) : '') +
        rows
          .map((x) =>
            card(
              hint(x.id) +
                esc(x.reason) +
                hint(x.resolution || 'En revisión') +
                hint(x.appeal || '') +
                (review
                  ? button('Revisar', async () => {
                      const r = await api('review', { id: x.id })
                      await go(() => [
                        'Revisión',
                        hint(r.evidence?.body || x.target) +
                          area('resolution', 'Resolución') +
                          primary('Resolver', async () => {
                            await api('review', { id: x.id, resolution: val('resolution') })
                            await back()
                          }),
                      ])
                    })
                  : x.resolution && !x.appeal
                    ? link('Apelar', async () => {
                        const reason = prompt('Explica el motivo')
                        if (reason) {
                          await api('appeal', { id: x.id, reason })
                          await render()
                        }
                      })
                    : ''),
            ),
          )
          .join(''),
    ]
  }
  async function subscription(actionName) {
    const result = await api(actionName)
    if (result.link) return window.location.assign(result.link)
    await refresh()
    await render()
    if (!result.paid) note(result.expired ? 'Suscripción terminada.' : 'Aún no se confirmó el pago.')
  }
  function verification() {
    return card('<div class="kicker">BUSINESS · OPCIONAL</div>' +
      title(home.badgePaid ? '✓ Business verificado' : 'Verifica tu cuenta') +
      hint('USD 4 al mes · Renovación automática hasta cancelar en PayPal.') +
      '<p>Tu insignia indica una suscripción activa y destaca tus productos en Explorar. No certifica tu identidad ni la calidad del contenido.</p>' +
      (!home.badgeEnabled ? hint('Suscripciones en pausa. Puedes crear contenido sin la insignia.') :
        (home.badgePaid ? '' : primary(home.badgePending ? 'Continuar en PayPal' : 'Suscribirme · USD 4 al mes', () => subscription('startBadge'))) +
        (home.badgePending ? button('Comprobar suscripción', () => subscription('confirmBadge')) : '')), 'card business')
  }
  async function creator() {
    if (!home.business || !home.enabled) return ['TaskFlow Business',
      card(title('Panel de ventas') + hint('Confirma tu registro de Guatemala para gestionar tus productos.')) +
      primary('Reintentar', async () => {await refresh();await render()}) + button('Cerrar sesión',exitSeller)]
    const c = await api('creator')
    return [
      'Panel de creador',
      banner('learning',
        title(!c.periods.length ? 'Publica contenido gratuito' : c.verified ? 'Ventas habilitadas' : 'Crea tu primer borrador') +
          hint('Cursos, rutinas y colecciones') +
          action('Crear contenido', 'plus', () => {
            draft = { id: uuid(), data: { kind: 'curso', lessons: [], items: [], price: 0, mode: 'once' } }
            return go(editor, c)
          }, 'primary inline')) +
        (!c.periods.length
          ? '<p class="notice">' + icon('clock') + 'Las ventas están en pausa. Puedes guardar cursos con precio como borradores.</p>'
          : !c.verified ? '<p class="notice">' + icon('lock') + 'Verifica tu identidad y cuenta bancaria para vender. No necesitas Premium.</p>' : '') +
        action('Crear grupo','people', () => go(newGroup),'secondary') +
        button('Cerrar sesión',exitSeller) +
        verification() + section('Cuenta de creador') +
        '<details><summary>Perfil público</summary>' +
        (c.brand ? hint(c.brand.name) + hint(c.brand.slogan) + hint(c.brand.activity) : '') +
        hint(home.handle) +
        area('bio', 'Descripción', c.description) +
        button('Guardar descripción', async () => {
          await api('bio', { description: val('bio') })
          await render()
        }) +
        '</details>' +
        shortcut('Mis ganancias', 'Comisión del 30 % solo al retirar', 'wallet', () => go(wallet)) +
        (home.bankEnabled === false ? '' : row('Identidad y banco', () => go(bankForm), '', 'lock')) +
        section('Mi contenido', c.drafts.length) +
        (!c.drafts.length ? empty('book', 'Aún no tienes contenido', 'Tus borradores y publicaciones se guardarán aquí.') : '') +
        c.drafts
          .map((d) =>
            card(
              row(
                d.data.title || 'Sin título',
                () => {
                  draft = structuredClone(d)
                  return go(editor, c)
                },
                d.data.kind + ' · ' + (d.published ? 'Publicado · v' + d.version : 'Borrador'),
                kindIcon(d.data.kind),
              ) +
                (d.published
                  ? '<div class="tools">' + (d.data.kind === 'grupo' ? link('Administrar grupo', () => go(group, d.id)) : '') +
                    link(d.data.price ? 'Retirar de venta' : 'Dejar de publicar', async () => {
                      if (confirm(d.data.price ? 'Los compradores conservarán su acceso. ¿Retirar?' : '¿Dejar de mostrar esta publicación en el catálogo?')) {
                        await api('withdrawOffer', { id: d.id })
                        await render()
                      }
                    }) + '</div>'
                  : ''),
              'card publication',
            ),
          )
          .join(''),
    ]
  }
  function editor(c) {
    const d = draft.data
    d.items ||= []
    d.lessons ||= []
    d.price ??= 0
    const available = c.drafts.filter((x) => x.published && x.id !== draft.id && x.data.kind !== 'colección')
    async function collect() {
      for (const k of ['title', 'topic', 'result', 'sample', 'rules', 'kind']) d[k] = val(k)
      for (const k of ['private', 'locked', 'promote']) d[k] = on(k)
      if (d.kind === 'grupo') Object.assign(d, { price: 0, days: null, mode: 'free' })
      d.items = all('[data-include]:checked').map((x) => x.value)
      d.lessons.forEach((l, i) => {
        for (const k of ['name', 'instructions', 'example', 'minutes', 'day'])
          l[k] = ['minutes', 'day'].includes(k) ? Number(val(k + i)) : val(k + i)
      })
      d.cover = (await upload('cover', 'cover')) || d.cover
      for (const [i, l] of d.lessons.entries()) l.file = (await upload('file' + i, 'lesson')) || l.file
    }
    const change = (fn) => async () => {
      await collect()
      fn()
      await render()
    }
    const add = () =>
      d.lessons.push({
        id: uuid(),
        day: Math.max(0, ...d.lessons.map((l) => l.day)) + 1,
        name: '',
        minutes: 15,
        instructions: '',
      })
    const move = (i, j) => {
      const first = d.lessons[i],
        second = d.lessons[j]
      ;[first.day, second.day] = [second.day, first.day]
      ;[d.lessons[i], d.lessons[j]] = [second, first]
    }
    return [
      'Crear contenido',
      section('Datos principales') +
      '<section class="card">' + formatPicker(d.kind) +
        input('title', 'Título', d.title) +
        input('topic', 'Tema', d.topic) +
        area('result', 'Resultado esperado', d.result) +
        area('sample', 'Clase de muestra', d.sample) + '</section>' +
        (home.privateMedia === false ? '' : '<details><summary>Portada</summary>' +
            hint(d.cover ? 'Portada personalizada' : 'Diseño automático') +
            filebox('cover', 'Cambiar portada · hasta 4 MB', 'image/png,image/jpeg') + '</details>') +
        '<div class="stack" id="lessons">' + section('Actividades', d.lessons.length) +
        d.lessons
          .map((l, i) =>
            card(
              input('name' + i, 'Actividad o lección', l.name) +
                '<div class="tools">' + input('day' + i, 'Día', l.day, 'type="number" min="1"') +
                input('minutes' + i, 'Minutos', l.minutes, 'type="number"') + '</div>' +
                area('instructions' + i, 'Instrucciones', l.instructions) +
                input('example' + i, 'Ejemplo', l.example) +
                filebox(
                  'file' + i,
                  'Material privado · hasta 12 MB',
                  'video/mp4,image/png,image/jpeg,audio/mpeg',
                ) +
                '<div class="row">' +
                (i
                  ? button(
                      'Subir',
                      change(() => move(i, i - 1)),
                    )
                  : '') +
                (i + 1 < d.lessons.length
                  ? button(
                      'Bajar',
                      change(() => move(i, i + 1)),
                    )
                  : '') +
                button(
                  'Duplicar día',
                  change(() => {
                    const day = Math.max(...d.lessons.map((x) => x.day)) + 1
                    d.lessons.push(
                      ...d.lessons.filter((x) => x.day === l.day).map((x) => ({ ...x, id: uuid(), day })),
                    )
                  }),
                ) +
                link(
                  'Quitar',
                  change(() => d.lessons.splice(i, 1)),
                ) +
                '</div>',
            ),
          )
          .join('') +
        action('Añadir actividad', 'plus', change(add), 'secondary') +
        '</div>' +
        '<div id="groupFields" class="card">' + section('Comunidad') +
        area('rules', 'Reglas del grupo', d.rules) +
        check('locked', 'Solo publica el equipo', d.locked) +
        check('private', 'Grupo privado', d.private) +
        check('promote', 'Autorizar la promoción de la ficha privada', d.promote) +
        '</div>' +
        (available.length
          ? card(
              '<h3>Contenido y grupos incluidos</h3>' +
                available
                  .map(
                    (x) =>
                      `<label><input type="checkbox" data-include value="${x.id}" ${d.items.includes(x.id) ? 'checked' : ''}>${esc(x.data.title)}</label>`,
                  )
                  .join(''),
            )
          : '') +
        button('Guardar borrador', async () => {
          await collect()
          await api('save', draft)
          note('Borrador guardado')
        }) +
        button('Continuar al precio', async () => {
          await collect()
          await api('save', draft)
          await go(d.kind === 'grupo' ? preview : pricing, c)
        }, 'primary', 'id="reviewContent"'),
      () => {
        const changeKind = () => {
          $('#lessons').hidden = !['curso', 'rutina'].includes(val('kind'))
          $('#groupFields').hidden = val('kind') !== 'grupo'
          $('#reviewContent').textContent =
            val('kind') === 'grupo' ? 'Revisar grupo gratuito' : 'Continuar al precio'
        }
        all('[name="kind"]').forEach(el => el.onchange = changeKind)
        changeKind()
      },
    ]
  }
  function pricing(c) {
    const d = draft.data
    const periods = d.kind === 'curso' ? c.draftPeriods || c.periods : c.periods
    const recalc = () => {
      try {
        const free = val('mode') === 'free'
        const field = $('[name="price"]')
        if (field) field.closest('label').hidden = free
        $('#split').innerHTML = free
          ? hint('El acceso será gratuito.')
          : pair('Saldo por venta', Q(money(val('price')))) +
            hint('La comisión del 30 % se descuenta solo al retirar.') +
            (!c.periods.length ? hint('Las ventas están en pausa. Se guardará como borrador.') : '')
      } catch {
        $('#split').textContent = 'Revisa el precio'
      }
    }
    return [
      'Precio y publicación',
      select(
        'mode',
        'Modalidad',
        Object.fromEntries(['free', ...periods].map((m) => [m, label(m)])),
        d.price ? d.mode : 'free',
      ) +
        (periods.length ? input('price', 'Precio de venta en Q', (d.price / 100).toFixed(2), 'inputmode="decimal"') : '') +
        input('days', 'Días de acceso', d.days || '', 'inputmode="numeric"') +
        '<section class="card" id="split"></section>' +
        hint(c.terms) +
        primary('Revisar antes de publicar', async () => {
          d.mode = val('mode')
          d.price = d.mode === 'free' ? 0 : money(val('price'))
          d.days = Number(val('days'))
          if (d.mode !== 'free' && !d.price) throw Error('Escribe un precio mayor que cero')
          await api('save', draft)
          await go(preview, c)
        }),
      () => {
        all('select,input').forEach((x) => (x.oninput = recalc))
        recalc()
      },
    ]
  }
  function preview(c) {
    const d = draft.data
    const blocked = d.price > 0 && (!c.periods.includes(d.mode) || !c.verified)
    const finish = () => {
      draft = null
      stack = stack.slice(0, d.kind === 'grupo' ? -2 : -3)
    }
    return [
      d.kind === 'grupo' ? 'Vista del grupo' : 'Vista del alumno',
      card(title(d.title) + hint(d.result) + hint(d.sample), 'hero') +
        d.lessons
          .map((l) =>
            card(
              pair('Día ' + l.day, esc(l.name)) +
                hint(l.minutes + ' min') +
                esc(l.instructions) +
                hint(l.example) +
                (l.file ? button('Probar material', (b) => media(b, l.file)) : ''),
            ),
          )
          .join('') +
        d.items.map((id) => hint(c.drafts.find((x) => x.id === id)?.data.title)).join('') +
        pair(expiry(d), d.price ? Q(d.price) : 'Gratis') +
        (d.price ? pair('Saldo por venta', Q(d.price)) +
          hint('Solo se cobra el 30 % del monto que retires.') + hint(c.terms) : '') +
        (blocked
          ? hint(!c.periods.includes(d.mode)
              ? 'Borrador guardado. Las ventas de esta modalidad están en pausa.'
              : 'Borrador guardado. Verifica tu identidad y cuenta bancaria antes de vender.') +
            primary('Volver al panel', () => { finish(); return render() })
          : primary('Publicar', async () => {
              const r = await api('publish', draft)
              finish()
              await render(); note('Producto publicado')
            })),
    ]
  }
  async function authorize(op, p, done) {
    const { id } = await api('challenge', { op, input: p })
    const key = uuid()
    return go(() => [
      'Segunda verificación',
      hint('Confirma los datos por tu canal de seguridad. El código vence en tres minutos.') +
        (p.amount ? title(Q(p.amount)) : '') +
        (op === 'payout' ? breakdown(p.amount) : '') +
        input('code', 'Código de verificación', '', 'autocomplete="one-time-code"') +
        primary('Confirmar operación', async () => {
          const result = await api(op, { ...p, challenge: id, code: val('code'), key })
          stack.pop()
          await done(result)
        }),
    ])
  }
  function bankForm() {
    return [
      'Identidad y banco',
      hint(
        'Solo para creadores. Los datos se cifran para revisión del equipo autorizado. Un cambio requiere una nueva verificación.',
      ) +
        input('owner', 'Titular') +
        input('dpi', 'Número de DPI', '', 'inputmode="numeric" autocomplete="off"') +
        input('bank', 'Banco') +
        select('type', 'Tipo', { Ahorros: 'Ahorros', Monetaria: 'Monetaria' }) +
        input('number', 'Cuenta', '', 'inputmode="numeric" autocomplete="off"') +
        primary('Solicitar verificación', () =>
          authorize(
            'bank',
            Object.fromEntries(['owner', 'dpi', 'bank', 'type', 'number'].map((k) => [k, val(k)])),
            async () => {
              await back()
              note('Verificación en revisión')
            },
          ),
        ),
    ]
  }
  async function identities() {
    const rows = await api('identities')
    return [
      'Verificación de creadores',
      rows
        .map((x) =>
          card(
            hint(x.id) +
              row(x.bank + ' · ' + x.last4, () =>
                authorize('inspect', { id: x.id }, async (data) =>
                  replace(() => [
                    'Revisión privada',
                    card(esc(data.owner) + hint(data.dpi) + hint(data.number)) +
                      check('identity', 'DPI verificado') +
                      check('ownership', 'Titularidad verificada') +
                      primary('Aprobar', () =>
                        authorize(
                          'verifyBank',
                          { id: x.id, approved: true, identity: on('identity'), ownership: on('ownership') },
                          () => replace(identities),
                        ),
                      ) +
                      link('Rechazar', () =>
                        authorize('verifyBank', { id: x.id, approved: false }, () => replace(identities)),
                      ),
                  ]),
                ),
              ),
          ),
        )
        .join('') || hint('Sin verificaciones pendientes'),
    ]
  }
  function breakdown(amount, fee = Math.floor((30 * amount + 50) / 100), settled = false) {
    return pair('Comisión por retiro (30 %)', Q(fee)) +
      pair(settled ? 'Transferido al banco' : 'A transferir al banco', Q(amount - fee))
  }
  async function wallet() {
    const w = await api('wallet'),
      s = w.sums,
      amt = s.available || 0
    return [
      'Mis ganancias',
      card(
        '<span class="kicker">' + icon('wallet') + ' Disponible para retiro</span><div class="value">' +
          Q(Math.max(0, amt)) +
          '</div>' +
          hint('Retiro mínimo de Q600.00 antes de la comisión del 30 %.'),
        'hero balance',
      ) +
        card(
          pair('Por liberar', Q(s.pending)) +
            pair('Reservado', Q(s.reserved)) +
            pair('Transferido al banco', Q(s.paid)) +
            pair('Comisiones por retiro', Q(s.commission)) +
            pair('En disputa', Q(s.dispute)) +
            pair('En revisión', Q(Math.abs(s.recovery || 0))) +
            link('Ver movimientos', () => go(statement, w.rows)),
        ) +
        (w.enabled && amt >= 60000
          ? input('amount', 'Monto en quetzales', '600.00', 'inputmode="decimal"') +
            primary('Solicitar retiro', () => {
              const amount = money(val('amount'))
              if (amount < 60000 || amount > amt) throw Error('Elige un monto entre Q600.00 y ' + Q(amt))
              return go(withdraw, w.bank, amount, amt)
            })
          : hint(
              !w.bank
                ? 'Configura una cuenta bancaria verificada.'
                : amt < 60000
                  ? 'Te falta ' + Q(60000 - Math.max(0, amt)) + ' para retirar.'
                  : 'Retiros en pausa',
            )) +
        button('Actualizar saldo y solicitudes', render) +
        w.payouts
          .map((x) =>
            card(
              pair(label(x.state), Q(x.amount)) +
                (['returned', 'notSent', 'rejected'].includes(x.state)
                  ? hint('Reserva liberada sin comisión.')
                  : breakdown(x.amount, x.fee, x.state === 'paid')) +
                hint(date(x.created)) +
                hint('Folio · ' + x.id) +
                hint(x.bank + ' · termina en ' + x.last4) +
                (x.paid_at ? hint('Transferencia del ' + date(x.paid_at) + ' · Referencia …' + x.reference) : '') +
                hint(x.reason),
            ),
          )
          .join(''),
    ]
  }
  function statement(rows) {
    return [
      'Movimientos',
      input('search', 'Título, folio o movimiento') +
        input('start', 'Desde', '', 'type="date"') +
        input('end', 'Hasta', '', 'type="date"') +
        rows
          .map(
            (x) =>
              `<section class="card" data-date="${new Date(x.at).toLocaleDateString('sv-SE', { timeZone: 'America/Guatemala' })}">${pair(esc(label(x.kind)), Q(x.amount))}${hint(x.title || 'Cuenta del creador')}${hint(date(x.at) + ' · ' + x.ref.slice(0, 8)) + (x.price ? hint('Precio de venta ' + Q(x.price)) + hint(x.refunded ? 'Ajustes · ' + Q(x.refunded) : x.disputed ? 'En disputa' : x.released ? 'Saldo liberado' : 'Por liberar') : '')}${hint(label(x.src) + ' → ' + label(x.dst))}</section>`,
          )
          .join(''),
      () => {
        all('input').forEach(
          (x) =>
            (x.oninput = () =>
              all('[data-date]').forEach(
                (r) =>
                  (r.hidden =
                    r.dataset.date < val('start') ||
                    (!!val('end') && r.dataset.date > val('end')) ||
                    !r.textContent.toLowerCase().includes(val('search').toLowerCase())),
              )),
        )
      },
    ]
  }
  function withdraw(bank, amount, amt) {
    return [
      'Revisar retiro',
      card('<strong>Vas a retirar</strong><div class="value">' + Q(amount) + '</div>', 'hero') +
        card('<strong>' + esc(bank.bank) + '</strong>' + hint(bank.kind + ' · termina en ' + bank.last4)) +
        breakdown(amount) +
        pair('Disponible después del retiro', Q(amt - amount)) +
        hint(
          'TaskFlow revisará tu solicitud y hará la transferencia manualmente. Si se corta la conexión, consulta tus solicitudes antes de repetirla.',
        ) +
        primary('Verificar y solicitar', () =>
          authorize('payout', { bank: bank.id, amount }, async (r) => {
            await back()
            note('Solicitud reservada · ' + r.id)
          }),
        ),
    ]
  }
  async function operations() {
    const r = await api('operations')
    return [
      'Operaciones',
      row('Conciliación diaria', () => go(reconcile)) +
        r.differences
          .map((x) =>
            card(
              hint(x.ref + ' · ' + Q(x.amount)) +
                esc(x.cause) +
                hint(x.owner + ' · ' + x.action) +
                link('Cerrar diferencia', async () => {
                  const reason = prompt('Resolución')
                  if (reason) {
                    await api('closeDifference', { id: x.id, reason })
                    await render()
                  }
                }),
            ),
          )
          .join('') +
        '<h3>Retiros</h3>' +
        r.payouts.map((x) => row(label(x.state) + ' · ' + Q(x.amount), () => go(transfer, x), x.id)).join('') +
        '<h3>Ventas</h3>' +
        r.sales.map((x) => row(label(x.state) + ' · ' + Q(x.price), () => go(reviewPayment, x), x.id)).join(''),
    ]
  }
  const amountBox = (k, t) => input(k, t, '', 'inputmode="decimal"')
  function reconcile() {
    return [
      'Conciliación diaria',
      input('day', 'Fecha de Guatemala', '', 'type="date"') +
        amountBox('gross', 'Abonos brutos Q') +
        amountBox('refunds', 'Reembolsos Q') +
        amountBox('paid', 'Desembolsos Q') +
        amountBox('fees', 'Costos externos en Q') +
        amountBox('fx', 'Diferencia de cambio en Q') +
        input('cause', 'Causa si hay diferencia') +
        input('next', 'Próxima acción') +
        primary('Cotejar', async () => {
          const r = await api('reconcile', {
            day: val('day'),
            gross: money(val('gross')),
            refunds: money(val('refunds')),
            paid: money(val('paid')),
            fees: money(val('fees') || '0'),
            fx: money(val('fx') || '0'),
            cause: val('cause'),
            next: val('next'),
          })
          await back()
          note(
            'Abonos ' +
              Q(+r.gross) +
              ' · Reparto ' +
              Q(+r.split) +
              ' · Reembolsos ' +
              Q(+r.refunds) +
              ' · Pagos ' +
              Q(+r.paid),
          )
        }),
    ]
  }
  const instant = () => new Date(val('date') + ':00-06:00').toISOString()
  function reviewPayment(o) {
    const run = async (a, p = {}) => {
      const r = await api(a, { id: o.id, ...p })
      await back()
      if (r.review) note('Pago en revisión. Consulta las diferencias.')
    }
    return [
      'Cotejar venta',
      card(esc(o.id) + pair(label(o.state), Q(o.price)) + hint(o.channel) + ' ' + hint(date(o.created))) +
        (['pending', 'checking', 'review'].includes(o.state) && o.channel === 'direct'
          ? input('external', 'ID único del abono') +
            input('reference', 'Referencia del banco') +
            input('receiver', 'Cuenta receptora') +
            input('date', 'Fecha y hora GT', '', 'type="datetime-local"') +
            amountBox('amount', 'Importe acreditado Q') +
            primary('Confirmar contra extracto', () =>
              run('confirm', {
                external: val('external'),
                reference: val('reference'),
                receiver: val('receiver'),
                currency: 'GTQ',
                amount: money(val('amount')),
                date: instant(),
              }),
            ) +
            input('reason', 'Motivo de rechazo') +
            button('Rechazar', () => run('rejectPayment', { reason: val('reason') }))
          : '') +
        (o.state === 'confirmed'
          ? button(o.disputed ? 'Liberar retención' : 'Abrir disputa', () =>
              run(o.disputed ? 'resolve' : 'hold'),
            ) +
            (!o.disputed && !o.released && o.due ? button('Liberar saldo', () => run('release')) : '') +
            hint('Reembolsado · ' + Q(o.refunded)) +
            input('external', 'Referencia de devolución confirmada') +
            input('reason', 'Motivo') +
            amountBox('amount', 'Devolución en Q') +
            button('Registrar devolución', () =>
              run('refund', { amount: money(val('amount')), external: val('external'), reason: val('reason') }),
            )
          : ''),
    ]
  }
  function transfer(x) {
    const next = {
      reserved: ['assigned', 'rejected'],
      assigned: ['sending', 'rejected'],
      sending: ['uncertain', 'paid'],
      uncertain: ['paid', 'notSent'],
      paid: ['returned'],
      held: ['rejected'],
    }
    const submit = async (state) => {
      const p = {
        id: x.id,
        expected: x.state,
        state,
        amount: ['assigned', 'rejected'].includes(state) ? x.amount : x.net,
        bank: x.bank_id,
        reason: val('reason'),
        proof: val('proof'),
        reference: val('reference'),
      }
      if (state === 'paid') {
        if (money(val('amount')) !== p.amount) throw Error('El importe no coincide')
        p.date = instant()
        p.proof = await upload('receipt', 'proof')
        if (!p.proof) throw Error('Adjunta el comprobante privado')
      }
      if (state === 'assigned') {
        await api('transfer', p)
        return back()
      }
      return authorize('transfer', p, back)
    }
    return [
      'Desembolso manual',
      card(
        pair(label(x.state), Q(x.amount)) +
          (['returned', 'notSent', 'rejected'].includes(x.state)
            ? hint('Reserva liberada sin comisión.')
            : breakdown(x.amount, x.fee, x.state === 'paid')) +
          hint(x.id) +
          hint(x.bank + ' · ' + x.last4) +
          hint(x.operator || 'Sin asignar'),
      ) +
        (x.operator === uid && ['assigned', 'sending', 'uncertain'].includes(x.state)
          ? button('Revisar destino', () =>
              authorize('inspect', { id: x.bank_id, folio: x.id }, async (v) => {
                await render()
                note(v.owner + ' · ' + v.bank + ' · ' + v.type + ' · ' + v.number)
              }),
            )
          : '') +
        hint(
          'Registra «En transferencia» antes de operar en el banco. Si dudas del resultado, conserva la reserva y concilia el movimiento antes de reintentar.',
        ) +
        input('reference', 'Referencia bancaria') +
        input('date', 'Fecha y hora GT', '', 'type="datetime-local"') +
        amountBox('amount', 'Importe neto transferido Q') +
        (x.state === 'sending' || x.state === 'uncertain'
          ? filebox('receipt', 'Comprobante bancario privado · hasta 4 MB', 'image/png,image/jpeg')
          : '') +
        input('proof', 'Folio de retorno o de envío descartado') +
        input('reason', 'Motivo') +
        (next[x.state] || [])
          .map((s) => button(s === 'assigned' ? 'Tomar solicitud' : label(s), () => submit(s)))
          .join(''),
    ]
  }
  function reminders() {
    if (seller()) return
    if (!uid || dialog.open || document.hidden || !home.routines) return
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'America/Guatemala',
        weekday: 'short',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      })
        .formatToParts(new Date())
        .map((p) => [p.type, p.value]),
    )
    const time = parts.hour + ':' + parts.minute,
      day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday)
    const r = home.routines.find(
      (r) => r.day && !r.paused && r.schedule.remind && r.schedule.time === time && r.schedule.days.includes(day),
    )
    if (!r || reminded === r.item + time + parts.day) return
    reminded = r.item + time + parts.day
    const h = document.getElementById('tfGtHome')
    if (h) {
      h.shadowRoot
        .querySelector('.stack')
        .insertAdjacentHTML(
          'afterbegin',
          `<button class="hero" data-to="practice" data-item="${r.item}">Hora de practicar · ${esc(r.title)}</button>`,
        )
    }
  }
  async function bind() {
    if (loading && uid === current()) return
    if (uid !== current()) {
      ++session
      uid = current()
      close()
      home = {}
      filter = {}
      reminded = ''
      reply = ''
      for (const id of ['tfGtProfile', 'tfGtHome', 'tfGtHabits']) document.getElementById(id)?.remove()
    }
    if(!uid) return
    const epoch = session
    loading = true
    try {
      if (!seller()) await flush()
      await refresh()
      if(epoch!==session)return
      if (home.badgeEnabled && home.badgePending && !home.badgePaid && !location.hash.startsWith('#business')) {
        api('confirmBadge').then(result => { if (result.paid && epoch === session) return refresh() }).catch(() => {})
      }
      if (home.enabled && home.business && location.hash.startsWith('#business') && !dialog.open) {
        history.replaceState(history.state, '', location.pathname + location.search)
        if (home.badgeEnabled && home.badgePending) {
          await api('confirmBadge').then(refresh).catch(() => {})
        }
        await go(creator)
      }
      if(seller()){
        if(!dialog.open) await go(creator)
        return
      }
      const match = location.hash.match(/^#grupo=([a-f0-9-]{36})\.([a-f0-9-]{36})$/)
      if (match && !dialog.open && home.enabled) {
        history.replaceState(history.state, '', location.pathname + location.search)
        await go(detail, match[1], match[2])
      }
    } catch {
      if (epoch === session && !home.routines) {
        home = { unavailable: true }
        if(seller() && !dialog.open)await go(creator)
        mount()
      }
    } finally {
      if (epoch === session) loading = false
    }
  }
  window.TaskFlowCommunities = {
    get businessHome() {
      return seller() && dialog.open && stack.length===1 && !loading &&
        main.getAttribute('aria-busy')!=='true' && !root.activeElement?.matches('input,select,textarea')
    },
    get active() {
      return dialog.open
    },
    openAd: async (target, token) => {
      const who = current()
      if (!who || !token || seller()) return
      try {
        const r = await api('openAd', { ...target, token })
        if (who !== current()) return
        if (r.owned && target.kind !== 'colección')
          await go(['grupo', 'reto'].includes(target.kind) ? group : practice, r.resolved)
        else await go(detail, r.resolved)
        if (r.challenge) note('Reto patrocinado · ' + r.challenge)
      } catch (e) {
        if (who === current()) go(() => ['Contenido de TaskFlow', hint(e.message) + button('Volver', close)])
      }
    },
  }
  document.addEventListener('taskflow:firebase-auth-changed', bind)
  window.addEventListener('online', bind)
  document.addEventListener('taskflow:business', () => refresh().then(replaceRoot).catch(() => {}))
  window.addEventListener('pageshow', bind)
  window.addEventListener('pagehide', close)
  window.addEventListener('hashchange', bind)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) bind()
  })
  let queued = false
  function init() {
    mount()
    bind()
    new MutationObserver(() => {
      if (queued) return
      queued = true
      requestAnimationFrame(() => {
        queued = false
        if (current() !== uid) bind()
        else mount()
      })
    }).observe(document.body, { childList: true, subtree: true })
    setInterval(() => {
      if (current() !== uid || (uid && !home.routines)) bind()
      else reminders()
    }, 15000)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true })
  else init()
})()
