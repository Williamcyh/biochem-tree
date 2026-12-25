// 首页大树、阅读页、目录、搜索与页面切换
const POINTS = BIO.tree.flatMap(m => m.points.map(p => ({ ...p, m })))
const INDEX = new Map(POINTS.map((p, i) => [p.id, i]))
const main = $('#main')
const side = $('#side')
const BOOKS = { 上: '生化上：分子与信息', 下: '生化下：代谢' }

// ---------- 首页大树 ----------
const open = new Set(['root', 'book-上', 'book-下'])
function treeData() {
  return {
    id: 'root', t: '生物化学', kind: 'root',
    children: Object.keys(BOOKS).map(b => ({
      id: `book-${b}`, t: `生化${b}`, kind: 'book',
      children: BIO.tree.filter(m => m.book === b).map(m => ({
        id: `mod-${m.id}`, t: m.t, kind: 'mod', total: m.points.length, done: m.points.filter(p => BIO.store.done[p.id]).length,
        children: m.points.map(p => ({ id: p.id, t: p.t, kind: 'point' })),
      })),
    })),
  }
}

function home() {
  const last = POINTS[INDEX.get(BIO.store.last)]
  const done = POINTS.filter(p => BIO.store.done[p.id]).length
  if (last) open.add(`mod-${last.m.id}`)
  else open.add('mod-protein')
  const canvas = H('div', { class: 'tree' })
  main.className = 'home'
  main.replaceChildren(
    H('section', { class: 'hero dish' },
      H('div', {},
        H('h1', {}, '生物化学'),
        H('p', {}, `${BIO.tree.length} 个模块，${POINTS.length} 个知识点。点击细胞中的结构直接进入，也可以从第一点一路学到最后。`),
        H('div', { class: 'actions' },
          last ? H('a', { class: 'button hot', href: `#${last.id}` }, `继续：${last.t}`) : H('a', { class: 'button hot', href: `#${POINTS[0].id}` }, '从头开始学'),
          last && H('a', { class: 'button', href: `#${POINTS[0].id}` }, '从头开始'),
          H('a', { class: 'button', href: '#quiz' }, `刷题（${BIO.quiz.length} 道）`))),
      BIO.cell()),
    H('section', { class: 'chromosomes' },
      H('h2', {}, done ? `染色体进度：已学 ${done} / ${POINTS.length}` : '染色体进度'),
      H('p', { class: 'mute' }, '每个模块是一对染色体，每条带是一个知识点。学会后条带会显色，点击染色体继续学习。'),
      BIO.karyotype()),
    H('section', { class: 'forest', 'aria-label': '知识树' },
      H('div', { class: 'actions end' }, H('h2', {}, '知识树'),
        H('button', { class: 'link', onclick: () => { BIO.tree.forEach(m => open.add(`mod-${m.id}`)); grow(canvas) } }, '全部展开'),
        H('button', { class: 'link', onclick: () => { BIO.tree.forEach(m => open.delete(`mod-${m.id}`)); grow(canvas) } }, '全部收起')),
      canvas))
  canvas.shown = new Map()
  grow(canvas)
  BIO.watch(main)
  // 窄屏时细胞图可以左右滑动，先显示中间
  const holder = $('.cellbox', main)
  holder.scrollLeft = (holder.scrollWidth - holder.clientWidth) / 2
  new ResizeObserver(() => { if (canvas.isConnected && canvas.wide !== wide(canvas)) grow(canvas) }).observe(canvas)
}
const wide = canvas => canvas.clientWidth >= 720

function toggle(canvas, id) {
  if (open.has(id)) open.delete(id)
  else open.add(id)
  grow(canvas, id)
}

function nodeView(canvas, d) {
  if (d.kind === 'point') {
    return H('a', { class: `n point${BIO.store.done[d.id] ? ' done' : ''}`, href: `#${d.id}` }, d.t)
  }
  return H('button', { class: `n ${d.kind}`, type: 'button', 'data-id': d.id, onclick: () => toggle(canvas, d.id) },
    d.kind === 'mod' && BIO.glyph(d.id.slice(4), 22), H('span', {}, d.t), d.kind === 'mod' && H('small', {}, d.done ? `${d.done}/${d.total}` : d.total))
}

