// 公共工具：数据载入、DOM 创建、学习记录、动画调度
const BIO = {
  html: {}, note: {}, waiting: {}, draw: {}, scenes: {}, plots: {}, tools: {},
  load(id, points) {
    for (const p of points) { BIO.html[p.id] = p.html; BIO.note[p.id] = p.note }
    BIO.waiting[id].done()
  },
  // 每个模块的正文在第一次阅读时才载入
  need(id) {
    if (!BIO.waiting[id]) {
      const slot = BIO.waiting[id] = {}
      slot.promise = new Promise((done, fail) => {
        slot.done = done
        const script = document.createElement('script')
        script.src = `data/${id}.js`
        script.onerror = () => fail(new Error(`模块载入失败: ${id}`))
        document.head.append(script)
      })
    }
    return BIO.waiting[id].promise
  },
}
window.BIO = BIO

const $ = (selector, root = document) => root.querySelector(selector)
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)]

function fill(node, attrs, children) {
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value === undefined || value === false) continue
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value)
    else if (key === 'html') node.innerHTML = value
    else node.setAttribute(key, value === true ? '' : value)
  }
  node.append(...children.flat().filter(c => c !== undefined && c !== null && c !== false))
  return node
}
const H = (tag, attrs, ...children) => fill(document.createElement(tag), attrs, children)
// 逐帧绘制期间 S 只返回描述数据，由 patch 写入已有节点
let drawing = false
const S = (tag, attrs, ...children) => (drawing ? { tag, attrs, children } : fill(document.createElementNS('http://www.w3.org/2000/svg', tag), attrs, children))
const T = (x, y, text, cls = '', attrs = {}) => S('text', { x, y, class: cls, ...attrs }, String(text))

const calm = matchMedia('(prefers-reduced-motion: reduce)')

BIO.frame = (fn, time, dt) => {
  drawing = true
  try { fn(time, dt) } finally { drawing = false }
}
const blank = v => v === undefined || v === null || v === false
function build({ tag, attrs, children }) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const key in attrs) if (!blank(attrs[key])) node.setAttribute(key, attrs[key])
  node.drawn = attrs ?? {}
  update(node, children)
  return node
}
function update(parent, list) {
  let old = parent.firstChild
  for (const next of list.flat()) {
    if (blank(next)) continue
    if (!old) { parent.append(next.tag ? build(next) : next); continue }
    const after = old.nextSibling
    if (!next.tag) {
      if (old.nodeType !== 3) old.replaceWith(next)
      else if (old.data !== next) old.data = next
    } else if (old.nodeName !== next.tag || !old.drawn) old.replaceWith(build(next))
    else {
      const last = old.drawn
      const attrs = next.attrs ?? {}
      for (const key in attrs) if (attrs[key] !== last[key]) blank(attrs[key]) ? old.removeAttribute(key) : old.setAttribute(key, attrs[key])
      for (const key in last) if (!(key in attrs)) old.removeAttribute(key)
      old.drawn = attrs
      update(old, next.children)
    }
    old = after
  }
  while (old) { const after = old.nextSibling; old.remove(); old = after }
}

// 重绘时沿用已有节点，只写入变化的属性
function patch(parent, nodes) {
  if (drawing) return update(parent, nodes)
  nodes.forEach((next, i) => {
    const old = parent.childNodes[i]
    if (!old) parent.append(next)
    else if (old.nodeName !== next.nodeName) old.replaceWith(next)
    else if (old.nodeType === 3) { if (old.data !== next.data) old.data = next.data }
    else {
      for (const { name, value } of next.attributes) if (old.getAttribute(name) !== value) old.setAttribute(name, value)
      if (old.attributes.length > next.attributes.length) for (const { name } of [...old.attributes]) if (!next.hasAttribute(name)) old.removeAttribute(name)
      patch(old, [...next.childNodes])
    }
  })
  while (parent.childNodes.length > nodes.length) parent.lastChild.remove()
}

