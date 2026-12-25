// 生物图形：图标、漂浮分子、细胞地图、染色体进度、DNA 进度条、驱动蛋白
const GLYPH = {
  // 各模块
  basis: '<circle class="f4" cx="16" cy="13" r="8"/><circle class="f2" cx="7" cy="23" r="5"/><circle class="f2" cx="25" cy="23" r="5"/>',
  protein: '<path class="s1" d="M3 20C5 5 11 5 12 16S18 27 20 16 27 5 29 14"/><circle class="f4" cx="3" cy="21" r="2.5"/><circle class="f5" cx="29" cy="15" r="2.5"/>',
  enzyme: '<path class="f1" d="M17 16 27.600 8.500A13 13 0 1 0 27.600 23.500Z"/><path class="f5" d="M23 12 31 16 23 20Z"/>',
  carb: '<path class="s3" d="M10 6H21L28 16 21 27H10L3 16Z"/><circle class="f4" cx="21" cy="6" r="4"/>',
  lipidstruct: '<path class="s5" d="M8 11q-2 5 0 9t0 9M12 11q2 5 0 9t0 9M20 11q-2 5 0 9t0 9M24 11q2 5 0 9t0 9"/><circle class="f1" cx="10" cy="7" r="5"/><circle class="f1" cx="22" cy="7" r="5"/>',
  signal: '<path class="s5" d="M2 20H30"/><path class="s1" d="M8 6C8 14 16 11 16 18V29M24 6C24 14 16 11 16 18"/><circle class="f4" cx="16" cy="6" r="4"/>',
  nucleic: '<path class="s5" d="M10 6H22M12 16H20M10 26H22"/><path class="s1" d="M8 2C8 10 24 10 24 16S8 22 8 30"/><path class="s4" d="M24 2C24 10 8 10 8 16S24 22 24 30"/>',
  gene: '<ellipse class="f1" cx="16" cy="11" rx="12" ry="9"/><ellipse class="f3" cx="16" cy="25" rx="9" ry="4.500"/><path class="s4" d="M1 20.500H31"/>',
  energy: '<rect class="s4" x="2" y="7" width="28" height="18" rx="9"/><path class="s5" d="M8 12V20M12 21V13M16 11V19M20 21V13M24 12V20"/>',
  sugar: '<path class="f3" d="M6 3H15L20 11.500 15 20H6L1 11.500Z"/><path class="f5" d="M22 13 31 17.500 22 22ZM16 22 25 26.500 16 31Z"/>',
  tca: '<circle class="s1" cx="16" cy="16" r="11"/><circle class="f4" cx="16" cy="5" r="4"/><circle class="f5" cx="27" cy="16" r="4"/><circle class="f3" cx="16" cy="27" r="4"/><circle class="f2" cx="5" cy="16" r="4"/>',
  lipid: '<circle class="s5" cx="16" cy="16" r="13.500"/><circle class="f5" cx="17.500" cy="14.500" r="9"/><circle class="f1" cx="7.500" cy="23.500" r="3.200"/>',
  amino: '<path class="s1" d="M16 16V5M16 16 5 24M16 16 27 24"/><circle class="f1" cx="16" cy="16" r="5"/><circle class="f2" cx="5" cy="24" r="4"/><circle class="f4" cx="27" cy="24" r="4"/><circle class="f5" cx="16" cy="5" r="4"/>',
  nucleotide: '<path class="s1" d="M6 9 11 17M21 18 24 12"/><circle class="f5" cx="6" cy="8" r="4.500"/><path class="f1" d="M15 13 22 18 19.400 27H10.600L8 18Z"/><path class="f2" d="M25 2 30 5V11L25 14 20 11V5Z"/>',
  integration: '<path class="f4" d="M2 13C3 6 12 5 20 7 26 8 30 9 30 12 30 16 24 17 20 20 16 24 11 27 7 25 2 23 1 18 2 13Z"/><ellipse class="f3" cx="22" cy="22" rx="3" ry="5"/>',
  // 说明框
  key: '<path class="s1" d="M16 30V17L6 5M16 17 26 5M10.500 18 2 8M21.500 18 30 8"/>',
  why: '<path class="s1" d="M16 16V25M16 25 7 20 4 30M16 25 25 20 28 30"/><path class="f1" d="M16 1 23 5V12L16 16 9 12V5Z"/>',
  clinic: '<ellipse class="f4" cx="16" cy="16" rx="14" ry="11"/><ellipse class="hole" cx="16" cy="16" rx="7" ry="4.500"/>',
  tip: '<path class="s5" d="M9 12 2 4M9 12 3 21M9 12 11 2M13 13C20 14 19 22 26 22M26 22 31 17M26 22 30 28"/><circle class="f5" cx="9" cy="12" r="5"/>',
  book: '<path class="s2" d="M5 29H27M13 29C27 29 27 14 17 13M12 4 17 15M9 5.500 15 2.500M8 22H17"/>',
  calc: '<path class="f3" d="M9.500 20H22.500L26.500 28H5.500Z"/><path class="s3" d="M12 3H20M13.500 3V12L5 27Q4 29 7 29H25Q28 29 27 27L18.500 12V3"/>',
  // 漂浮装饰
  virus: '<path class="s4" d="M16 1V31M1 16H31M5.500 5.500 26.500 26.500M26.500 5.500 5.500 26.500"/><circle class="f4" cx="16" cy="16" r="9"/>',
  bacterium: '<path class="s3" d="M24 20q4-4 7 0"/><rect class="f3" x="2" y="9" width="24" height="14" rx="7"/><path class="s5" d="M8 16q3-4 6 0t6 0"/>',
  atp: '<path class="s5" d="M10 20 28 6"/><path class="f1" d="M8 14 15 19 12.400 28H3.600L1 19Z"/><circle class="f5" cx="17" cy="14.500" r="3.500"/><circle class="f5" cx="23" cy="10" r="3.500"/><circle class="f4" cx="28.500" cy="5" r="3.500"/>',
}
BIO.glyph = (name, size = 24) => S('svg', { class: 'glyph', viewBox: '0 0 32 32', width: size, height: size, 'aria-hidden': 'true', html: GLYPH[name] })

