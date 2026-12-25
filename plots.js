// 可调节的曲线图
const signed = (v, digits = 1) => (v > 0 ? '+' : '') + v.toFixed(digits).replace('-', '−')
const plainNumber = digits => v => v.toFixed(digits).replace('-', '−')

// 每个图提供 controls（滑块等）与 view(state)，view 返回坐标范围、曲线、标记和文字读数
BIO.draw.plot = (el, spec) => {
  const def = BIO.plots[spec.name]
  const state = { ...def.state }
  const stage = H('div', { class: 'stage' })
  const readout = H('p', { class: 'readout', 'aria-live': 'polite' })
  const paint = () => {
    const v = def.view(state)
    patch(stage, [chart(v, stage.clientWidth || 640)])
    readout.innerHTML = v.read ?? ''
  }
  const panel = H('div', { class: 'panel' }, def.controls.map(([key, name, ...rest]) => {
    const set = value => { state[key] = value; paint() }
    return Array.isArray(rest[0])
      ? BIO.segment(rest[0], state[key], set)
      : BIO.slider(name, rest[0], rest[1], rest[2], state[key], rest[3], set)
  }))
  el.append(stage, readout, panel)
  paint()
  let width = stage.clientWidth
  new ResizeObserver(() => { if (stage.clientWidth !== width) { width = stage.clientWidth; paint() } }).observe(stage)
}

function chart(v, width) {
  const W = Math.min(width, 720)
  const h = 300
  const [l, r, t, b] = [50, 16, 26, 44]
  const [x0, x1] = v.x
  const [y0, y1] = v.y
  const px = x => l + ((x - x0) / (x1 - x0)) * (W - l - r)
  const py = y => h - b - ((y - y0) / (y1 - y0)) * (h - t - b)
  const svg = S('svg', { class: 'chart', viewBox: `0 0 ${W} ${h}`, width: W, height: h, role: 'img', 'aria-label': `${v.xl} 与 ${v.yl} 的关系曲线` })
  for (const x of v.xt ?? []) svg.append(S('path', { class: 'grid', d: `M${px(x)},${t}V${h - b}` }), T(px(x), h - b + 17, v.xf ? v.xf(x) : String(x).replace('-', '−'), 'tick'))
  for (const y of v.yt ?? []) svg.append(S('path', { class: 'grid', d: `M${l},${py(y)}H${W - r}` }), T(l - 7, py(y) + 4, String(y).replace('-', '−'), 'tick end'))
  if (v.band) svg.append(S('rect', { class: 'band', x: l, width: W - l - r, y: py(v.band[1]), height: py(v.band[0]) - py(v.band[1]) }))
  svg.append(S('path', { class: 'axis', d: `M${l},${t}V${h - b}H${W - r}` }))
  if (y0 < 0 && y1 > 0) svg.append(S('path', { class: 'axis thin', d: `M${l},${py(0)}H${W - r}` }))
  if (x0 < 0 && x1 > 0) svg.append(S('path', { class: 'axis thin', d: `M${px(0)},${t}V${h - b}` }))
  for (const c of v.curves) {
    const pts = []
    const [from, to] = c.range ?? v.x
    for (let i = 0; i <= 160; i++) {
      const x = from + ((to - from) * i) / 160
      const y = c.f(x)
      if (y >= y0 - 1e-9 && y <= y1 + 1e-9) pts.push(`${px(x).toFixed(1)},${py(y).toFixed(1)}`)
    }
    svg.append(S('path', { class: `curve c${c.c}${c.dash ? ' dash' : ''}`, d: `M${pts.join('L')}` }))
  }
  for (const m of v.marks ?? []) {
    if (m.v !== undefined) svg.append(S('path', { class: 'guide', d: `M${px(m.v)},${t}V${h - b}` }))
    if (m.h !== undefined) svg.append(S('path', { class: 'guide', d: `M${l},${py(m.h)}H${W - r}` }))
    if (m.p) svg.append(S('circle', { class: `mark c${m.c ?? 4}`, cx: px(m.p[0]), cy: py(clamp(m.p[1], y0, y1)), r: 6 }))
  }
  // 图例集中在顶部，避免与曲线重叠
  let lx = l + 4
  for (const c of v.curves.filter(c => c.n)) {
    svg.append(S('path', { class: `curve c${c.c}${c.dash ? ' dash' : ''}`, d: `M${lx},12h18` }), T(lx + 23, 16, c.n, 'legend'))
    lx += 40 + [...c.n].reduce((n, ch) => n + (/[\u2e80-\u9fff]/.test(ch) ? 13 : 7.5), 0)
  }
  svg.append(T((l + W - r) / 2, h - 7, v.xl, 'label'), T(14, (h - b + t) / 2, v.yl, 'label', { transform: `rotate(-90 14 ${(h - b + t) / 2})` }))
  return svg
}

