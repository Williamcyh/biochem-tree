// 分子与实验过程的动态场景
BIO.draw.scene = (el, spec) => {
  const svg = S('svg', { class: 'scene', viewBox: '0 0 720 300', role: 'img', 'aria-label': spec.cap })
  const note = H('p', { class: 'readout', 'aria-live': 'polite' })
  const panel = H('div', { class: 'panel' })
  el.append(H('div', { class: 'scroll' }, svg), note, panel)
  BIO.scenes[spec.name]({ el, svg, note, panel, say: text => { note.innerHTML = text } })
}
const move = (node, x, y, extra = '') => {
  const transform = `translate(${x.toFixed(1)} ${y.toFixed(1)})${extra}`
  if (node.tag) node.attrs = { ...node.attrs, transform }
  else node.setAttribute('transform', transform)
}
const ball = (x, y, r, cls) => S('circle', { cx: x, cy: y, r, class: cls })
const line = (x1, y1, x2, y2, cls) => S('path', { d: `M${x1},${y1}L${x2},${y2}`, class: cls })
const box = (x, y, w, h, cls, r = 8) => S('rect', { x, y, width: w, height: h, rx: r, class: cls })
const poly = pts => `M${pts.map(p => p.map(v => v.toFixed(1)).join()).join('L')}`
const press = (label, fn) => H('button', { type: 'button', class: 'button', onclick: fn }, label)
const BASE = { A: 'c2', T: 'c4', G: 'c3', C: 'c5', U: 'c4' }

// ---------- 水与疏水作用 ----------
BIO.scenes.water = ({ el, svg, panel, say }) => {
  const bonds = S('path', { class: 'hbond' })
  const oils = [[300, 150], [420, 150]].map(() => S('g', {}, ball(0, 0, 34, 'c5 body'), T(0, 5, '非极性', 'inner')))
  const waters = []
  for (let r = 0; r < 5; r++) for (let c = 0; c < 12; c++) {
    const g = S('g', {}, ball(-7, 7, 5, 'hyd'), ball(7, 7, 5, 'hyd'), ball(0, 0, 9, 'oxy'))
    waters.push({ g, x: 34 + c * 59 + (r % 2) * 14, y: 34 + r * 58, s: Math.random() * 9 })
  }
  svg.append(bonds, ...waters.map(w => w.g), ...oils)
  let mode = 'pure'
  let near = 0
  const set = m => {
    mode = m
    say({ pure: '纯水：氢键每次只维持几皮秒，断开后又与其他分子形成新的氢键。', oil: '非极性分子不能形成氢键，周围的水排列得更有序，熵降低。', join: '非极性分子聚集后，有序水层减少，水的熵增加，这就是疏水作用的主要来源。' }[m])
  }
  panel.append(BIO.segment([['pure', '纯水'], ['oil', '加入非极性分子'], ['join', '让它们聚集']], mode, set))
  set(mode)
  BIO.loop(el, (t, dt) => {
    near += ((mode === 'join' ? 1 : 0) - near) * Math.min(1, dt * 2.5)
    const ox = [mix(230, 326, near), mix(490, 394, near)]
    oils.forEach((o, i) => { o.style.display = mode === 'pure' ? 'none' : ''; move(o, ox[i], 150) })
    const at = waters.map(w => {
      let x = w.x + Math.sin(t * 0.8 + w.s) * 7
      let y = w.y + Math.cos(t * 0.7 + w.s * 2) * 7
      let a = Math.sin(t * 0.6 + w.s) * 150
      if (mode !== 'pure') for (const cx of ox) {
        const d = Math.hypot(x - cx, y - 150) || 1
        if (d < 56) { x = cx + ((x - cx) / d) * 56; y = 150 + ((y - 150) / d) * 56; a = (Math.atan2(y - 150, x - cx) * 180) / Math.PI }
      }
      move(w.g, x, y, ` rotate(${a.toFixed(0)})`)
      return [x, y]
    })
    let d = ''
    for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
      const q = Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1])
      if (q < 56 && q > 24) d += `M${at[i][0].toFixed(0)},${at[i][1].toFixed(0)}L${at[j][0].toFixed(0)},${at[j][1].toFixed(0)}`
    }
    bonds.setAttribute('d', d || 'M0,0')
  })
}

// ---------- α 螺旋与 β 折叠 ----------
BIO.scenes.helix = ({ el, svg, panel, say }) => {
  let kind = 'a'
  const layer = S('g')
  svg.append(layer)
  const set = k => {
    kind = k
    say(k === 'a' ? 'α 螺旋：每圈 3.6 个残基，螺距 5.4 Å。第 n 个残基的 C=O 与第 n+4 个残基的 N–H 形成氢键，侧链朝外。' : '反平行 β 折叠：两条肽链方向相反，链间氢键几乎垂直于链，侧链交替朝向片层两侧。')
  }
  panel.append(BIO.segment([['a', 'α 螺旋'], ['b', 'β 折叠']], kind, set))
  set(kind)
  BIO.loop(el, t => {
    const parts = []
    if (kind === 'a') {
      const at = Array.from({ length: 23 }, (_, i) => {
        const a = (i * 100 * Math.PI) / 180 + t * 0.7
        return [50 + i * 28, 150 + 66 * Math.sin(a), Math.cos(a)]
      })
      for (let i = 0; i < 22; i++) {
        const z = (at[i][2] + at[i + 1][2]) / 2
        parts.push([z, S('path', { class: 'chain', d: poly([at[i], at[i + 1]].map(p => p.slice(0, 2))), opacity: (0.45 + 0.55 * (z + 1) / 2).toFixed(2) })])
      }
      at.forEach((p, i) => {
        parts.push([p[2] + 0.01, ball(p[0], p[1], 8 + 2.5 * p[2], `c1 body${p[2] < 0 ? ' far' : ''}`)])
        if (i % 2 === 0) parts.push([p[2], ball(p[0], 150 + (p[1] - 150) * 1.42, 4.5, `c3 body${p[2] < 0 ? ' far' : ''}`)])
        const q = at[i + 4]
        if (q && p[2] > 0.1) parts.push([p[2] - 0.2, line(p[0] + 8, p[1], q[0] - 8, q[1], 'hbond')])
      })
    } else {
      const sway = Math.sin(t) * 5
      const strand = (y, dir) => Array.from({ length: 12 }, (_, i) => [50 + i * 56, y + (i % 2 ? 15 : -15) + Math.sin(t + i / 2) * 3 * dir])
      const up = strand(95 + sway, 1)
      const down = strand(205 + sway, 1)
      for (const s of [up, down]) parts.push([0, S('path', { class: 'chain', d: poly(s) })])
      up.forEach((p, i) => {
        parts.push([1, line(p[0], p[1] + 9, down[i][0], down[i][1] - 9, 'hbond')])
        parts.push([2, ball(p[0], p[1], 9, 'c1 body')], [2, ball(down[i][0], down[i][1], 9, 'c2 body')])
      })
      parts.push([3, T(50, 48, 'N 端 → C 端', 'start')], [3, T(666, 268, 'C 端 ← N 端', 'end')])
    }
    patch(layer, parts.sort((a, b) => a[0] - b[0]).map(p => p[1]))
  })
}