BIO.drift = names => H('div', { class: 'drift', 'aria-hidden': 'true' }, Array.from({ length: 10 }, (_, i) => {
  const node = H('i', { style: `left:${2 + i * 9.8}%;top:${(i * 37) % 58}px;--d:${-i * 1.7}s;--r:${(i % 2 ? 1 : -1) * (8 + (i * 5) % 14)}deg` })
  node.append(BIO.glyph(names[i % names.length], 24 + (i * 13) % 20))
  return node
}))

// 完成一个知识点或答对题目时，从按钮处释放 ATP
BIO.burst = el => {
  if (calm.matches) return
  const r = el.getBoundingClientRect()
  for (let i = 0; i < 10; i++) {
    const node = H('span', { class: 'burst', 'aria-hidden': 'true', style: `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px` }, BIO.glyph(['atp', 'carb', 'amino'][i % 3], 22))
    document.body.append(node)
    const a = (i / 10) * 2 * Math.PI
    const far = 70 + (i * 29) % 50
    node.animate([
      { transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * far}px),calc(-50% + ${Math.sin(a) * far}px)) rotate(${i * 40}deg)`, opacity: 0 },
    ], { duration: 900, easing: 'cubic-bezier(.1,.7,.3,1)' }).finished.then(() => node.remove())
  }
}

// 驱动蛋白沿微管搬运囊泡
function kinesin(path, dur, begin = '0s') {
  const foot = (values, x) => S('path', { class: 'leg', d: `M0,-12L${x},0` }, S('animate', { attributeName: 'd', values, dur: '.7s', repeatCount: 'indefinite' }))
  return S('g', { class: 'motor', transform: calm.matches ? `translate(${path.match(/M([\d.,-]+)/)[1]})` : undefined },
    foot('M0,-12L-6,0;M0,-12L6,0;M0,-12L-6,0', -6), foot('M0,-12L6,0;M0,-12L-6,0;M0,-12L6,0', 6),
    S('path', { class: 'leg', d: 'M0,-12V-20' }), S('circle', { class: 'cargo', cy: -29, r: 10 }),
    ...[[-4, -31], [3, -27], [2, -34]].map(([cx, cy]) => S('circle', { class: 'load', cx, cy, r: 2.2 })),
    !calm.matches && S('animateMotion', { path, dur, begin, repeatCount: 'indefinite' }))
}
BIO.walker = () => S('svg', { class: 'bio walker', viewBox: '0 0 320 60', width: 320, height: 60, 'aria-hidden': 'true' },
  S('path', { class: 'tubule', d: 'M4,52H316' }), S('path', { class: 'tubule two', d: 'M8,57H316' }), kinesin('M-14,49H334', '9s'))

// ---------- 可点击的细胞 ----------
BIO.cell = () => {
  const [cx, cy] = [340, 285]
  const outline = grow => `${poly(Array.from({ length: 90 }, (_, i) => {
    const a = (i / 90) * 2 * Math.PI
    const k = 1 + 0.016 * Math.sin(3 * a) + 0.012 * Math.sin(5 * a + 1)
    return [cx + (318 + grow) * k * Math.cos(a), cy + (250 + grow) * k * Math.sin(a)]
  }))}Z`
  const tip = H('p', { class: 'readout' }, '点击细胞中的任意结构，进入对应知识点。')
  const svg = S('svg', { class: 'scene bio cell', viewBox: '0 0 680 560', role: 'group', 'aria-label': '可点击的动物细胞' })
  const organ = (id, name, x, y, ...shapes) => {
    const p = POINTS[INDEX.get(id)]
    const go = () => { location.hash = id }
    const show = () => { tip.textContent = `${name}：${p.t}` }
    return S('g', { class: 'organ', role: 'link', tabindex: 0, 'aria-label': `${name}，进入${p.t}`, onclick: go, onpointerenter: show, onfocus: show, onkeydown: e => { if (e.key === 'Enter') go() } },
      ...shapes, T(x, y, name))
  }
  const arc = (r, from, to) => poly(Array.from({ length: 24 }, (_, i) => {
    const a = ((from + ((to - from) * i) / 23) * Math.PI) / 180
    const q = r + 4 * Math.sin(i * 1.1)
    return [285 + q * Math.cos(a), 250 + q * Math.sin(a)]
  }))
  const mito = (x, y, rx, ry) => {
    const folds = Array.from({ length: 6 }, (_, i) => {
      const px = x - rx * 0.68 + (i * rx * 1.36) / 5
      const h = ry * 0.72 * Math.sqrt(1 - ((px - x) / rx) ** 2)
      return i % 2 ? `M${px},${y + h}V${y - h * 0.4}` : `M${px},${y - h}V${y + h * 0.4}`
    }).join('')
    return S('g', { class: 'sway' }, S('ellipse', { class: 'mito', cx: x, cy: y, rx, ry }), S('path', { class: 'crista', d: folds }))
  }
  const dots = (n, x, y, w, h, r, cls) => Array.from({ length: n }, (_, i) => ball(x + ((i * 0.618) % 1 - 0.5) * w, y + ((i * 0.382 + 0.1) % 1 - 0.5) * h, r, cls))
  const swim = (node, path, dur, begin) => S('g', {}, node, !calm.matches && S('animateMotion', { path, dur, begin, repeatCount: 'indefinite' }))
  const hexagon = (r, cls) => S('path', { class: cls, d: `${poly(Array.from({ length: 6 }, (_, k) => [r * Math.cos((k * Math.PI) / 3), r * Math.sin((k * Math.PI) / 3)]))}Z` })
  svg.append(
    S('path', { class: 'plasm', d: outline(0) }),
    organ('membrane-lipids', '磷脂双层', 622, 492, S('path', { class: 'heads', d: outline(6) }), S('path', { class: 'heads', d: outline(-6) }), S('path', { class: 'grab', d: outline(0) })),
    S('path', { class: 'fiber', d: 'M80,360Q240,390 420,520M150,110Q340,60 610,210M420,200Q560,260 640,330' }),
    organ('protein-targeting', '粗面内质网', 382, 387, S('path', { class: 'grab', d: arc(116, -58, 58) }), ...[100, 114, 128].flatMap(r => [S('path', { class: 'er', d: arc(r, -58, 58) }), S('path', { class: 'ribo', d: arc(r + 6, -56, 56) })])),
    organ('cholesterol', '光面内质网', 128, 352, box(84, 218, 96, 118, 'area'), S('path', { class: 'er smooth', d: 'M178,232C130,214 104,248 134,264S186,276 150,300 92,290 100,322 160,336 178,308M134,264C108,276 96,268 88,288M150,300C172,306 176,322 160,328' })),
    organ('dna-structure', '细胞核', 285, 322, ball(285, 250, 85, 'nucleus'), ball(285, 250, 91, 'envelope'), ball(312, 226, 22, 'nucleolus'),
      S('path', { class: 'chromatin', d: 'M222,236q14-34 34-8t30 4 -4 34 -30 8 -22 26 32 12 30-14 34 2 26-18' })),
    organ('electron-transport', '线粒体', 500, 222, mito(500, 165, 76, 36)),
    organ('tca-steps', '线粒体基质', 262, 382, mito(265, 425, 70, 33)),
    organ('glycoconjugate', '高尔基体', 500, 376, box(430, 286, 142, 80, 'area'), ...[0, 1, 2, 3, 4].map(i => S('path', { class: 'golgi', d: `M${450 + i * 5},${292 + i * 14}Q500,${316 + i * 14} ${550 - i * 5},${292 + i * 14}` })), ball(436, 300, 6, 'bud'), ball(566, 330, 7, 'bud'), ball(552, 356, 5, 'bud')),
    organ('beta-oxidation', '过氧化物酶体', 158, 208, ball(158, 166, 24, 'perox'), S('path', { class: 'crystal', d: 'M148,160L158,154 168,160V172L158,178 148,172Z' })),
    organ('fat-mobilization', '脂滴', 140, 456, ball(140, 408, 27, 'droplet'), ball(176, 432, 12, 'droplet')),
    organ('protein-turnover', '溶酶体', 470, 487, ball(470, 440, 27, 'lyso'), ...dots(8, 470, 440, 34, 34, 3, 'load')),
    organ('glycogen-synthesis', '糖原颗粒', 598, 306, ...dots(16, 598, 262, 46, 42, 5.5, 'glyco')),
    organ('translation-steps', '核糖体', 402, 128, S('path', { class: 'mrna', d: 'M352,96q10-9 20 0t20 0 20 0 20 0 20 0' }), ...[372, 402, 432].flatMap(x => [S('ellipse', { class: 'big', cx: x, cy: 88, rx: 11, ry: 8 }), S('ellipse', { class: 'tiny', cx: x, cy: 100, rx: 8, ry: 4 })])),
    organ('glycolysis-overview', '糖酵解', 380, 464, S('g', { transform: 'translate(380 428)' }, hexagon(17, 'sugar')), S('path', { class: 'piece', d: 'M404,416l14,7 -14,7zM404,434l14,7 -14,7z' })),
    organ('signal-basics', '膜受体', 92, 52, ball(150, 70, 30, 'area'), S('path', { class: 'receptor', d: 'M128,52Q146,72 152,72Q154,62 148,40M152,72L176,104' }), ball(133, 38, 6, 'ligand')),
    organ('membrane-transport', '转运蛋白', 628, 84, ball(584, 114, 34, 'area'), S('path', { class: 'channel', d: 'M556,122L592,86M576,142L612,106' })),
    swim(hexagon(7, 'sugar'), 'M640,30Q600,90 582,116T520,250', '7s', '0s'), swim(ball(0, 0, 4, 'ligand'), 'M20,20Q90,10 136,36', '6s', '-2s'),
    swim(ball(0, 0, 4, 'oxygen'), 'M660,200Q560,150 500,160', '6s', '-1s'), swim(ball(0, 0, 4, 'oxygen'), 'M660,420Q520,300 520,180', '9s', '-5s'),
    swim(ball(0, 0, 4, 'load'), 'M500,165Q420,240 400,420', '8s', '-3s'), swim(ball(0, 0, 4, 'load'), 'M265,425Q200,360 210,300', '7s', '-4s'),
    S('path', { class: 'tubule', d: 'M212,512H452' }), kinesin('M222,509H432', '10s'))
  const holder = H('div', { class: 'scroll cellbox' }, svg)
  return H('div', { class: 'cellmap' }, holder, tip)
}

// ---------- 染色体进度 ----------
BIO.karyotype = () => H('div', { class: 'karyotype' }, BIO.tree.map(m => {
  const done = m.points.map(p => !!BIO.store.done[p.id])
  const next = m.points[Math.max(0, done.indexOf(false))]
  const count = done.filter(Boolean).length
  const arm = Math.max(1, Math.round(m.points.length * 0.38))
  const chromatid = () => H('i', {}, done.map((d, k) => H('b', { class: `${d ? 'on' : ''}${k === arm ? ' centromere' : ''}` })))
  return H('a', { href: `#${next.id}`, 'aria-label': `${m.t}，已学 ${count} / ${m.points.length}` },
    H('span', { class: 'pair' }, chromatid(), chromatid()), H('span', {}, m.t), H('small', {}, `${count}/${m.points.length}`))
}))

