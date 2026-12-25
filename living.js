// 细胞与分子机器的动态场景
const ease = x => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u) }
const span = (t, a, b) => ease((t - a) / (b - a))
// 文字只在阶段改变时更新
const teller = say => { let last; return text => { if (text !== last) { last = text; say(text) } } }
const layerOf = svg => { const g = S('g'); svg.append(g); return g }
BIO.tools.cell = el => el.append(BIO.cell())

// ---------- 诱导契合 ----------
BIO.scenes.fit = ({ el, svg, say }) => {
  const layer = layerOf(svg)
  const tell = teller(say)
  const LOBE = 'M0,70C-90,90 -150,30 -130,-50C-118,-96 -60,-92 -46,-60C-36,-36 -32,-14 0,-6Z'
  BIO.loop(el, time => {
    const t = time % 9
    const near = span(t, 0, 2)
    const shut = span(t, 2, 3) - span(t, 5, 6)
    const cut = span(t, 4, 4.6)
    const away = span(t, 5.6, 8)
    const y = mix(20, 146, near) - away * 120
    const out = [-1, 1].map(side => {
      const g = S('g', { transform: `translate(360 180) scale(${-side} 1) rotate(${(-11 * (1 - shut)).toFixed(2)} 0 70)` }, S('path', { class: 'c1 body', d: LOBE }))
      return g
    })
    for (const side of [-1, 1]) {
      const x = 360 + side * (14 + cut * 3 + away * 120)
      out.push(S('g', { opacity: (1 - span(t, 7.4, 8.4)).toFixed(2) }, box(x - 13, y - 22, 26, 44, `${side < 0 ? 'c4' : 'c5'} body`, 7)))
    }
    if (shut > 0.8) out.push(...[0, 1, 2].map(k => ball(360, 146, 40 + ((time * 40 + k * 14) % 42), 'ripple')))
    out.push(T(360, 232, '酶', 'inner big'), T(96, 150, t > 5.6 ? '产物' : '底物', 'big mute'))
    patch(layer, out)
    tell(t < 2 ? '底物靠近活性中心，此时酶处于较开放的构象。' : t < 3 ? '<b>诱导契合</b>：底物结合使酶的构象改变，活性中心包围底物。' : t < 4.6 ? '酶稳定过渡态，化学键断开。' : t < 6 ? '反应完成，酶重新打开。' : '产物离开，酶本身没有消耗，可以催化下一次反应。')
  })
}

// ---------- 红细胞运输氧 ----------
BIO.scenes.blood = ({ el, svg, panel, say }) => {
  let run = false
  let flow = 0
  svg.append(box(0, 84, 720, 122, 'vessel', 0), S('path', { class: 'wall', d: 'M0,84H720M0,206H720' }))
  for (let i = 0; i < 5; i++) svg.append(ball(60 + i * 44, 40, 24, 'alveolus'))
  for (let i = 0; i < 6; i++) svg.append(box(420 + i * 50, 220, 44, 60, 'tissue', 12), S('ellipse', { class: 'c1 body', cx: 442 + i * 50, cy: 252, rx: 9, ry: 7 }))
  svg.append(T(300, 45, '肺泡', 'start big'), T(400, 262, '组织细胞', 'end big'))
  const layer = layerOf(svg)
  const set = v => {
    run = v === '1'
    say(run ? '剧烈运动时，组织氧分压更低，pH 下降，血红蛋白可放出约四分之三的氧。' : '安静时，红细胞流经组织只放出约四分之一的氧，其余作为储备。')
  }
  panel.append(BIO.segment([['0', '安静'], ['1', '剧烈运动']], '0', set))
  set('0')
  BIO.loop(el, (t, dt) => {
    flow += dt * (run ? 95 : 50)
    const keep = run ? 1 : 3
    const out = []
    for (let i = 0; i < 7; i++) {
      const x = ((i * 113 + flow) % 791) - 40
      const y = 145 + Math.sin(i * 2.1 + t) * 22
      const load = span(x, 60, 200)
      const drop = span(x, 420, 620)
      out.push(S('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(Math.sin(t + i) * 14).toFixed(1)})` },
        S('ellipse', { class: `body c${load > 0.5 && drop < 0.5 ? 4 : 1}`, rx: 37, ry: 25 }), S('ellipse', { class: 'dimple', rx: 17, ry: 10 })))
      for (let k = 0; k < 4; k++) {
        const [sx, sy] = [x - 22 + k * 15, y + (k % 2 ? 13 : -13)]
        const leave = k >= keep ? drop : 0
        out.push(S('circle', { class: 'o2', cx: mix(sx, sx + 20, leave).toFixed(1), cy: mix(mix(44, sy, load), 238, leave).toFixed(1), r: 5, opacity: (span(x, 30, 90) * (1 - span(x, 640, 690) * (k >= keep ? 1 : 0))).toFixed(2) }))
      }
    }
    patch(layer, out)
  })
}