// ---------- 血红蛋白 T/R ----------
BIO.scenes.hb = ({ svg, panel, say }) => {
  const bound = [false, false, false, false]
  const names = ['α₁', 'β₁', 'β₂', 'α₂']
  const units = names.map((n, i) => {
    const o2 = S('g', { class: 'fade' }, ball(0, 26, 13, 'c4 body'), T(0, 31, 'O₂', 'inner'))
    const shape = S('rect', { x: -52, y: -52, width: 104, height: 104, class: `body morph c${i % 3 ? 2 : 1}` })
    const g = S('g', { class: 'glide', role: 'button', tabindex: 0, 'aria-label': `${n} 亚基` }, shape, T(0, -14, n, 'inner big'), S('path', { class: 'heme', d: 'M-20,8h40' }), o2)
    const flip = () => { bound[i] = !bound[i]; paint() }
    g.addEventListener('click', flip)
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip() } })
    svg.append(g)
    return { g, shape, o2 }
  })
  const bpg = S('g', { class: 'fade' }, box(-26, -13, 52, 26, 'c5 body', 13), T(0, 5, 'BPG', 'inner'))
  move(bpg, 360, 150)
  svg.append(bpg)
  const paint = () => {
    const n = bound.filter(Boolean).length
    const r = n >= 2
    const gap = r ? 55 : 66
    units.forEach(({ g, shape, o2 }, i) => {
      g.style.transform = `translate(${360 + (i % 2 ? gap : -gap)}px,${150 + (i > 1 ? gap : -gap)}px) rotate(${r ? (i % 3 ? -12 : 12) : 0}deg)`
      shape.setAttribute('rx', r || bound[i] ? 50 : 14)
      o2.style.opacity = bound[i] ? 1 : 0
    })
    bpg.style.opacity = r ? 0 : 1
    say(`已结合 <b>${n}</b> 个 O₂，当前为 <b>${r ? 'R 态：亲和力高，中央空腔变小，BPG 离开' : 'T 态：亲和力低，BPG 位于中央空腔'}</b>。${n === 1 ? '第一个 O₂ 最难结合，它使相邻亚基开始改变构象。' : ''}`)
  }
  panel.append(press('结合一个 O₂', () => { const i = bound.indexOf(false); if (i >= 0) bound[i] = true; paint() }), press('全部释放', () => { bound.fill(false); paint() }))
  paint()
}

// ---------- 核糖核酸酶 A ----------
BIO.scenes.rnase = ({ el, svg, panel, say }) => {
  const n = 124
  const pairs = [[26, 84], [40, 95], [58, 110], [65, 72]]
  const folded = Array.from({ length: n }, (_, i) => {
    const a = i * 0.41
    const r = 34 + 52 * Math.abs(Math.sin(i * 0.137))
    return [360 + r * Math.cos(a) * 1.25, 150 + r * Math.sin(a * 1.07)]
  })
  const loose = Array.from({ length: n }, (_, i) => [40 + (i * 640) / (n - 1), 150 + 62 * Math.sin(i * 0.19) + 18 * Math.sin(i * 0.53)])
  const chain = S('path', { class: 'chain' })
  const bonds = pairs.map(() => S('path', { class: 'ss' }))
  const dots = pairs.flat().map(() => ball(0, 0, 6, 'c5 body'))
  svg.append(chain, ...bonds, ...dots)
  let state = 0
  let open = 0
  const set = s => {
    state = +s
    say(['天然状态：4 对二硫键正确配对，具有完整活性。', '尿素破坏非共价作用，β-巯基乙醇把二硫键还原为巯基，肽链展开，活性消失。', '缓慢除去两种试剂后，肽链自动折叠，二硫键重新正确形成，活性恢复。说明氨基酸序列包含折叠所需的信息。'][state])
  }
  panel.append(BIO.segment([['0', '天然'], ['1', '加入尿素与巯基乙醇'], ['2', '除去试剂']], '0', set))
  set(0)
  BIO.loop(el, (t, dt) => {
    open += ((state === 1 ? 1 : 0) - open) * Math.min(1, dt * 1.6)
    const at = folded.map((p, i) => [mix(p[0], loose[i][0], open) + Math.sin(t * 1.4 + i * 0.3) * (1 + open * 3), mix(p[1], loose[i][1], open) + Math.cos(t * 1.2 + i * 0.25) * (1 + open * 4)])
    chain.setAttribute('d', poly(at))
    pairs.forEach(([a, b], k) => {
      bonds[k].setAttribute('d', poly([at[a - 1], at[b - 1]]))
      bonds[k].style.opacity = open < 0.12 ? 1 : 0
    })
    dots.forEach((d, k) => { const p = at[pairs.flat()[k] - 1]; d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]) })
  })
}