// 切换页面：新页面从点击位置展开，类似囊泡与膜融合
addEventListener('pointerdown', e => {
  document.documentElement.style.setProperty('--x', `${e.clientX}px`)
  document.documentElement.style.setProperty('--y', `${e.clientY}px`)
}, { capture: true, passive: true })
// kind：open 由点击位置展开，next 与 prev 为知识点左右滑动；过渡结束后 Promise 完成
async function swap(update, kind = 'open') {
  // 首次载入时主区域没有内容，直接显示
  if (!$('main').childElementCount || calm.matches || document.hidden) return update()
  if (!document.startViewTransition) {
    update()
    return enter($('main'), kind === 'prev' ? -60 : 60)
  }
  document.documentElement.dataset.go = kind
  const change = document.startViewTransition(update)
  // 连续快速点击时浏览器会跳过前一次过渡，页面内容仍会更新
  change.ready.catch(() => {})
  await change.finished
}
const enter = (node, x = 18) => {
  if (!calm.matches) node.animate([{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' })
}

// 部分嵌入环境禁止访问 localStorage，此时记录只保留到页面关闭
const KEY = 'bio-tree'
BIO.store = { done: {}, last: '', quiz: {}, star: {}, runs: {} }
try {
  Object.assign(BIO.store, JSON.parse(localStorage.getItem(KEY)))
  BIO.persistent = true
} catch (error) {
  BIO.persistent = false
}
BIO.save = () => {
  if (BIO.persistent) localStorage.setItem(KEY, JSON.stringify(BIO.store))
}
// 同时打开多个标签页时共用最新记录
addEventListener('storage', e => { if (e.key === KEY && e.newValue) Object.assign(BIO.store, JSON.parse(e.newValue)) })

// 图形进入视口附近才绘制，离开视口后暂停动画
const frames = new Map()
const watcher = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting && !target.dataset.ready) {
      target.dataset.ready = '1'
      const spec = target.dataset.spec && JSON.parse(target.dataset.spec)
      if (spec) BIO.draw[spec.type](target, spec)
    }
    const still = calm.matches
    for (const svg of target.matches('svg') ? [target] : $$('svg', target)) {
      if (isIntersecting && !still) svg.unpauseAnimations()
      else svg.pauseAnimations()
    }
    target.classList.toggle('still', !isIntersecting)
    const loop = frames.get(target)
    if (loop) loop.on = isIntersecting
  }
  tick()
}, { rootMargin: '240px 0px' })
BIO.watch = root => $$('.player, .live, svg.flow, .drift, svg.bio', root).filter(node => !node.parentElement.closest('.live')).forEach(node => watcher.observe(node))

let running = false
function tick() {
  if (running) return
  running = true
  requestAnimationFrame(function step(now) {
    let any = false
    for (const [node, loop] of frames) {
      if (!node.isConnected) { frames.delete(node); continue }
      if (!loop.on) continue
      any = true
      const dt = Math.min(50, now - (loop.last ?? now)) / 1000
      loop.last = now
      loop.time += dt
      BIO.frame(loop.fn, loop.time, dt)
    }
    if (any) requestAnimationFrame(step)
    else running = false
  })
}
// fn(累计秒数, 间隔秒数)；用户要求减少动态效果时只绘制一帧
BIO.loop = (node, fn) => {
  BIO.frame(fn, 1.2, 0)
  if (calm.matches) return
  frames.set(node, { fn, time: 1.2, on: true })
  tick()
}

BIO.segment = (options, value, pick) => {
  const group = H('div', { class: 'segment', role: 'group' })
  const set = v => $$('button', group).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(v)))
  for (const [v, name] of options) group.append(H('button', { type: 'button', 'data-v': v, onclick: () => { set(v); pick(v) } }, name))
  set(value)
  return group
}
BIO.slider = (name, min, max, step, value, format, input) => {
  const out = H('output', {}, format(value))
  const range = H('input', { type: 'range', min, max, step, value, 'aria-label': name })
  range.addEventListener('input', () => { out.textContent = format(+range.value); input(+range.value) })
  return H('label', { class: 'slider' }, H('span', {}, name), range, out)
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