// ---------- 突触 ----------
BIO.scenes.synapse = ({ el, svg, panel, say }) => {
  svg.append(S('path', { class: 'nerve', d: 'M290,0H430V30C430,50 600,40 600,100Q600,124 570,124H150Q120,124 120,100C120,40 290,50 290,30Z' }), box(60, 206, 600, 94, 'nerve', 18))
  svg.append(T(700, 60, '突触前', 'end big'), T(700, 170, '突触间隙', 'end mute'), T(40, 170, '乙酰胆碱', 'start mute'))
  const layer = layerOf(svg)
  const tell = teller(say)
  let start = 0
  let now = 0
  panel.append(press('再传来一次动作电位', () => { start = now }))
  BIO.loop(el, time => {
    now = time
    const t = (time - start) % 8
    const out = []
    const ap = t / 0.9
    if (ap < 1) out.push(box(292, ap * 90, 136, 12, 'c5 body', 6))
    const ca = span(t, 0.9, 1.8)
    for (const x of [150, 540]) {
      out.push(box(x - 5, 110, 10, 28, 'c2 body', 4), box(x + 17, 110, 10, 28, 'c2 body', 4))
      for (let k = 0; k < 3; k++) out.push(ball(x + 11, mix(172 - k * 8, 90 - k * 14, ca), 5, 'c2 body'))
    }
    const fuse = span(t, 1.8, 2.8)
    const cross = span(t, 2.6, 3.8)
    const clear = span(t, 5.4, 6.6)
    for (let i = 0; i < 5; i++) {
      const x = 210 + i * 75
      const y = mix(78, 112, fuse)
      out.push(S('circle', { class: 'vesicle', cx: x, cy: y, r: 20, opacity: (1 - span(t, 2.6, 3.2) + span(t, 7, 7.9)).toFixed(2) }))
      for (let k = 0; k < 5; k++) {
        const a = k * 1.257
        const [ax, ay] = [x + 9 * Math.cos(a), y + 9 * Math.sin(a)]
        const [bx, by] = [x - 30 + k * 15, 192 - (k % 2) * 8]
        out.push(S('circle', { class: 'c4 body', cx: mix(ax, bx, cross).toFixed(1), cy: mix(ay, by, cross).toFixed(1), r: 4, opacity: (1 - clear + span(t, 7, 7.9)).toFixed(2) }))
      }
    }
    const open = span(t, 3.6, 4.1) - span(t, 5.6, 6.2)
    for (let i = 0; i < 5; i++) {
      const x = 210 + i * 75
      out.push(box(x - 14 - open * 5, 194, 11, 34, 'c3 body', 5), box(x + 3 + open * 5, 194, 11, 34, 'c3 body', 5))
      const p = (time * 0.9 + i * 0.3) % 1
      if (open > 0.7) out.push(ball(x, mix(180, 268, p), 7, 'c5 body'), T(x, mix(180, 268, p) + 3, '+', 'inner small'))
    }
    patch(layer, out)
    tell(t < 0.9 ? '动作电位到达神经末梢。' : t < 1.8 ? '电压门控 <b>Ca²⁺ 通道</b>打开，Ca²⁺ 进入末梢。' : t < 2.8 ? 'Ca²⁺ 促使突触囊泡与细胞膜融合。' : t < 3.8 ? '乙酰胆碱扩散通过突触间隙。' : t < 5.4 ? '乙酰胆碱结合<b>配体门控通道</b>，通道打开，Na⁺ 进入突触后细胞。' : '乙酰胆碱酯酶水解递质，通道关闭，囊泡重新装载。')
  })
}