// ---------- 柱层析 ----------
BIO.scenes.column = ({ el, svg, panel, say }) => {
  const modes = {
    size: { name: '凝胶过滤', beads: 'pore', order: [['大分子', 1, 13, 'c1'], ['中等分子', 0.72, 10, 'c2'], ['小分子', 0.5, 7, 'c4']], text: '小分子进入凝胶颗粒内部的孔，路程更长；大分子不能进入，<b>最先流出</b>。' },
    ion: { name: '离子交换', beads: 'minus', order: [['带负电', 1, 10, 'c4'], ['中性', 0.75, 10, 'c5'], ['带正电', 0.42, 10, 'c2']], text: '阳离子交换柱带负电荷，带正电的蛋白质结合最牢，提高盐浓度或 pH 后<b>最后流出</b>。' },
    aff: { name: '亲和层析', beads: 'ligand', order: [['杂蛋白', 1, 10, 'c5'], ['杂蛋白', 0.9, 12, 'c2'], ['目标蛋白', 0.3, 10, 'c4']], text: '只有目标蛋白与配体特异结合，洗去杂蛋白后，再加入游离配体把它<b>洗脱</b>。' },
  }
  const back = S('g')
  const front = S('g')
  svg.append(box(300, 10, 120, 240, 'glass', 10), back, front, S('path', { class: 'glassline', d: 'M345,250h30v24h-30z' }))
  let mode = 'size'
  let start = 0
  let time = 0
  let dots = []
  const set = m => {
    mode = m
    const d = modes[m]
    say(d.text)
    back.replaceChildren(...Array.from({ length: 40 }, (_, i) => {
      const x = 316 + (i % 5) * 22
      const y = 60 + Math.floor(i / 5) * 24
      return S('g', {}, ball(x, y, 9, 'bead'), d.beads === 'pore' ? ball(x, y, 3.5, 'pore') : T(x, y + 5, d.beads === 'minus' ? '−' : 'Y', 'inner dark'))
    }))
    dots = d.order.flatMap(([, speed, r, c], k) => Array.from({ length: 9 }, (_, j) => ({ k, speed, x: 316 + ((j * 37 + k * 13) % 90), lag: ((j * 17) % 30) / 30, node: ball(0, 0, r / 1.6, `${c} body`) })))
    const legend = d.order.flatMap(([name, , , c], k) => [ball(470, 90 + k * 34, 8, `${c} body`), T(488, 95 + k * 34, name, 'start')])
    front.replaceChildren(...dots.map(q => q.node), ...legend, T(470, 60, '样品组成', 'start mute'), T(180, 270, '洗脱液收集', 'mute'))
    start = time
  }
  panel.append(BIO.segment(Object.entries(modes).map(([k, v]) => [k, v.name]), mode, set))
  set(mode)
  BIO.loop(el, t => {
    time = t
    const p = ((t - start) % 13) / 5.2
    for (const q of dots) {
      const y = 24 + (p * q.speed - q.lag * 0.12) * 226
      const out = y > 250
      q.node.setAttribute('cx', out ? 360 : q.x)
      q.node.setAttribute('cy', clamp(y, 20, 292))
      q.node.style.opacity = y > 300 ? 0 : 1
    }
  })
}

// ---------- SDS-PAGE ----------
BIO.scenes.gel = ({ el, svg, panel, say }) => {
  const kd = [97, 66, 45, 31, 21, 14]
  const place = m => 52 + 200 * (Math.log10(130) - Math.log10(m)) / (Math.log10(130) - Math.log10(12))
  svg.append(box(170, 24, 380, 250, 'gel', 6), T(140, 40, '−', 'big'), T(140, 268, '+', 'big'))
  const lanes = [[220, kd, '标准品'], [320, [97, 58, 45, 33, 21, 17], '混合样品'], [420, [45, 33], '纯化后'], [500, [33], '目标蛋白']]
  const bands = lanes.flatMap(([x, list, name]) => {
    svg.append(T(x, 17, name, 'small'))
    return list.map(m => {
      const node = box(x - 26, 0, 52, 7, 'c2 body', 3)
      svg.append(node)
      return { m, node }
    })
  })
  const marks = kd.map(m => { const t = T(162, 0, `${m} kDa`, 'end small'); svg.append(t); return { m, t } })
  let start = null
  let now = 0
  panel.append(press('重新电泳', () => { start = now }))
  say('相对分子质量的对数与迁移距离近似为直线关系。小分子受凝胶阻力小，移动更远。')
  BIO.loop(el, t => {
    now = t
    start ??= t - (calm.matches ? 9 : 0)
    const p = clamp((t - start) / 4, 0, 1)
    for (const b of bands) b.node.setAttribute('y', mix(30, place(b.m), p))
    for (const m of marks) { m.t.setAttribute('y', place(m.m) + 8); m.t.style.opacity = p > 0.95 ? 1 : 0 }
  })
}

// ---------- 多糖 ----------
BIO.scenes.glucan = ({ svg, panel, say }) => {
  const layer = S('g')
  svg.append(layer)
  const hex = (x, y, c, a = 0) => S('path', { class: `${c} body`, d: `${poly(Array.from({ length: 6 }, (_, k) => [x + 12 * Math.cos((k * Math.PI) / 3 + a), y + 12 * Math.sin((k * Math.PI) / 3 + a)]))}Z` })
  const set = kind => {
    const out = []
    if (kind === 'amylose') {
      const at = Array.from({ length: 30 }, (_, i) => [50 + i * 21, 150 + 62 * Math.sin((i * Math.PI) / 3)])
      out.push(S('path', { class: 'chain thin', d: poly(at) }), ...at.map((p, i) => hex(...p, i ? 'c1' : 'c4')))
      say('α-1,4 连接使链弯曲，每圈约 6 个葡萄糖，形成中空螺旋。没有分支。')
    } else if (kind === 'glycogen') {
      let ends = 0
      const grow = (x, y, a, depth) => {
        let p = [x, y]
        for (let i = 0; i < 5; i++) {
          const q = [p[0] + 23 * Math.cos(a), p[1] + 23 * Math.sin(a)]
          out.unshift(line(...p, ...q, 'chain thin'))
          out.push(hex(...q, depth ? 'c1' : 'c2'))
          if (i === 2 && depth) grow(...q, a + (depth % 2 ? 0.85 : -0.85), depth - 1)
          p = q
        }
        if (depth) grow(...p, a + (depth % 2 ? -0.35 : 0.35), depth - 1)
        else ends++
      }
      for (let k = 0; k < 2; k++) grow(360, 150, k * Math.PI, 2)
      out.push(ball(360, 150, 17, 'c5 body'), T(360, 155, '蛋白', 'inner small'))
      say(`α-1,6 分支使一个分子拥有许多非还原端（图中蓝色为 ${ends} 条最外层链），酶可以同时在这些末端工作。`)
    } else {
      for (let r = 0; r < 4; r++) {
        const y = 60 + r * 60
        out.push(line(60, y, 660, y, 'chain thin'))
        for (let i = 0; i < 21; i++) {
          out.push(hex(60 + i * 30, y, 'c3', i % 2 ? Math.PI / 6 : 0))
          if (r < 3 && i % 2 === 0) out.push(line(60 + i * 30, y + 14, 60 + i * 30, y + 46, 'hbond'))
        }
      }
      say('β-1,4 连接使相邻葡萄糖翻转 180°，链完全伸直，平行排列并以大量氢键（虚线）相连。')
    }
    patch(layer, out)
  }
  panel.append(BIO.segment([['amylose', '直链淀粉'], ['glycogen', '糖原'], ['cellulose', '纤维素']], 'amylose', set))
  set('amylose')
}