function grow(canvas, from) {
  canvas.wide = wide(canvas)
  if (!canvas.wide) return list(canvas)
  if (!canvas.layer) {
    canvas.classList.remove('narrow')
    canvas.layer = S('svg', { class: 'links', 'aria-hidden': 'true' })
    canvas.replaceChildren(canvas.layer)
    canvas.shown = new Map()
  }
  const root = d3.hierarchy(treeData(), d => (open.has(d.id) ? d.children : null))
  const gap = 44
  d3.tree().nodeSize([gap, 1]).separation((a, b) => (a.parent === b.parent ? 1 : 1.25))(root)
  const nodes = root.descendants()
  const top = Math.min(...nodes.map(n => n.x))
  const height = Math.max(...nodes.map(n => n.x)) - top + gap
  const W = canvas.clientWidth
  const columns = [0, 0.14, 0.28, 0.61].map(k => k * W)
  const target = new Map(nodes.map(n => [n.data.id, { x: columns[n.depth], y: n.x - top + gap / 2, n }]))
  const origin = from && (target.get(from) ?? canvas.shown.get(from))
  const items = []
  for (const [id, to] of target) {
    let item = canvas.shown.get(id)
    if (!item) {
      const start = origin ?? to
      item = { x: start.x, y: start.y, a: 0, el: nodeView(canvas, to.n.data), path: to.n.parent && S('path', {}) }
      canvas.append(item.el)
      if (item.path) canvas.layer.append(item.path)
      canvas.shown.set(id, item)
    }
    if (to.n.data.children && to.n.data.kind !== 'point') item.el.setAttribute('aria-expanded', open.has(id))
    item.parent = to.n.parent?.data.id
    items.push([item, item.x, item.y, item.a, to.x, to.y, 1])
  }
  for (const [id, item] of canvas.shown) {
    if (target.has(id)) continue
    const end = origin ?? item
    items.push([item, item.x, item.y, item.a, end.x, end.y, 0, id])
  }
  // 宽度统一在动画开始前读取，动画过程中只写入 transform
  for (const [, item] of canvas.shown) item.width = item.el.offsetWidth
  const begin = performance.now()
  const time = calm.matches || document.hidden ? 0 : 560
  const token = canvas.token = {}
  const place = now => {
    if (canvas.token !== token) return
    const t = time ? clamp((now - begin) / time, 0, 1) : 1
    const e = 1 - (1 - t) ** 4
    for (const [item, x0, y0, a0, x1, y1, a1] of items) {
      item.x = mix(x0, x1, e)
      item.y = mix(y0, y1, e)
      item.a = mix(a0, a1, e)
      item.el.style.transform = `translate(${item.x.toFixed(1)}px,${item.y.toFixed(1)}px) translateY(-50%)`
      item.el.style.opacity = item.a.toFixed(2)
    }
    for (const [item] of items) {
      const p = canvas.shown.get(item.parent)
      if (!item.path || !p) continue
      const x = p.x + p.width
      const c = (x + item.x) / 2
      item.path.setAttribute('d', `M${x.toFixed(1)},${p.y.toFixed(1)}C${c.toFixed(1)},${p.y.toFixed(1)} ${c.toFixed(1)},${item.y.toFixed(1)} ${item.x.toFixed(1)},${item.y.toFixed(1)}`)
      item.path.style.opacity = item.a.toFixed(2)
    }
    if (t < 1) return requestAnimationFrame(place)
    for (const [item, , , , , , a, id] of items) {
      if (a) continue
      item.el.remove()
      item.path?.remove()
      canvas.shown.delete(id)
    }
  }
  canvas.style.height = `${height}px`
  canvas.layer.setAttribute('width', W)
  canvas.layer.setAttribute('height', height)
  place(begin)
}

// 窄屏使用缩进列表
function list(canvas) {
  canvas.layer = null
  canvas.classList.add('narrow')
  canvas.style.height = ''
  const branch = d => H('li', {}, nodeView(canvas, d),
    d.children && open.has(d.id) && H('ul', {}, d.children.map(branch)))
  canvas.replaceChildren(H('ul', {}, treeData().children.map(branch)))
  $$('button.n', canvas).forEach(b => b.setAttribute('aria-expanded', open.has(b.dataset.id)))
}

