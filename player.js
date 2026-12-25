// 反应途径播放器（path）、循环播放器（cycle）与膜示意图（mem）
const COUNTERS = { atp: 'ATP', nadh: 'NADH', fadh2: 'FADH₂', nadph: 'NADPH', acoa: '乙酰 CoA' }

function transport(count, go) {
  let timer = 0
  const play = H('button', { type: 'button', class: 'button hot' }, '播放')
  const stop = () => { clearInterval(timer); timer = 0; play.textContent = '播放' }
  play.onclick = () => {
    if (timer) return stop()
    play.textContent = '暂停'
    go(1, true)
    timer = setInterval(() => { if (!play.isConnected || go(1, true) === false) stop() }, 2600)
  }
  const step = d => () => { stop(); go(d) }
  const at = H('span', { class: 'at' })
  const bar = H('div', { class: 'controls' },
    H('button', { type: 'button', class: 'button', onclick: step(-1) }, '上一步'), play,
    H('button', { type: 'button', class: 'button', onclick: step(1) }, '下一步'), at)
  return { bar, stop, at: i => { at.textContent = `${i + 1} / ${count}` } }
}

function detail(spec) {
  const node = H('div', { class: 'detail', 'aria-live': 'polite' })
  const used = Object.keys(COUNTERS).filter(k => spec.steps.some(s => s[k]))
  return {
    node,
    show(i) {
      const s = spec.steps[i]
      const next = spec.steps[i + 1] ?? (spec.type === 'cycle' ? spec.steps[0] : null)
      node.replaceChildren(
        ...[s.g && H('p', { class: 'group' }, s.g),
          H('h4', {}, s.f),
          s.svg && H('div', { class: 'molbox', html: s.svg }),
          s.e && H('p', { class: 'enzyme' }, H('b', {}, s.e), next ? ` → ${next.f}` : ''),
          H('p', {}, s.n),
          (s.i || s.o) && H('dl', {}, s.i && [H('dt', {}, '进入'), H('dd', { class: 'in' }, s.i)], s.o && [H('dt', {}, '离开'), H('dd', { class: 'out' }, s.o)]),
          used.length > 0 && H('div', { class: 'counters' }, used.map(k => {
            const sum = spec.steps.slice(0, i + 1).reduce((n, x) => n + (x[k] ?? 0), 0)
            return H('span', { class: s[k] ? 'changed' : '' }, COUNTERS[k], H('b', {}, sum > 0 ? `+${sum}` : String(sum).replace('-', '−')))
          }))].filter(Boolean))
      for (const child of node.children) enter(child, 12)
    },
  }
}

BIO.draw.path = (el, spec) => {
  let i = 0
  const panel = detail(spec)
  const rows = spec.steps.map((s, k) => H('button', { type: 'button', class: 'row', onclick: () => { control.stop(); go(k - i) } },
    H('span', { class: 'mol' }, s.f), s.e && H('span', { class: 'by' }, s.e)))
  const track = H('div', { class: 'track' }, rows)
  const go = (d, auto) => {
    const to = i + d
    if (to >= spec.steps.length) {
      if (auto) { i = 0; paint(); return false }
      return false
    }
    i = Math.max(0, to)
    paint()
    return i < spec.steps.length - 1 || !auto
  }
  const control = transport(spec.steps.length, go)
  const paint = () => {
    rows.forEach((r, k) => {
      r.classList.toggle('past', k < i)
      r.setAttribute('aria-current', k === i ? 'step' : 'false')
    })
    const r = rows[i]
    track.scrollTo({ top: r.offsetTop - track.clientHeight / 2 + r.offsetHeight / 2, behavior: calm.matches ? 'auto' : 'smooth' })
    panel.show(i)
    control.at(i)
  }
  el.append(H('div', { class: 'split' }, track, panel.node), control.bar)
  paint()
}