// ---------- 脂双层与微团 ----------
BIO.scenes.bilayer = ({ el, svg, panel, say }) => {
  const n = 44
  const lipids = Array.from({ length: n }, (_, i) => {
    const tails = [S('path', { class: 'tail' }), S('path', { class: 'tail' })]
    const g = S('g', {}, tails, ball(0, 0, 9, 'c1 body'))
    svg.append(g)
    return { g, tails, i, x: 360, y: 150, a: 0 }
  })
  svg.append(T(18, 26, '水', 'start mute'), T(18, 286, '水', 'start mute'))
  let kind = 'bilayer'
  const set = k => {
    kind = k
    say(k === 'bilayer' ? '磷脂有两条尾部，整体接近圆柱形，适合形成双层。单个分子能快速侧向移动，但很少翻转到另一侧。' : '脂肪酸盐或溶血磷脂只有一条尾部，整体接近圆锥形，适合形成微团，疏水尾部位于内部。')
  }
  panel.append(BIO.segment([['bilayer', '脂质双层'], ['micelle', '微团']], kind, set))
  set(kind)
  BIO.loop(el, (t, dt) => {
    const k = dt ? Math.min(1, dt * 3) : 1
    for (const l of lipids) {
      const up = l.i < n / 2
      const c = l.i % (n / 2)
      let x = 40 + c * 30.5
      let y = up ? 92 : 208
      let a = up ? 0 : 180
      if (kind === 'micelle') {
        const w = (l.i / n) * 2 * Math.PI
        const r = l.i % 2 ? 98 : 86
        x = 360 + r * Math.sin(w)
        y = 150 - r * Math.cos(w)
        a = (w * 180) / Math.PI
      }
      l.x += (x + Math.sin(t * 1.3 + l.i) * 3 - l.x) * k
      l.y += (y + Math.cos(t * 1.1 + l.i * 2) * 3 - l.y) * k
      l.a += (a - l.a) * k
      move(l.g, l.x, l.y, ` rotate(${l.a.toFixed(1)})`)
      l.tails.forEach((p, j) => {
        const s = j ? 4 : -4
        const w = Math.sin(t * 2.4 + l.i + j) * 4
        p.setAttribute('d', `M${s},8Q${(s + w).toFixed(1)},24 ${s},36T${(s - w).toFixed(1)},50`)
        if (j) p.style.opacity = kind === 'micelle' ? 0 : 1
      })
    }
  })
}

// ---------- DNA 双螺旋 ----------
BIO.scenes.dna = ({ el, svg, panel, say }) => {
  const seq = 'ATGCGTACCTGAATCGGCTAACGT'
  const pair = { A: 'T', T: 'A', G: 'C', C: 'G' }
  const layer = S('g')
  svg.append(layer)
  let kind = 'B'
  const set = k => {
    kind = k
    say({ A: 'A 型：右手螺旋，每圈 11 bp，较短较宽，常见于 RNA 双链。', B: 'B 型：右手螺旋，每圈约 10.5 bp，细胞中的主要形式，有明显的大沟与小沟。', Z: 'Z 型：左手螺旋，每圈 12 bp，较长较窄，骨架呈锯齿形。' }[k])
  }
  panel.append(BIO.segment([['A', 'A 型'], ['B', 'B 型'], ['Z', 'Z 型']], kind, set))
  set(kind)
  BIO.loop(el, t => {
    const { turn, rise, r } = { A: { turn: 11, rise: 21, r: 92 }, B: { turn: 10.5, rise: 27, r: 74 }, Z: { turn: -12, rise: 28.5, r: 60 } }[kind]
    const x0 = 360 - (rise * 23) / 2
    const parts = []
    const strand = [0, 2.35].map(shift => [...seq].map((_, i) => {
      const a = (i / turn) * 2 * Math.PI + t * 0.6 + shift
      const jag = kind === 'Z' ? (i % 2 ? 8 : -8) : 0
      return [x0 + i * rise, 150 + (r + jag) * Math.sin(a), Math.cos(a)]
    }))
    ;[...seq].forEach((b, i) => {
      const [p, q] = [strand[0][i], strand[1][i]]
      const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
      const z = (p[2] + q[2]) / 2
      const far = z < -0.1 ? ' far' : ''
      parts.push([z - 0.5, line(p[0], p[1], ...m, `rung ${BASE[b]}${far}`)], [z - 0.5, line(...m, q[0], q[1], `rung ${BASE[pair[b]]}${far}`)])
      if (Math.abs(p[1] - q[1]) > 70) parts.push([1.5, T(mix(p[0], q[0], 0.3), mix(p[1], q[1], 0.3) + 4, b, 'inner small')], [1.5, T(mix(p[0], q[0], 0.7), mix(p[1], q[1], 0.7) + 4, pair[b], 'inner small')])
    })
    strand.forEach((s, k) => {
      for (let i = 0; i < s.length - 1; i++) parts.push([(s[i][2] + s[i + 1][2]) / 2, line(...s[i].slice(0, 2), ...s[i + 1].slice(0, 2), `spine c${k ? 4 : 1}${s[i][2] < 0 ? ' far' : ''}`)])
    })
    parts.push([2, T(x0 - 14, strand[0][0][1] + 5, '5′', 'end')], [2, T(x0 - 14, strand[1][0][1] + 5, '3′', 'end')])
    patch(layer, parts.sort((a, b) => a[0] - b[0]).map(p => p[1]))
  })
}