// ---------- CRISPR-Cas9 ----------
BIO.scenes.crispr = ({ svg, panel, say }) => {
  const texts = ['向导 RNA 与 Cas9 结合，复合体沿 DNA 寻找 <b>PAM（NGG）</b>。', 'Cas9 识别 PAM，停在目标序列旁。', 'DNA 双链在 PAM 附近解开，向导 RNA 的 20 个核苷酸与目标链配对。', '两个核酸酶结构域分别切开一条链，切口位于 PAM 上游约 <b>3 bp</b>，产生双链断裂。', '细胞修复断裂：<b>非同源末端连接</b>容易插入或缺失碱基，使基因失活；提供模板时，<b>同源重组</b>可写入指定序列。']
  let step = 0
  const cas = S('g', { class: 'glide' }, S('path', { class: 'enzyme', d: 'M-140,0C-150,-80 -60,-110 10,-96C90,-110 150,-60 140,10C150,80 60,104 -10,92C-90,104 -144,70 -140,0Z' }), T(0, -70, 'Cas9', 'big'))
  const layer = S('g')
  svg.append(cas, layer)
  const paint = () => {
    cas.style.transform = `translate(${[120, 350, 350, 350, 350][step]}px,155px)`
    cas.style.opacity = step === 4 ? 0 : 1
    const open = step === 2 || step === 3 ? 30 : 0
    const gap = step === 3 ? 7 : 0
    const strand = (y, side, cls) => {
      const curve = `C260,${y} 260,${y + open * side} 290,${y + open * side}H${410 - gap}`
      const back = `M${410 + gap},${y + open * side}C424,${y + open * side} 424,${y} 440,${y}H690`
      return S('path', { class: `spine ${cls}`, d: `M30,${y}H240${curve}${back}` })
    }
    const out = [strand(142, -1, 'c1'), strand(168, 1, 'c4')]
    for (let x = 40; x < 690; x += 13) if (!open || x < 236 || x > 444) out.push(line(x, 146, x, 164, 'grid'))
    out.push(box(444, 132, 46, 46, 'c5 body', 8), T(467, 160, 'NGG', 'inner'))
    if (open) {
      out.push(S('path', { class: 'spine thin c3', d: 'M268,184H404M268,184C230,200 250,246 300,236S330,262 380,246' }))
      for (let x = 276; x < 404; x += 13) out.push(line(x, 186, x, 194, 'grid'))
      out.push(T(420, 262, '向导 RNA', 'start'))
    }
    if (step === 3) out.push(T(410, 98, '切口', ''))
    if (step === 4) out.push(line(376, 142, 416, 142, 'spine c5'), line(376, 168, 416, 168, 'spine c5'), T(396, 116, '修复后的序列', ''))
    out.push(T(30, 124, '5′', 'start'), T(30, 196, '3′', 'start'))
    patch(layer, out)
    say(texts[step])
  }
  panel.append(press('下一步', () => { step = (step + 1) % 5; paint() }), press('重新开始', () => { step = 0; paint() }))
  paint()
}

// ---------- 分子伴侣 ----------
BIO.scenes.chaperone = ({ el, svg, say }) => {
  const layer = layerOf(svg)
  const tell = teller(say)
  BIO.loop(el, time => {
    const t = time % 11
    const enterIn = span(t, 0, 2)
    const cap = span(t, 2, 3) - span(t, 7, 8)
    const fold = span(t, 3.4, 6.6)
    const leave = span(t, 8, 10)
    const [px, py] = [mix(mix(150, 360, enterIn), 590, leave), mix(mix(60, 128, enterIn), 110, leave) - Math.sin(leave * Math.PI) * 90 - Math.sin(enterIn * Math.PI) * 50]
    const chain = Array.from({ length: 60 }, (_, i) => {
      const a = i * 0.62
      const r = 10 + 20 * Math.abs(Math.sin(i * 0.21))
      const loose = [(i - 30) * 1.7 + 6 * Math.sin(i * 0.9 + time * 3), 26 * Math.sin(i * 0.37 + time) * Math.cos(i * 0.11)]
      return [px + mix(loose[0], r * Math.cos(a), fold), py + mix(loose[1], r * Math.sin(a), fold)]
    })
    const wall = (x, y, h) => box(x, y, 46, h, 'c1 body', 14)
    const out = [box(302, 74, 116, 104, 'glass', 4), wall(262, 74, 104), wall(412, 74, 104), wall(262, 184, 100), wall(412, 184, 100), box(302, 160, 116, 28, 'c1 body', 8),
      S('path', { class: `thread ${fold > 0.5 ? 'c3' : 'c4'}`, d: poly(chain) }),
      S('path', { class: 'c5 body', d: `M268,${mix(-60, 70, cap)}C270,${mix(-100, 30, cap)} 450,${mix(-100, 30, cap)} 452,${mix(-60, 70, cap)}Z` })]
    if (cap > 0.6) out.push(T(360, 60, 'GroES', 'inner'))
    out.push(T(285, 130, 'GroEL', 'inner small'), T(235, 238, '下环', 'end mute'), T(235, 130, '上环', 'end mute'))
    if (t > 3 && t < 7) out.push(T(590, 130, 'ATP → ADP + Pi', ''))
    patch(layer, out)
    tell(t < 2 ? '未折叠的蛋白质露出疏水部分，进入 GroEL 的空腔。' : t < 3.4 ? 'ATP 和 <b>GroES</b> 结合，空腔封闭并变大，内壁由疏水变为亲水。' : t < 7 ? '蛋白质在隔离空间内折叠，避免与其他蛋白质聚集。' : t < 8 ? 'ATP 水解后，GroES 离开。' : '折叠好的蛋白质释放。没有折叠完成的分子可以再次进入。')
  })
}