BIO.plots.buffer = {
  state: { pka: 4.76, x: 0.5 },
  controls: [['pka', '弱酸的 pKa', 3, 11, 0.01, plainNumber(2)], ['x', '加入的 OH⁻（当量）', 0.01, 0.99, 0.01, plainNumber(2)]],
  view({ pka, x }) {
    const f = q => pka + Math.log10(q / (1 - q))
    return {
      x: [0, 1], y: [0, 14], xt: [0, 0.25, 0.5, 0.75, 1], yt: [0, 2, 4, 6, 8, 10, 12, 14], xl: '加入 OH⁻（当量）', yl: 'pH',
      band: [pka - 1, pka + 1], curves: [{ f, c: 1, range: [0.001, 0.999] }], marks: [{ p: [x, f(x)] }],
      read: `pH = <b>${f(x).toFixed(2)}</b>，[A⁻] : [HA] = ${(x / (1 - x)).toFixed(2)}。色带为有效缓冲范围 ${(pka - 1).toFixed(1)}–${(pka + 1).toFixed(1)}。`,
    }
  },
}

const ACIDS = {
  Gly: [2.34, 9.6], Ala: [2.34, 9.69], Asp: [1.88, 9.6, 3.65, 'a'], Glu: [2.19, 9.67, 4.25, 'a'], His: [1.82, 9.17, 6, 'b'],
  Cys: [1.96, 10.28, 8.18, 'a'], Tyr: [2.2, 9.11, 10.07, 'a'], Lys: [2.18, 8.95, 10.53, 'b'], Arg: [2.17, 9.04, 12.48, 'b'],
}
BIO.plots.titr = {
  state: { aa: 'Gly', ph: 7 },
  controls: [['aa', '氨基酸', Object.keys(ACIDS).map(k => [k, k])], ['ph', 'pH', 0, 14, 0.1, plainNumber(1)]],
  view({ aa, ph }) {
    const [c, n, r, kind] = ACIDS[aa]
    const base = (p, k) => 1 / (1 + 10 ** (p - k))
    const acid = (p, k) => -1 / (1 + 10 ** (k - p))
    const charge = p => acid(p, c) + base(p, n) + (kind === 'a' ? acid(p, r) : kind === 'b' ? base(p, r) : 0)
    let [lo, hi] = [0, 14]
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2
      if (charge(mid) > 0) lo = mid
      else hi = mid
    }
    const now = charge(ph)
    const state = (name, k, on, off) => `${name}（pKa ${k}）：${ph < k ? on : off}`
    const groups = [state('α-羧基', c, 'COOH', 'COO⁻'), state('α-氨基', n, 'NH₃⁺', 'NH₂')]
    if (r) groups.push(state('侧链', r, kind === 'a' ? '不带电' : '带正电', kind === 'a' ? '带负电' : '不带电'))
    return {
      x: [0, 14], y: [-2, 2], xt: [0, 2, 4, 6, 8, 10, 12, 14], yt: [-2, -1, 0, 1, 2], xl: 'pH', yl: '净电荷',
      curves: [{ f: charge, c: 1 }], marks: [{ v: lo }, { p: [ph, now] }],
      read: `净电荷 <b>${signed(now, 2)}</b>，等电点 pI = <b>${lo.toFixed(2)}</b>（竖线）。电场中${Math.abs(now) < 0.05 ? '几乎不移动' : now > 0 ? '向负极移动' : '向正极移动'}。<br>主要形式：${groups.join('；')}。`,
    }
  },
}