// ---------- 核小体 ----------
BIO.scenes.nucleosome = ({ el, svg, panel, say }) => {
  const layer = S('g')
  svg.append(layer)
  let loose = 0
  let on = false
  const set = v => {
    on = v === '1'
    say(on ? '组蛋白尾部的 Lys 乙酰化后失去正电荷，与 DNA 结合减弱，核小体间距增大，转录因子容易接近。' : '组蛋白尾部带正电荷，与 DNA 紧密结合，相邻核小体靠近，基因不易转录。')
  }
  panel.append(BIO.segment([['0', '未乙酰化'], ['1', '乙酰化']], '0', set))
  set('0')
  BIO.loop(el, (t, dt) => {
    loose += ((on ? 1 : 0) - loose) * Math.min(1, dt * 2)
    const count = 4
    const gap = mix(118, 176, loose)
    const x0 = 360 - (gap * (count - 1)) / 2
    const parts = []
    const path = [[-10, 150]]
    for (let k = 0; k < count; k++) {
      const cx = x0 + k * gap
      const cy = 150 + Math.sin(t * 0.8 + k * 2) * 7 + (k % 2 ? 1 : -1) * mix(30, 8, loose)
      for (let j = 0; j < 4; j++) {
        const a = (j * Math.PI) / 2 + 0.78
        const [ux, uy] = [cx + 19 * Math.cos(a), cy + 19 * Math.sin(a)]
        parts.push(ball(ux, uy, 19, `c${j + 1} body`), T(ux, uy + 4, ['H2A', 'H2B', 'H3', 'H4'][j], 'inner small'))
        const [tx, ty] = [cx + 74 * Math.cos(a), cy + 74 * Math.sin(a)]
        parts.unshift(S('path', { class: 'hist', d: `M${ux},${uy}Q${tx},${uy} ${tx},${ty}` }))
        parts.push(ball(tx, ty, 8, loose > 0.5 ? 'c5 body' : 'c2 body'), T(tx, ty + 4, loose > 0.5 ? 'Ac' : '+', 'inner small'))
      }
      for (let i = 0; i <= 40; i++) {
        const a = Math.PI + (i / 40) * 1.65 * 2 * Math.PI
        const r = 45 + (i / 40) * 7
        path.push([cx + r * Math.cos(a), cy + r * Math.sin(a)])
      }
    }
    path.push([730, 150])
    patch(layer, [S('path', { class: 'spine c1', d: poly(path) }), ...parts])
  })
}

// ---------- PCR ----------
BIO.scenes.pcr = ({ svg, panel, say }) => {
  const layer = S('g')
  svg.append(layer)
  const phases = ['开始', '变性', '退火', '延伸']
  let cycle = 0
  let phase = 0
  const paint = () => {
    const out = [T(20, 26, `循环 ${cycle}　${phases[phase]}`, 'start big')]
    const temp = [25, 95, 55, 72][phase]
    out.push(box(650, 40, 18, 210, 'glass', 9), box(650, 250 - temp * 2, 18, temp * 2, 'c4 body', 9), T(659, 276, `${temp} ℃`, ''))
    const shown = Math.min(4, 2 ** cycle)
    const gap = 230 / shown
    for (let k = 0; k < shown; k++) {
      const y = 50 + gap * (k + 0.5)
      const open = phase ? Math.min(20, gap / 3.2) : 6
      out.push(line(60, y - open, 600, y - open, 'spine c1'), line(60, y + open, 600, y + open, 'spine c4'))
      if (phase === 0) for (let x = 75; x < 600; x += 18) out.push(line(x, y - 5, x, y + 5, 'grid'))
      if (phase >= 2) {
        const to = phase === 3
        out.push(line(to ? 60 : 540, y - open + 8, 600, y - open + 8, 'spine c2 draw'), line(60, y + open - 8, to ? 600 : 120, y + open - 8, 'spine c3 draw'))
        if (to) out.push(ball(66, y - open + 8, 9, 'c5 body'), ball(594, y + open - 8, 9, 'c5 body'))
      }
    }
    patch(layer, out)
    const copies = 2 ** (phase === 3 ? cycle + 1 : cycle)
    say(`${['双链模板与引物、dNTP、Taq 聚合酶混合。', '高温使双链分开。', '降温后，引物（短线）结合目标序列两端。', 'Taq 聚合酶（圆点）从引物 3′ 端延伸。'][phase]} 目前有 <b>${copies.toLocaleString()}</b> 个双链拷贝${shown < 2 ** cycle ? '，图中只画 4 个' : ''}。`)
  }
  panel.append(press('下一阶段', () => {
    if (phase === 3) { cycle++; phase = 1 } else phase++
    paint()
  }), press('直接完成一个循环', () => { if (phase === 3) cycle++; phase = 3; paint() }), press('重新开始', () => { cycle = 0; phase = 0; paint() }))
  paint()
}

// ---------- Sanger 测序 ----------
BIO.scenes.sanger = ({ el, svg, panel, say }) => {
  const seq = 'GATTCGACCTAGCATG'
  const step = 38
  const layer = S('g')
  const head = S('path', { class: 'guide on' })
  svg.append(layer, head, T(20, 272, '短片段先到达', 'start mute small'), T(700, 272, '长片段后到达', 'end mute small'))
  const letters = [...seq].map((b, i) => {
    const x = 60 + i * step
    const peak = `M${x - 22},220C${x - 9},220 ${x - 8},70 ${x},70S${x + 9},220 ${x + 22},220`
    const t = T(x, 250, b, 'big')
    layer.append(S('path', { class: `curve ${BASE[b]}`, d: peak }), t)
    return t
  })
  let start = null
  let now = 0
  panel.append(press('重新读取', () => { start = now }))
  BIO.loop(el, t => {
    now = t
    start ??= t - (calm.matches ? 60 : 0)
    const i = Math.min(seq.length, Math.floor((t - start) / 0.55))
    letters.forEach((l, k) => { l.style.opacity = k < i ? 1 : 0.12 })
    head.setAttribute('d', `M${60 + Math.min(i, seq.length - 1) * step},50V228`)
    const text = `新链序列 5′-<b>${seq.slice(0, i) || '…'}</b>-3′${i === seq.length ? `，模板链为 3′-${[...seq].map(b => ({ A: 'T', T: 'A', G: 'C', C: 'G' })[b]).join('')}-5′` : ''}`
    if (panel.dataset.text !== text) { panel.dataset.text = text; say(text) }
  })
}