// ---------- 蛋白酶体 ----------
BIO.scenes.proteasome = ({ el, svg, say }) => {
  const layer = layerOf(svg)
  const tell = teller(say)
  BIO.loop(el, time => {
    const t = time % 11
    const dock = span(t, 0, 1.8)
    const pull = clamp((t - 2.8) / 5.6, 0, 1)
    const free = span(t, 1.9, 3.4)
    const n = 30
    const out = [
      ...[0, 1, 2, 3].map(k => box(330 + k * 40, 88, 36, 124, `c${k === 0 || k === 3 ? 1 : 2} body`, 12)),
      S('path', { class: 'c3 body', d: 'M322,84L278,104Q264,150 278,196L322,216Z' }), S('path', { class: 'c3 body', d: 'M494,84L538,104Q552,150 538,196L494,216Z' }),
      T(300, 154, '19S', 'inner'), T(516, 154, '19S', 'inner'), T(408, 240, '20S 核心', ''),
    ]
    out.push(box(276, 140, 264, 20, 'tunnel', 8))
    for (let i = 0; i < n; i++) {
      const a = i * 0.9
      const r = 14 + 22 * Math.abs(Math.sin(i * 0.4))
      const home = [mix(80, 180, dock) + r * Math.cos(a), 150 + r * Math.sin(a)]
      const s = pull * (n + 14) - i
      let [x, y] = home
      if (s > 0) {
        const u = Math.min(1, s / 2)
        x = mix(home[0], 270, u) + Math.max(0, s - 2) * 13
        y = mix(home[1], 150, u)
      }
      if (x > 440) {
        const k = Math.floor(i / 5)
        x += k * 3 + (i % 5) * 1.5
        if (x > 550) y = 150 + (x - 550) * ((k % 5) - 2) * 0.28
      }
      out.push(ball(x, y, 6.5, `${x > 400 ? 'c5' : 'c4'} body${x > 710 ? ' gone' : ''}`))
    }
    for (let k = 0; k < 4; k++) {
      const [x, y] = [mix(mix(80, 180, dock) + 34 + k * 5, 120 + k * 70, free), mix(108 - k * 23, 40, free)]
      out.push(ball(x, y, 12, 'c5 body'), T(x, y + 4, 'Ub', 'inner small'))
    }
    patch(layer, out)
    tell(t < 1.8 ? '带有<b>多聚泛素链</b>的蛋白质被 19S 调节颗粒识别。' : t < 3 ? '泛素被切下，可以重复使用。' : t < 8.4 ? '19S 消耗 ATP 使肽链展开并送入 20S 核心，β 亚基把它切成短肽。' : '3–25 个残基的短肽离开，再由肽酶水解为氨基酸。')
  })
}