BIO.plots.o2 = {
  state: { ph: 7.4, bpg: 5 },
  controls: [['ph', 'pH', 7, 7.8, 0.05, plainNumber(2)], ['bpg', '2,3-BPG（mmol/L）', 0, 10, 0.5, plainNumber(1)]],
  view({ ph, bpg }) {
    const p50 = 26 * 10 ** (0.48 * (7.4 - ph)) * (0.46 + (0.54 * bpg) / 5)
    const n = 2.8
    const hb = p => 100 * p ** n / (p ** n + p50 ** n)
    const mb = p => (100 * p) / (p + 2)
    return {
      x: [0, 100], y: [0, 100], xt: [0, 20, 40, 60, 80, 100], yt: [0, 25, 50, 75, 100], xl: '氧分压（mmHg）', yl: '氧饱和度（%）',
      curves: [{ f: mb, c: 4, n: '肌红蛋白' }, { f: hb, c: 1, n: '血红蛋白' }], marks: [{ v: 30 }, { p: [30, hb(30)], c: 1 }, { p: [100, hb(100)], c: 1 }],
      read: `血红蛋白 P₅₀ ≈ <b>${p50.toFixed(0)} mmHg</b>。从肺（100 mmHg）到组织（30 mmHg）释放约 <b>${(hb(100) - hb(30)).toFixed(0)}%</b> 的氧，肌红蛋白只释放 ${(mb(100) - mb(30)).toFixed(0)}%。`,
    }
  },
}

BIO.plots.energy = {
  state: { d: 30 },
  controls: [['d', '酶对过渡态的稳定（kJ/mol）', 0, 60, 1, plainNumber(0)]],
  view({ d }) {
    const smooth = x => 1 / (1 + Math.exp(-14 * (x - 0.5)))
    const curve = peak => x => 40 - 20 * smooth(x) + (peak - 30) * Math.exp(-(((x - 0.5) / 0.13) ** 2))
    const top = 120
    const fold = Math.exp((d * 1000) / (8.314 * 298))
    const exponent = Math.floor(Math.log10(fold))
    return {
      x: [0, 1], y: [0, 130], xl: '反应进程', yl: '自由能',
      curves: [{ f: curve(top), c: 5, dash: true, n: '无酶' }, { f: curve(top - d), c: 1, n: '有酶' }], marks: [{ p: [0.5, curve(top - d)(0.5)], c: 1 }],
      read: `活化能由 80 降为 <b>${80 - d} kJ/mol</b>，25 ℃ 时速率约提高 <b>${fold < 1000 ? fold.toFixed(0) : `${(fold / 10 ** exponent).toFixed(1)} × 10<sup>${exponent}</sup>`} 倍</b>。底物与产物的能量差始终为 −20 kJ/mol。`,
    }
  },
}

BIO.plots.mm = {
  state: { v: 100, k: 20, s: 40 },
  controls: [['v', 'Vmax（μmol/min）', 20, 120, 1, plainNumber(0)], ['k', 'Km（μmol/L）', 2, 100, 1, plainNumber(0)], ['s', '[S]（μmol/L）', 0, 200, 1, plainNumber(0)]],
  view({ v, k, s }) {
    const f = x => (v * x) / (k + x)
    return {
      x: [0, 200], y: [0, 130], xt: [0, 50, 100, 150, 200], yt: [0, 25, 50, 75, 100, 125], xl: '[S]（μmol/L）', yl: 'V₀',
      curves: [{ f, c: 1 }, { f: () => v, c: 5, dash: true }], marks: [{ v: k }, { h: v / 2 }, { p: [k, v / 2], c: 2 }, { p: [s, f(s)] }],
      read: `V₀ = ${v} × ${s} ÷ (${k} + ${s}) = <b>${f(s).toFixed(1)}</b>，为 Vmax 的 <b>${((100 * s) / (k + s)).toFixed(0)}%</b>。蓝点处 [S] = Km，速率为 Vmax 的一半。`,
    }
  },
}