// ---------- 目录 ----------
function buildSide() {
  side.replaceChildren(...Object.entries(BOOKS).flatMap(([b, name]) => [
    H('h2', {}, name),
    ...BIO.tree.filter(m => m.book === b).map(m => H('details', { 'data-m': m.id },
      H('summary', {}, BIO.glyph(m.id, 22), m.t),
      H('ul', {}, m.points.map(p => H('li', {}, H('a', { href: `#${p.id}`, 'data-p': p.id, class: BIO.store.done[p.id] ? 'done' : '' }, p.t)))))),
  ]))
}
function markSide(id) {
  $('a[aria-current]', side)?.removeAttribute('aria-current')
  const link = $(`a[data-p="${id}"]`, side)
  link.setAttribute('aria-current', 'page')
  link.closest('details').open = true
  const box = link.getBoundingClientRect()
  const frame = side.getBoundingClientRect()
  if (box.top < frame.top + 40 || box.bottom > frame.bottom - 40) side.scrollTop += box.top - frame.top - frame.height / 2
}
function drawer(show) {
  document.body.classList.toggle('drawer', show)
  $('#menu').setAttribute('aria-expanded', show)
}
$('#menu').onclick = () => drawer(!document.body.classList.contains('drawer'))
$('#shade').onclick = () => drawer(false)

// ---------- 阅读页 ----------
function relations(p) {
  const list = p.r.map(id => POINTS[INDEX.get(id)]).sort((a, b) => (a.m === p.m) - (b.m === p.m)).slice(0, 10)
  if (!list.length) return null
  const left = list.filter((_, i) => i % 2 === 0)
  const right = list.filter((_, i) => i % 2 === 1)
  const rows = left.length
  const row = 56
  const height = rows * row
  const curve = (i, count, dir) => {
    const y = (height - count * row) / 2 + i * row + row / 2
    return S('path', { d: dir < 0 ? `M0,${y}C60,${y} 40,${height / 2} 100,${height / 2}` : `M0,${height / 2}C60,${height / 2} 40,${y} 100,${y}`, 'vector-effect': 'non-scaling-stroke' })
  }
  const wires = (items, dir) => S('svg', { viewBox: `0 0 100 ${height}`, preserveAspectRatio: 'none', height, 'aria-hidden': 'true' }, items.map((_, i) => curve(i, items.length, dir)))
  const column = items => H('div', { class: 'col' }, items.map(q => H('a', { href: `#${q.id}` }, q.t, H('small', {}, q.m.t))))
  return H('section', { class: 'relations' }, H('h2', {}, '知识关联'),
    H('div', { class: 'net' }, column(left), wires(left, -1), H('b', {}, p.t), wires(right, 1), column(right)))
}