// ---------- 脂肪酸合酶 ----------
BIO.scenes.fas = ({ el, svg, say }) => {
  const layer = layerOf(svg)
  const tell = teller(say)
  const names = ['MAT', 'KS', 'KR', 'DH', 'ER', 'TE']
  const spot = k => { const a = ((k * 60 - 90) * Math.PI) / 180; return [230 + 104 * Math.cos(a), 150 + 104 * Math.sin(a)] }
  const texts = ['<b>MAT</b>：装入丙二酰基', '<b>KS</b>：缩合并放出 CO₂，碳链增加 2 个碳', '<b>KR</b>：第一次还原，消耗 NADPH', '<b>DH</b>：脱水，形成双键', '<b>ER</b>：第二次还原，消耗 NADPH', '<b>TE</b>：水解放出软脂酸']
  // 7 轮，每轮经过 MAT、KS、KR、DH、ER，最后到 TE
  const order = [...Array.from({ length: 7 }, () => [0, 1, 2, 3, 4]).flat(), 5, 5]
  BIO.loop(el, time => {
    const s = time / 1.1
    const i = Math.floor(s) % order.length
    const p = ease((s % 1) * 2.2)
    const prev = spot(order[(i + order.length - 1) % order.length])
    const to = spot(order[i])
    const [x, y] = [mix(prev[0], to[0], p), mix(prev[1], to[1], p)]
    const round = Math.min(7, Math.floor(i / 5))
    const carbon = i >= 35 ? 16 : 2 + 2 * round + (i % 5 >= 1 ? 2 : 0)
    const out = [ball(230, 150, 40, 'enzyme')]
    names.forEach((n, k) => { const [a, b] = spot(k); out.push(ball(a, b, k === order[i] ? 37 : 32, `c${(k % 5) + 1} body`), T(a, b + 5, n, 'inner')) })
    const bend = [230 + (x - 230) * 0.35 - (y - 150) * 0.12, 150 + (y - 150) * 0.35 + (x - 230) * 0.12]
    out.push(S('path', { class: 'arm', d: `M230,150Q${bend.map(v => v.toFixed(1))} ${(230 + (x - 230) * 0.62).toFixed(1)},${(150 + (y - 150) * 0.62).toFixed(1)}` }), T(230, 155, 'ACP', 'big'))
    const tail = Array.from({ length: carbon }, (_, k) => [420 + k * 17, 150 + (k % 2 ? -10 : 10)])
    out.push(S('path', { class: 'chain thin', d: poly(tail) }), ...tail.map((q, k) => ball(...q, 6, `${k < 2 ? 'c4' : k >= carbon - 2 ? 'c5' : 'c2'} body`)))
    out.push(T(420, 100, `碳链长度：${carbon} 个碳`, 'start big'), T(420, 206, i >= 35 ? '软脂酸已经放出' : `第 ${round + 1} 轮，共 7 轮`, 'start mute'))
    patch(layer, out)
    tell(`${texts[order[i]]}。`)
  })
}

// ---------- Na⁺-K⁺-ATP 酶 ----------
BIO.scenes.pump = ({ el, svg, say }) => {
  svg.append(box(0, 122, 720, 56, 'lipid', 0), T(20, 30, '细胞外：Na⁺ 高，K⁺ 低', 'start'), T(20, 286, '细胞内：Na⁺ 低，K⁺ 高', 'start'))
  const layer = layerOf(svg)
  const tell = teller(say)
  BIO.loop(el, time => {
    const t = time % 10
    const naIn = span(t, 0, 1.6)
    const flip = span(t, 2.6, 3.4) - span(t, 7.4, 8.2)
    const naOut = span(t, 3.4, 5)
    const kIn = span(t, 4.8, 6.4)
    const kOut = span(t, 8.2, 9.8)
    const out = [1, -1].map(side => S('g', { transform: `translate(${360 - side * 42} 150) rotate(${(side * mix(13, -13, flip)).toFixed(1)})` }, box(-24, -66, 48, 132, 'c1 body', 20)))
    const ion = (n, cls, x, y, a) => out.push(S('g', { opacity: a.toFixed(2) }, ball(x, y, 13, `${cls} body`), T(x, y + 4, n, 'inner small')))
    for (let k = 0; k < 3; k++) {
      const seat = [360, 122 + k * 27]
      ion('Na⁺', 'c5', mix(mix(270 + k * 90, seat[0], naIn), 270 + k * 90, naOut), mix(mix(262, seat[1], naIn), 46, naOut), span(t, 0, 0.4) - span(t, 8.6, 9.6))
    }
    for (let k = 0; k < 2; k++) {
      const seat = [360, 134 + k * 30]
      ion('K⁺', 'c2', mix(mix(530 + k * 60, seat[0], kIn), 530 + k * 60, kOut), mix(mix(46, seat[1], kIn), 262, kOut), span(t, 4, 4.8) - span(t, 9.6, 10))
    }
    if (t > 1.6 && t < 6.6) out.push(ball(286, 212, 13, 'c4 body'), T(286, 216, 'P', 'inner'))
    out.push(T(200, 236, t > 1.6 && t < 6.6 ? '酶已磷酸化' : 'ATP', 'mute'))
    patch(layer, out)
    tell(t < 1.6 ? '酶向细胞内开放，结合 <b>3 个 Na⁺</b>。' : t < 3.4 ? 'ATP 使酶磷酸化，构象改变，转为向细胞外开放。' : t < 5 ? '3 个 Na⁺ 释放到细胞外。' : t < 6.6 ? '结合细胞外的 <b>2 个 K⁺</b>。' : t < 8.2 ? '磷酸基离开，酶恢复原来的构象。' : '2 个 K⁺ 进入细胞。每次循环净运出 1 个正电荷。')
  })
}