// ---------- 复制叉 ----------
BIO.scenes.fork = ({ el, svg, say }) => {
  const layer = S('g')
  svg.append(layer)
  say('复制叉向右移动。上方<b>前导链</b>连续延伸；下方<b>滞后链</b>不断开始新的 RNA 引物，向左延伸成冈崎片段，随后去除引物并连接。')
  BIO.loop(el, t => {
    const p = (t % 12) / 12
    const x = 250 + p * 330
    const out = [
      S('path', { class: 'spine c1', d: `M20,60H${x - 70}Q${x - 20},60 ${x},140H710` }),
      S('path', { class: 'spine c4', d: `M20,240H${x - 70}Q${x - 20},240 ${x},160H710` }),
    ]
    for (let q = x + 14; q < 706; q += 14) out.push(line(q, 142, q, 158, 'grid'))
    out.push(line(20, 82, x - 78, 82, 'spine c2'), box(x - 96, 68, 38, 28, 'c5 body', 14), T(x - 77, 87, 'Pol III', 'inner small'))
    const size = 110
    const first = x - 84
    for (let k = 0; k < 6; k++) {
      const startAt = 250 - 84 + 330 - k * size + 24
      if (startAt > first) continue
      const len = Math.min(size - 6, first - startAt + 10)
      const old = first - startAt > size * 1.6
      const end = Math.max(20, startAt - (old ? size : len))
      if (end >= startAt) continue
      out.push(line(startAt, 218, end, 218, 'spine c3'))
      if (!old) out.push(line(startAt, 218, startAt - 18, 218, 'spine c5'))
      if (len < size - 6) out.push(box(end - 19, 204, 38, 28, 'c5 body', 14), T(end, 223, 'Pol III', 'inner small'))
    }
    out.push(ball(x, 150, 22, 'c1 body'), T(x, 155, '解旋酶', 'inner small'), ball(660, 150, 20, 'c2 body'), T(660, 155, '旋转酶', 'inner small'))
    out.push(T(24, 46, '3′ 模板', 'start small'), T(24, 104, '5′ 前导链', 'start small'), T(24, 264, '5′ 模板', 'start small'), T(24, 204, '滞后链', 'start small'))
    patch(layer, out)
  })
}

// ---------- 转录 ----------
BIO.scenes.txn = ({ el, svg, say }) => {
  const layer = S('g')
  svg.append(layer)
  const code = 'ATGGCTTACGATCCGTTAGCAGGATACCTGA'
  const pair = { A: 'T', T: 'A', G: 'C', C: 'G' }
  say('RNA 聚合酶沿模板链 3′ → 5′ 移动，新 RNA 按 5′ → 3′ 延长，序列与编码链相同，T 换成 U。')
  BIO.loop(el, t => {
    const f = ((t * 1.7) % (code.length - 6)) + 3
    const n = Math.floor(f)
    const xs = i => 40 + i * 21.5
    const lift = i => { const d = Math.abs(i - f + 2); return d < 5 ? 26 * Math.cos((d / 5) * Math.PI / 2) : 0 }
    const out = [S('ellipse', { cx: xs(f - 2), cy: 110, rx: 118, ry: 66, class: 'enzyme' }), T(xs(f - 2), 34, 'RNA 聚合酶', 'small')]
    const top = []
    const bottom = []
    ;[...code].forEach((b, i) => {
      const y1 = 98 - lift(i)
      const y2 = 122 + lift(i) * 0.7
      top.push([xs(i), y1 - 9])
      bottom.push([xs(i), y2 + 5])
      out.push(T(xs(i), y1, b, `letter ${BASE[b]}`), T(xs(i), y2, pair[b], `letter ${BASE[pair[b]]}`))
    })
    out.splice(1, 0, S('path', { class: 'spine thin c1', d: poly(top.map(p => [p[0], p[1] - 6])) }), S('path', { class: 'spine thin c4', d: poly(bottom) }))
    const rna = [...code.slice(0, n)].map(b => (b === 'T' ? 'U' : b))
    rna.forEach((b, i) => {
      const back = n - 1 - i
      const y = back < 5 ? 111 : 111 + (back - 4) * 15
      const x = back < 5 ? xs(i) : xs(n - 5) - Math.min(back - 4, 40) * 9
      if (y < 285) out.push(T(x, y, b, `letter ${BASE[b]} bold`))
    })
    out.push(T(16, 90, '5′', 'small'), T(16, 126, '3′', 'small'), T(704, 62, '编码链', 'end small'), T(704, 156, '模板链', 'end small'), T(704, 280, `RNA 长度 ${n}`, 'end small'))
    patch(layer, out)
  })
}