BIO.plots.lb = {
  state: { t: 'c', i: 1 },
  controls: [['t', '类型', [['c', '竞争性'], ['u', '反竞争性'], ['m', '混合型'], ['n', '非竞争性']]], ['i', '抑制剂浓度（[I]/Ki）', 0, 4, 0.1, plainNumber(1)]],
  view({ t, i }) {
    const a = { c: 1 + i, u: 1, m: 1 + i, n: 1 + i }[t]
    const b = { c: 1, u: 1 + i, m: 1 + i / 3, n: 1 + i }[t]
    const line = (p, q) => x => p * x + q
    return {
      x: [-2, 3], y: [-1, 10], xt: [-2, -1, 0, 1, 2, 3], yt: [0, 2, 4, 6, 8, 10], xl: '1/[S]', yl: '1/V₀',
      curves: [{ f: line(1, 1), c: 5, dash: true, n: '无抑制剂' }, { f: line(a, b), c: 4, n: '有抑制剂' }],
      marks: [{ p: [0, b], c: 4 }, { p: [-b / a, 0], c: 4 }],
      read: `表观 Km 变为 <b>${(a / b).toFixed(2)} 倍</b>，表观 Vmax 变为 <b>${(1 / b).toFixed(2)} 倍</b>。${{ c: '两条直线交于纵轴。', u: '两条直线平行。', m: '交点位于纵轴左侧。', n: '两条直线交于横轴。' }[t]}`,
    }
  },
}

BIO.plots.ap = {
  state: { t: 1 },
  controls: [['t', '时间（毫秒）', 0, 5, 0.05, plainNumber(2)]],
  view({ t }) {
    const f = x => -65 + 105 * Math.exp(-(((x - 1.5) / 0.38) ** 2)) + 12 / (1 + Math.exp(-9 * (x - 1))) * (x < 1.5 ? 1 : Math.exp(-(x - 1.5) * 4)) - 14 * Math.exp(-(((x - 2.7) / 0.55) ** 2))
    const phase = t < 0.8 ? '静息状态：Na⁺-K⁺-ATP 酶与 K⁺ 漏通道维持内负外正。' : t < 1.5 ? '去极化：电压门控 Na⁺ 通道打开，Na⁺ 内流。' : t < 2.3 ? '复极化：Na⁺ 通道失活，K⁺ 通道打开，K⁺ 外流。' : t < 3.6 ? '超极化：K⁺ 通道关闭较慢，电位短暂低于静息水平。' : '恢复静息电位，可以再次兴奋。'
    return {
      x: [0, 5], y: [-90, 60], xt: [0, 1, 2, 3, 4, 5], yt: [-80, -60, -40, -20, 0, 20, 40, 60], xl: '时间（毫秒）', yl: '膜电位（mV）',
      curves: [{ f, c: 1 }], marks: [{ h: -55 }, { p: [t, f(t)] }], read: `<b>${signed(f(t), 0)} mV</b>。${phase}`,
    }
  },
}

BIO.plots.melt = {
  state: { gc: 50 },
  controls: [['gc', 'GC 含量（%）', 20, 80, 1, plainNumber(0)]],
  view({ gc }) {
    const tm = g => 69.3 + 0.41 * g
    const f = g => x => 1 + 0.37 / (1 + Math.exp(-(x - tm(g)) / 1.6))
    return {
      x: [65, 110], y: [0.95, 1.45], xt: [70, 80, 90, 100, 110], yt: [1, 1.1, 1.2, 1.3, 1.4], xl: '温度（℃）', yl: '相对 A₂₆₀',
      curves: [{ f: f(50), c: 5, dash: true, n: 'GC 50%' }, { f: f(gc), c: 1, n: `GC ${gc}%` }], marks: [{ v: tm(gc) }, { p: [tm(gc), 1.185] }],
      read: `Tm ≈ <b>${tm(gc).toFixed(1)} ℃</b>（长链 DNA，标准盐浓度，Tm = 69.3 + 0.41 × GC%）。`,
    }
  },
}