BIO.draw.cycle = (el, spec) => {
  let i = 0
  const n = spec.steps.length
  const angle = k => (k / n) * 2 * Math.PI - Math.PI / 2
  const spot = a => [50 + 36 * Math.cos(a), 50 + 40 * Math.sin(a)]
  const arcs = spec.steps.map((_, k) => {
    const pts = Array.from({ length: 13 }, (_, j) => spot(angle(k + j / 12)))
    return S('path', { d: `M${pts.map(p => p.map(v => v.toFixed(2)).join()).join('L')}`, 'vector-effect': 'non-scaling-stroke' })
  })
  const nodes = spec.steps.map((s, k) => {
    const [x, y] = spot(angle(k))
    return H('button', { type: 'button', class: 'stop', style: `left:${x}%;top:${y}%`, onclick: () => { control.stop(); move(k) } }, s.f)
  })
  const token = H('i', { class: 'token' })
  const center = H('div', { class: 'center' })
  const ring = H('div', { class: `ring${n > 5 ? ' tall' : ''}` }, S('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, arcs), nodes, center, token)
  const panel = detail(spec)
  let run = null
  const place = a => {
    const [x, y] = spot(a)
    token.style.left = `${x}%`
    token.style.top = `${y}%`
  }
  // 标记沿当前反应的弧线移动
  const travel = () => {
    const id = run = {}
    const begin = performance.now()
    const from = i
    if (calm.matches) return place(angle(from + 0.5))
    requestAnimationFrame(function step(now) {
      if (run !== id || !token.isConnected) return
      const t = clamp((now - begin) / 1500, 0, 1)
      place(angle(from + (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)))
      if (t < 1) requestAnimationFrame(step)
    })
  }
  const move = k => {
    i = (k + n) % n
    nodes.forEach((b, j) => b.setAttribute('aria-current', j === i ? 'step' : 'false'))
    arcs.forEach((a, j) => a.classList.toggle('on', j === i))
    center.textContent = spec.steps[i].e
    panel.show(i)
    control.at(i)
    travel()
    return true
  }
  const control = transport(n, d => move(i + d))
  el.append(ring, panel.node, control.bar)
  move(0)
}

let serial = 0
BIO.draw.mem = (el, spec) => {
  const id = `m${++serial}`
  const svg = S('svg', { class: 'scene', viewBox: '0 -124 720 248', role: 'img', 'aria-label': spec.cap },
    S('defs', {}, S('pattern', { id, width: 13, height: 50, y: -25, patternUnits: 'userSpaceOnUse' },
      S('path', { class: 'tail', d: 'M4,9V23M9,9V23M4,41V27M9,41V27' }),
      S('circle', { class: 'head', cx: 6.5, cy: 5.5, r: 5 }), S('circle', { class: 'head', cx: 6.5, cy: 44.5, r: 5 }))),
    S('rect', { class: 'side-top', x: 0, y: -124, width: 720, height: 99 }),
    S('rect', { x: 0, y: -25, width: 720, height: 50, fill: `url(#${id})` }),
    T(12, -106, spec.top, 'place'), T(12, 118, spec.bot, 'place'))
  const label = []
  for (const p of spec.parts) {
    const c = `part c${p.c}`
    const box = { low: [14, 48], top: [-62, 36], ball: [-15, 30] }[p.k] ?? [-44, 88]
    const w = p.k === 'ball' || p.n.length < 3 ? 48 : 34 + p.n.length * 11
    svg.append(S('rect', { class: c, x: p.x - w / 2, y: box[0], width: w, height: box[1], rx: p.k ? 15 : 18 }))
    label.push(T(p.x, box[0] + box[1] / 2 + 5, p.n, 'part-name'))
    if (p.s) label.push(T(p.x, p.k === 'top' ? -72 : p.k === 'low' ? 78 : p.k === 'ball' ? 42 : 60, p.s, 'part-note'))
  }
  const tokens = spec.moves.map((m, k) => {
    const d = m.p.length === 2 ? `M${m.p.join('L')}`
      : m.p.slice(1, -1).reduce((path, q, j, inner) => {
        const next = inner[j + 1]
        const end = next ? [(q[0] + next[0]) / 2, (q[1] + next[1]) / 2] : m.p.at(-1)
        return `${path}Q${q} ${end}`
      }, `M${m.p[0]}`)
    svg.append(S('path', { class: 'lane', d }))
    const w = [...m.l].reduce((n, ch) => n + (/[\u2e80-\u9fff]/.test(ch) ? 13 : 7.5), 12)
    const begin = `${(-k * 0.7).toFixed(1)}s`
    const dur = `${m.d ?? 3.6}s`
    return S('g', { class: `token c${m.c}`, transform: calm.matches ? `translate(${m.p[0]})` : undefined },
      S('rect', { x: -w / 2, y: -11, width: w, height: 22, rx: 11 }), T(0, 4.5, m.l),
      !calm.matches && S('animateMotion', { path: d, dur, begin, repeatCount: 'indefinite', calcMode: 'spline', keyTimes: '0;1', keySplines: '.4 0 .6 1' }),
      !calm.matches && S('animate', { attributeName: 'opacity', values: '0;1;1;0', keyTimes: '0;.12;.86;1', dur, begin, repeatCount: 'indefinite' }))
  })
  svg.append(...label, ...tokens, ...(spec.notes ?? []).map(t => T(t.x, t.y, t.t, 'part-note')))
  el.append(H('div', { class: 'scroll' }, svg))
}