// ---------- 核糖体 ----------
BIO.scenes.ribo = ({ el, svg, panel, say }) => {
  const codons = ['AUG', 'GCU', 'UAC', 'GAA', 'AAA', 'GGU', 'UUC', 'UAA']
  const aa = ['Met', 'Ala', 'Tyr', 'Glu', 'Lys', 'Gly', 'Phe']
  const layer = S('g')
  svg.append(layer)
  const stages = ['进位：EF-Tu·GTP 把氨酰-tRNA 带入 A 位', '成肽：肽链转移到 A 位的氨基酸上', '移位：EF-G·GTP 使核糖体前进一个密码子']
  let paused = false
  const button = press('暂停', () => { paused = !paused; button.textContent = paused ? '继续' : '暂停' })
  panel.append(button)
  let time = 1.2
  BIO.loop(el, (t, dt) => {
    if (!paused) time += dt
    const unit = 4.8
    const n = Math.floor(time / unit) % (aa.length - 1)
    const p = (time % unit) / unit
    const s = Math.min(2, Math.floor(p * 3))
    const u = clamp((p * 3 - s) * 1.6, 0, 1)
    const e = u * u * (3 - 2 * u)
    const w = 78
    const slide = s === 2 ? e * w : 0
    const X = i => 360 + (i - n) * w - slide
    const out = [S('ellipse', { cx: 360 + 30, cy: 118, rx: 172, ry: 92, class: 'enzyme' }), S('ellipse', { cx: 360 + 30, cy: 236, rx: 158, ry: 34, class: 'enzyme' })]
    ;['E', 'P', 'A'].forEach((l, k) => out.push(T(360 + (k - 1) * w, 266, l, 'big mute')))
    out.push(line(0, 224, 720, 224, 'spine thin c1'))
    codons.forEach((c, i) => out.push(T(X(i), 218, c, i === codons.length - 1 ? 'codon stop' : 'codon')))
    const trna = (i, x, y, alpha = 1) => {
      const anti = [...codons[i]].map(b => ({ A: 'U', U: 'A', G: 'C', C: 'G' })[b]).join('')
      const g = S('g', { opacity: alpha.toFixed(2) }, S('path', { class: 'trna', d: 'M-15,0h30v-22h-9v-56h-12v56h-9z' }), T(0, -7, anti, 'inner small'))
      move(g, x, y)
      out.push(g)
    }
    const chain = (count, x, y) => {
      for (let k = 0; k < count; k++) {
        const cx = x - (count - 1 - k) * 30
        const cy = y - 12 * Math.sin((count - 1 - k) * 0.9)
        out.push(ball(cx, cy, 16, `c${(k % 4) + 1} body`), T(cx, cy + 4, aa[k], 'inner small'))
      }
    }
    if (n > 0 && s === 0) trna(n - 1, X(n - 1) - e * 40, 202 - e * 50, 1 - e)
    trna(n, X(n), 202)
    const ax = s === 0 ? mix(620, X(n + 1), e) : X(n + 1)
    const ay = s === 0 ? mix(110, 202, e) : 202
    trna(n + 1, ax, ay)
    const jump = s === 1 ? e : s === 2 ? 1 : 0
    chain(n + 1, mix(X(n), X(n + 1) - 30, jump), 112 - Math.sin(jump * Math.PI) * 18)
    out.push(ball(ax, ay - 90, 16, `c${((n + 1) % 4) + 1} body`), T(ax, ay - 86, aa[n + 1], 'inner small'))
    patch(layer, out)
    if (panel.dataset.s !== `${s}`) { panel.dataset.s = s; say(`<b>${stages[s].split('：')[0]}</b>：${stages[s].split('：')[1]}`) }
  })
}

// ---------- ATP 合酶 ----------
BIO.scenes.rotor = ({ el, svg, panel, say }) => {
  const layer = S('g')
  svg.append(layer)
  let speed = 1
  let turn = 0.3
  panel.append(BIO.slider('质子动力', 0, 3, 0.1, 1, v => v.toFixed(1), v => { speed = v }))
  const base = S('g', {}, box(0, 206, 330, 44, 'lipid', 0), T(12, 194, 'F₁ 侧（基质）', 'start small'), T(12, 276, '膜间隙，H⁺ 浓度高', 'start small'))
  svg.prepend(base)
  BIO.loop(el, (t, dt) => {
    turn += dt * speed * 1.1
    const out = [box(238, 202, 40, 52, 'c4 body', 10), T(258, 232, 'a', 'inner')]
    for (let k = 0; k < 10; k++) {
      const a = turn + (k * Math.PI) / 5
      const z = Math.sin(a)
      out.push([z, box(165 + 58 * Math.cos(a) - 11, 204, 22, 48, `c2 body${z < 0 ? ' far' : ''}`, 9)])
    }
    const ring = out.filter(Array.isArray).sort((a, b) => a[0] - b[0]).map(p => p[1])
    const flat = [...ring, ...out.filter(q => !Array.isArray(q))]
    flat.push(box(157 + 5 * Math.cos(turn), 96, 16, 110, 'c5 body', 7), T(192, 180, 'γ', ''))
    flat.push(S('path', { class: 'stator', d: 'M258,202V60Q258,44 236,44' }), T(276, 120, 'b₂', ''))
    for (const x of [112, 165, 218]) flat.push(S('ellipse', { cx: x, cy: 84, rx: 27, ry: 42, class: `body c${x === 165 ? 1 : 3}` }))
    flat.push(T(165, 89, 'β', 'inner'), T(112, 89, 'α', 'inner'), T(218, 89, 'α', 'inner'))
    for (let k = 0; k < 3; k++) {
      const q = (turn * 0.5 + k / 3) % 1
      const on = q < 0.4
      const x = on ? 300 - q * 90 : 270 - (q - 0.4) * 30
      const y = on ? 268 - q * 100 : 226 - (q - 0.4) * 100
      flat.push(ball(x, y, 8, 'c5 body'), T(x, y + 4, 'H⁺', 'inner small'))
    }
    // 从基质一侧俯视 F₁，γ 每转 120°，三个 β 亚基的状态更换一次
    const state = Math.floor(((turn / (2 * Math.PI)) * 3) % 3)
    flat.push(T(530, 30, '俯视 F₁', ''))
    const names = [['T', '紧密：形成 ATP'], ['L', '松弛：ADP + Pi'], ['O', '开放：释放 ATP']]
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 - Math.PI / 2
      const [x, y] = [530 + 68 * Math.cos(a), 150 + 68 * Math.sin(a)]
      if (k % 2) { flat.push(ball(x, y, 26, 'c3 body far'), T(x, y + 5, 'α', 'inner')); continue }
      const [n, text] = names[(k / 2 + state) % 3]
      flat.push(ball(x, y, 34, `${{ T: 'c4', L: 'c2', O: 'c1' }[n]} body`), T(x, y + 6, n, 'inner big'))
      const lx = [530, 645, 415][k / 2]
      flat.push(T(lx, [64 - 16, 246, 246][k / 2], text, 'small'))
    }
    const g = S('path', { class: 'c5 body', d: 'M-14,10L0,-30L14,10Z' })
    move(g, 530, 150, ` rotate(${((turn * 180) / Math.PI) % 360})`)
    flat.push(g)
    patch(layer, flat)
    const made = Math.floor((turn / (2 * Math.PI)) * 3)
    const text = speed === 0 ? '没有质子动力，旋转停止，ATP 不能释放。' : `已合成 <b>${made}</b> 个 ATP。每转一圈得到 3 个。`
    if (panel.dataset.text !== text) { panel.dataset.text = text; say(text) }
  })
}