BIO.plots.gkhk = {
  state: { g: 5 },
  controls: [['g', '血糖（mmol/L）', 0, 20, 0.5, plainNumber(1)]],
  view({ g }) {
    const hk = x => (100 * x) / (x + 0.1)
    const gk = x => (100 * x ** 1.7) / (x ** 1.7 + 10 ** 1.7)
    return {
      x: [0, 20], y: [0, 105], xt: [0, 5, 10, 15, 20], yt: [0, 25, 50, 75, 100], xl: '葡萄糖（mmol/L）', yl: '占 Vmax（%）',
      curves: [{ f: hk, c: 4, n: '己糖激酶 I' }, { f: gk, c: 1, n: '葡萄糖激酶' }], marks: [{ v: 5 }, { p: [g, hk(g)], c: 4 }, { p: [g, gk(g)], c: 1 }],
      read: `己糖激酶 I 达到 <b>${hk(g).toFixed(0)}%</b>，葡萄糖激酶达到 <b>${gk(g).toFixed(0)}%</b>。竖线为空腹血糖附近的 5 mmol/L。`,
    }
  },
}

BIO.plots.dg = {
  state: { g: 23.8, q: -4 },
  controls: [['g', 'ΔG′°（kJ/mol）', -40, 40, 0.1, plainNumber(1)], ['q', '产物/反应物比值（10 的次方）', -6, 6, 0.1, plainNumber(1)]],
  view({ g, q }) {
    const f = x => g + 5.708 * x
    const now = f(q)
    return {
      x: [-6, 6], y: [-80, 80], xt: [-6, -4, -2, 0, 2, 4, 6], yt: [-80, -40, 0, 40, 80], xl: 'log₁₀ Q', yl: 'ΔG（kJ/mol）',
      curves: [{ f, c: 1 }], marks: [{ p: [q, now] }],
      read: `ΔG = ${g.toFixed(1).replace('-', '−')} + 5.71 × (${q.toFixed(1).replace('-', '−')}) = <b>${signed(now)} kJ/mol</b>，${Math.abs(now) < 0.5 ? '接近平衡' : now < 0 ? '反应向产物方向进行' : '反应向反应物方向进行'}。`,
    }
  },
}

BIO.plots.fasting = {
  state: { d: 1 },
  controls: [['d', '禁食天数', 0, 40, 0.5, plainNumber(1)]],
  view({ d }) {
    const glucose = x => 3.9 + 1.4 * Math.exp(-x / 2)
    const acid = x => 0.5 + 0.9 * (1 - Math.exp(-x / 2.5))
    const ketone = x => 0.1 + 6.9 / (1 + Math.exp(-(x - 7) / 2.6)) - 6.9 / (1 + Math.exp(7 / 2.6))
    const stage = d < 0.2 ? '食物中的葡萄糖仍在吸收' : d <= 1 ? '肝糖原分解为主，糖异生逐渐增加' : d <= 4 ? '糖异生为主，肌肉蛋白分解较多' : d <= 14 ? '酮体迅速增加，脑开始使用酮体' : '脑能量约三分之二来自酮体，肌肉蛋白分解减少'
    return {
      x: [0, 40], y: [0, 8], xt: [0, 10, 20, 30, 40], yt: [0, 2, 4, 6, 8], xl: '禁食天数', yl: '血液浓度（mmol/L）',
      curves: [{ f: glucose, c: 2, n: '葡萄糖' }, { f: acid, c: 3, n: '脂肪酸' }, { f: ketone, c: 4, n: '酮体' }], marks: [{ v: d }],
      read: `第 <b>${d}</b> 天：葡萄糖约 ${glucose(d).toFixed(1)}，脂肪酸约 ${acid(d).toFixed(1)}，酮体约 ${ketone(d).toFixed(1)} mmol/L。${stage}。曲线为示意数值。`,
    }
  },
}