// ---------- 阅读进度：随滚动旋转的 DNA ----------
BIO.helix = (() => {
  const make = cls => S('path', { class: cls })
  const paths = { back: make('rest'), a: make('s1'), b: make('s4'), rungs: ['f2', 'f3', 'f4', 'f5'].map(c => make(`rung ${c}`)), rest: make('rest rung') }
  const fork = S('circle', { class: 'fork', r: 9 })
  const svg = S('svg', { class: 'helix', 'aria-hidden': 'true' }, paths.back, paths.rest, ...paths.rungs, paths.a, paths.b, fork)
  document.body.append(svg)
  return (progress, turn) => {
    const height = innerHeight - 100
    const n = Math.floor(height / 11)
    const at = progress * n
    const point = (i, side) => {
      const open = Math.max(0, 1 - Math.abs(i - at) / 3)
      const x = Math.cos(i * 0.42 + turn) * 19 * side
      return `${(32 + mix(x, 24 * side, open)).toFixed(1)},${(8 + i * 11).toFixed(1)}`
    }
    const strand = (from, to, side) => {
      let d = ''
      for (let i = from; i <= to; i++) d += `${d ? 'L' : 'M'}${point(i, side)}`
      return d || 'M0,0'
    }
    const rungs = ['', '', '', '', '']
    for (let i = 0; i <= n; i++) if (Math.abs(i - at) > 2) rungs[i < at ? (i * 7) % 4 : 4] += `M${point(i, 1)}L${point(i, -1)}`
    const cut = Math.floor(at)
    paths.a.setAttribute('d', strand(0, cut, 1))
    paths.b.setAttribute('d', strand(0, cut, -1))
    paths.back.setAttribute('d', strand(cut, n, 1) + strand(cut, n, -1))
    paths.rungs.forEach((p, k) => p.setAttribute('d', rungs[k] || 'M0,0'))
    paths.rest.setAttribute('d', rungs[4] || 'M0,0')
    fork.setAttribute('cx', 32)
    fork.setAttribute('cy', (8 + at * 11).toFixed(1))
  }
})()