// ---------- 脂蛋白 ----------
BIO.scenes.lipoprotein = ({ svg, panel, say }) => {
  const data = {
    cm: ['乳糜微粒', 128, [['三酰甘油', 85, 'c5'], ['胆固醇与酯', 4, 'c4'], ['磷脂', 9, 'c1'], ['蛋白质', 2, 'c2']], '直径 75–1200 nm，密度最低，由小肠产生。'],
    vldl: ['VLDL', 92, [['三酰甘油', 50, 'c5'], ['胆固醇与酯', 22, 'c4'], ['磷脂', 18, 'c1'], ['蛋白质', 10, 'c2']], '直径 30–80 nm，由肝脏输出脂肪。'],
    ldl: ['LDL', 62, [['三酰甘油', 8, 'c5'], ['胆固醇与酯', 45, 'c4'], ['磷脂', 22, 'c1'], ['蛋白质', 25, 'c2']], '直径 18–25 nm，核心主要为胆固醇酯，每个颗粒只有一个 ApoB-100。'],
    hdl: ['HDL', 42, [['三酰甘油', 4, 'c5'], ['胆固醇与酯', 20, 'c4'], ['磷脂', 26, 'c1'], ['蛋白质', 50, 'c2']], '直径 5–12 nm，密度最高，把胆固醇带回肝脏。'],
  }
  const layer = S('g')
  svg.append(layer)
  const set = k => {
    const [name, r, parts, text] = data[k]
    const out = []
    const heads = Math.round(r / 2.4)
    for (let i = 0; i < heads; i++) {
      const a = (i / heads) * 2 * Math.PI
      out.push(line(180 + (r - 14) * Math.cos(a), 150 + (r - 14) * Math.sin(a), 180 + r * Math.cos(a), 150 + r * Math.sin(a), 'tail'), ball(180 + r * Math.cos(a), 150 + r * Math.sin(a), 6, 'c1 body'))
    }
    const core = parts[0][1] + parts[1][1]
    for (let i = 0; i < 90; i++) {
      const q = Math.sqrt((i + 0.5) / 90) * (r - 20)
      const a = i * 2.4
      out.push(ball(180 + q * Math.cos(a), 150 + q * Math.sin(a), Math.max(2.4, r / 17), `${(i * 37) % 90 < (parts[0][1] / core) * 90 ? 'c5' : 'c4'} body`))
    }
    out.push(S('path', { class: 'apo', d: `M${180 + (r + 5) * Math.cos(-2.4)},${150 + (r + 5) * Math.sin(-2.4)}A${r + 5},${r + 5} 0 0 1 ${180 + (r + 5) * Math.cos(-0.8)},${150 + (r + 5) * Math.sin(-0.8)}` }))
    out.push(T(400, 40, `${name} 的组成（质量百分比）`, 'start'))
    parts.forEach(([n, v, c], i) => {
      const y = 62 + i * 52
      out.push(T(400, y + 14, n, 'start small'), box(400, y + 22, 260, 14, 'glass', 7), box(400, y + 22, Math.max(6, v * 2.6), 14, `${c} body grow`, 7), T(690, y + 34, `${v}%`, 'end small'))
    })
    patch(layer, out)
    say(text)
  }
  panel.append(BIO.segment(Object.entries(data).map(([k, d]) => [k, d[0]]), 'ldl', set))
  set('ldl')
}

// ---------- 嘌呤环的来源 ----------
BIO.scenes.purine = ({ svg, say }) => {
  const at = { N1: [232, 105], C2: [232, 175], N3: [292, 210], C4: [352, 175], C5: [352, 105], C6: [292, 70], N7: [420, 84], C8: [462, 140], N9: [420, 196] }
  const src = { 天冬氨酸: ['c3', ['N1']], 'N¹⁰-甲酰基-THF': ['c5', ['C2', 'C8']], 谷氨酰胺: ['c2', ['N3', 'N9']], 甘氨酸: ['c4', ['C4', 'C5', 'N7']], 'CO₂': ['c1', ['C6']] }
  for (const [a, b] of [['N1', 'C2'], ['C2', 'N3'], ['N3', 'C4'], ['C4', 'C5'], ['C5', 'C6'], ['C6', 'N1'], ['C5', 'N7'], ['N7', 'C8'], ['C8', 'N9'], ['N9', 'C4']]) svg.append(line(...at[a], ...at[b], 'chain'))
  const items = []
  const pick = name => {
    items.forEach(q => q.g.classList.toggle('far', q.name !== name))
    const list = src[name][1]
    say(`<b>${list.map(a => `${a[0]}-${a.slice(1)}`).join('、')}</b> 来自 <b>${name}</b>。${name === '甘氨酸' ? '整个甘氨酸分子（2 个碳和 1 个氮）一起进入环中。' : name === '谷氨酰胺' ? 'N-9 最先加入，连接核糖。' : ''}`)
  }
  const live = (g, name) => {
    g.setAttribute('role', 'button')
    g.setAttribute('tabindex', 0)
    g.addEventListener('click', () => pick(name))
    g.addEventListener('keydown', e => { if (e.key === 'Enter') pick(name) })
    items.push({ g, name })
    svg.append(g)
  }
  Object.entries(src).forEach(([name, [c, atoms]], i) => {
    for (const a of atoms) live(S('g', { class: 'tap' }, ball(...at[a], 23, `${c} body`), T(at[a][0], at[a][1] + 5, a, 'inner')), name)
    live(S('g', { class: 'tap' }, box(560, 34 + i * 46, 140, 36, `${c} body`, 18), T(630, 57 + i * 46, name, 'inner')), name)
  })
  say('点击任意原子或右侧的来源分子。')
}