// 网课播放器：B 站官方嵌入播放器。点击封面后载入并从对应时间自动播放
let framed = true
function theater(p) {
  if (!p.v.length) return null
  const stage = H('div', { class: 'screen' })
  const label = H('p', { class: 'mute' })
  const hint = H('p', { class: 'mute', role: 'status' })
  const outside = H('a', { target: '_blank', rel: 'noopener' })
  let at = 0
  let playing = false
  const show = i => {
    at = i
    const v = p.v[i]
    const start = () => { playing = true; show(at); $('iframe', stage)?.focus() }
    label.textContent = `${v.name}，${v.from}–${v.to}。时间依据字幕定位，可能有约一分钟误差。`
    outside.href = v.url
    outside.textContent = `在 B 站观看 ${v.from}–${v.to}`
    hint.textContent = playing && framed ? '首次载入可能需要一些时间。手机上如果出现播放按钮，请再点一次。' : ''
    stage.replaceChildren(!framed ? H('div', { class: 'blocked' }, H('p', {}, '当前网站禁止嵌入外部视频，请使用下方链接观看。'))
      : playing ? H('iframe', { src: v.src, title: `${p.t}：${v.name}`, allow: 'autoplay; fullscreen; encrypted-media; picture-in-picture', scrolling: 'no', sandbox: 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation' })
        : H('button', { type: 'button', class: 'cover', onclick: start },
          S('svg', { viewBox: '0 0 64 64', 'aria-hidden': 'true' }, S('circle', { cx: 32, cy: 32, r: 31 }), S('path', { d: 'M26,20L46,32L26,44Z' })),
          H('b', {}, `播放 ${v.from}–${v.to}`), H('span', {}, v.name)))
  }
  const node = H('section', { class: 'theater' }, H('h2', {}, '网课讲解'),
    p.v.length > 1 && BIO.segment(p.v.map((v, i) => [i, `片段 ${i + 1}　${v.from}–${v.to}`]), 0, i => show(+i)), stage, hint, label, H('p', {}, outside))
  node.mount = () => show(at)
  return node
}
// claude.ai 等网站的安全策略会拦截外部 iframe，此时改为显示说明
document.addEventListener('securitypolicyviolation', e => {
  if (!framed || !e.blockedURI.startsWith('https://player.bilibili.com')) return
  framed = false
  $('.theater', main)?.mount()
})

function article(p) {
  const i = INDEX.get(p.id)
  const prev = POINTS[i - 1]
  const next = POINTS[i + 1]
  const quizzes = BIO.quiz.filter(q => q.p === p.id && q.src === '知识点练习')
  const more = BIO.quiz.filter(q => q.p === p.id && q.src !== '知识点练习').length
  const check = H('button', { class: 'button check', type: 'button' })
  const paint = () => {
    check.textContent = BIO.store.done[p.id] ? '已学会 ✓' : '标记为已学会'
    check.setAttribute('aria-pressed', !!BIO.store.done[p.id])
    $(`a[data-p="${p.id}"]`, side).classList.toggle('done', !!BIO.store.done[p.id])
  }
  check.onclick = () => {
    if (BIO.store.done[p.id]) delete BIO.store.done[p.id]
    else { BIO.store.done[p.id] = 1; BIO.burst(check) }
    BIO.save()
    paint()
    paintDock(p)
  }
  paint()
  const node = H('article', { id: p.id, 'data-i': i },
    H('header', {},
      BIO.drift([p.m.id, 'atp', p.m.id, 'virus', p.m.id, 'bacterium']),
      H('p', { class: 'where' }, BIO.glyph(p.m.id, 26), `生化${p.m.book}　${p.m.t}`),
      H('h1', {}, p.t), H('p', { class: 'en', lang: 'en' }, p.en),
      H('p', { class: 'core' }, H('mark', {}, p.s))),
    theater(p),
    H('div', { class: 'body', html: BIO.html[p.id] }),
    quizzes.length > 0 && H('section', { class: 'self' }, H('h2', {}, '检查自己'), quizzes.map(q => BIO.question(q, {}))),
    relations(p),
    H('footer', {},
      check,
      more > 0 && H('a', { class: 'button', href: `#quiz-${p.id}` }, `本节课件习题（${more} 道）`),
      BIO.walker(),
      H('div', { class: 'pager' },
        prev ? H('a', { href: `#${prev.id}` }, H('small', {}, '上一个'), prev.t) : H('span'),
        next ? H('a', { href: `#${next.id}` }, H('small', {}, '下一个'), next.t) : H('a', { href: '#quiz' }, H('small', {}, '全部学完'), '去刷题'))))
  $$('aside.box', node).forEach(b => $('h4', b).prepend(BIO.glyph(b.classList[1], 26)))
  return node
}

// ---------- 知识点切换 ----------
// 底部切换条：左右为相邻知识点，中间圆点为本模块全部知识点
const dock = $('#dock')
function paintDock(p) {
  const i = INDEX.get(p.id)
  const list = p.m.points
  const at = list.findIndex(q => q.id === p.id)
  const dots = $('.dots', dock)
  if (dots.dataset.m !== p.m.id) {
    dots.dataset.m = p.m.id
    dots.replaceChildren(...list.map(q => H('a', { href: `#${q.id}`, title: q.t, 'aria-label': q.t })))
  }
  $$('a', dots).forEach((a, n) => {
    a.classList.toggle('done', !!BIO.store.done[list[n].id])
    if (n === at) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  })
  $('.count', dock).textContent = `${at + 1} / ${list.length}`
  for (const [link, q, word] of [[$('.prev', dock), POINTS[i - 1], '上一个'], [$('.next', dock), POINTS[i + 1], '下一个']]) {
    link.classList.toggle('none', !q)
    if (q) link.href = `#${q.id}`
    else link.removeAttribute('href')
    link.setAttribute('aria-label', q ? `${word}：${q.t}` : `没有${word}知识点`)
    $('span', link).textContent = q ? q.t : ''
  }
}

let current = ''
async function read(id) {
  const p = POINTS[INDEX.get(id)]
  await BIO.need(p.m.id)
  if (location.hash.slice(1) !== id) return
  if (current === id) return scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' })
  const kind = !current ? 'open' : INDEX.get(id) > INDEX.get(current) ? 'next' : 'prev'
  current = id
  BIO.store.last = id
  BIO.save()
  // 切换条与目录立即响应，连续点击时不必等待过渡
  markSide(id)
  paintDock(p)
  await swap(() => {
    document.body.classList.add('reading')
    main.className = 'reader'
    main.replaceChildren(article(p))
    BIO.watch(main)
    scrollTo(0, 0)
    BIO.tutor.follow()
    follow()
  }, kind)
  if (current !== id) return
  $('.theater', main)?.mount()
  // 提前载入相邻知识点的正文，切换时无需等待
  for (const q of [POINTS[INDEX.get(id) + 1], POINTS[INDEX.get(id) - 1]]) if (q) BIO.need(q.m.id)
}

// 键盘左右方向键与触屏左右滑动切换知识点
const step = d => {
  // 网址先于正文更新，连续按键时以网址为准
  const q = POINTS[INDEX.get(location.hash.slice(1)) + d]
  if (q) location.hash = q.id
}
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || !dialog.hidden || e.target.closest?.('input, textarea, select, .scroll, .track, .tutor')) return
  if (e.key === 'ArrowRight') step(1)
  if (e.key === 'ArrowLeft') step(-1)
})
let touch = null
main.addEventListener('touchstart', e => {
  const free = e.touches.length === 1 && !e.target.closest('.scroll, .player, .live, .katex-display, input, textarea')
  touch = free ? [e.touches[0].clientX, e.touches[0].clientY] : null
}, { passive: true })
main.addEventListener('touchend', e => {
  if (!touch) return
  const x = e.changedTouches[0].clientX - touch[0]
  const y = e.changedTouches[0].clientY - touch[1]
  touch = null
  if (Math.abs(x) > 70 && Math.abs(y) < 45) step(x < 0 ? 1 : -1)
}, { passive: true })

// 滚动时更新本页阅读进度
function follow() {
  if (!current) return
  const progress = clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight), 0, 1)
  $('#read').style.transform = `scaleX(${progress})`
  if (innerWidth >= 1200) BIO.helix(progress, scrollY * 0.004)
}
let queued = false
const later = () => {
  if (queued) return
  queued = true
  requestAnimationFrame(() => { queued = false; follow() })
}
addEventListener('scroll', later, { passive: true })
addEventListener('resize', later)

// ---------- 搜索 ----------
const dialog = $('#search')
const query = $('#query')
const hits = $('#hits')
const haystack = POINTS.map(p => [p.t, p.en, p.k.join(' '), p.s, p.m.t].map(s => s.toLowerCase()))
function find() {
  const words = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const found = words.length ? haystack.map((fields, i) => {
    let score = 0
    for (const w of words) {
      const f = fields.findIndex(text => text.includes(w))
      if (f < 0) return [0, i]
      score += 10 - f
    }
    return [score, i]
  }).filter(r => r[0]).sort((a, b) => b[0] - a[0]).slice(0, 12) : []
  hits.replaceChildren(...found.map(([, i]) => H('li', {}, H('a', { href: `#${POINTS[i].id}` }, POINTS[i].t, H('small', {}, POINTS[i].s)))))
  if (words.length && !found.length) hits.append(H('li', { class: 'mute' }, '没有找到，换一个关键词试试'))
}
function searchBox(show) {
  dialog.hidden = !show
  if (show) { query.value = ''; find(); query.focus() }
}
query.oninput = find
query.onkeydown = e => { if (e.key === 'Enter') $('a', hits)?.click() }
$('#find').onclick = () => searchBox(true)
dialog.onclick = e => { if (e.target === dialog || e.target.closest('a')) searchBox(false) }
addEventListener('keydown', e => {
  if (e.key === 'Escape') { searchBox(false); drawer(false) }
  if (e.key === '/' && !e.target.matches('input, textarea')) { e.preventDefault(); searchBox(true) }
})

// ---------- 页面切换 ----------
function route() {
  const hash = location.hash.slice(1) || 'home'
  if (hash === 'main') return
  drawer(false)
  const quiz = hash === 'quiz' || hash.startsWith('quiz-')
  const point = INDEX.has(hash)
  $$('[data-nav]').forEach(a => a.setAttribute('aria-current', (a.dataset.nav === 'quiz') === quiz ? 'page' : 'false'))
  if (point) return read(hash)
  current = ''
  swap(() => {
    document.body.classList.remove('reading')
    if (quiz) BIO.quizPage(main, hash.slice(5))
    else home()
    BIO.tutor.follow()
    scrollTo(0, 0)
  })
}
history.scrollRestoration = 'manual'
addEventListener('hashchange', route)
buildSide()
route()
const hot = window.claude?.hot
hot?.snapshot(BIO.snapshot)
if (hot?.ready) hot.ready(BIO.resume)
else BIO.resume(hot?.data)
