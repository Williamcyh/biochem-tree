// 可操作的小工具
BIO.draw.tool = (el, spec) => BIO.tools[spec.name](el)

BIO.tools.lac = el => {
  const state = { lac: '0', glu: '1' }
  const svg = S('svg', { class: 'scene', viewBox: '0 0 720 230', role: 'img', 'aria-label': '乳糖操纵子的状态' })
  const note = H('p', { class: 'readout', 'aria-live': 'polite' })
  const paint = () => {
    const lac = state.lac === '1'
    const glu = state.glu === '1'
    const crp = !glu
    const level = lac ? (crp ? 3 : 1) : 0
    const block = (x, w, name, c) => [S('rect', { x, y: 130, width: w, height: 34, class: `${c} body` }), T(x + w / 2, 152, name, 'inner')]
    const out = [
      S('path', { class: 'spine thin c1', d: 'M10,147H710' }), ...block(40, 70, 'lacI', 'c5'), ...block(150, 80, 'CRP 位点', 'c3'), ...block(232, 88, '启动子', 'c2'),
      ...block(322, 80, '操纵基因', 'c4'), ...block(420, 110, 'lacZ', 'c1'), ...block(532, 90, 'lacY', 'c1'), ...block(624, 76, 'lacA', 'c1')]
    if (crp) out.push(S('ellipse', { cx: 190, cy: 106, rx: 36, ry: 24, class: 'c3 body' }), T(190, 111, 'CRP-cAMP', 'inner small'))
    const ry = lac ? 46 : 104
    out.push(S('rect', { x: lac ? 556 : 322, y: ry, width: 80, height: 30, rx: 10, class: 'c4 body' }), T(lac ? 596 : 362, ry + 20, '阻遏蛋白', 'inner small'))
    if (lac) out.push(S('circle', { cx: 648, cy: 52, r: 11, class: 'c5 body' }), T(596, 34, '与异乳糖结合后离开 DNA', 'small'))
    out.push(S('ellipse', { cx: 276, cy: 104, rx: 40, ry: 26, class: `c2 body${level ? '' : ' far'}` }), T(276, 109, 'RNA 聚合酶', 'inner small'))
    for (let k = 0; k < level; k++) out.push(S('path', { class: 'rna', d: `M430,${182 + k * 16}q12,-8 24,0t24,0t24,0t24,0t24,0t24,0t24,0t24,0t24,0` }))
    if (!level) out.push(T(560, 198, '几乎没有 mRNA', 'mute'))
    svg.replaceChildren(...out)
    note.innerHTML = lac ? (crp ? '<b>高水平转录</b>：阻遏蛋白离开，CRP-cAMP 帮助聚合酶结合。' : '<b>低水平转录</b>：阻遏蛋白离开，但葡萄糖充足，cAMP 低，CRP 不结合。') : '<b>几乎不转录</b>：阻遏蛋白结合操纵基因，阻止聚合酶。'
  }
  el.append(H('div', { class: 'scroll' }, svg), note, H('div', { class: 'panel' },
    BIO.segment([['1', '有乳糖'], ['0', '无乳糖']], state.lac, v => { state.lac = v; paint() }),
    BIO.segment([['1', '有葡萄糖'], ['0', '无葡萄糖']], state.glu, v => { state.glu = v; paint() })))
  paint()
}

const CODE = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG'
const THREE = { A: 'Ala', R: 'Arg', N: 'Asn', D: 'Asp', C: 'Cys', Q: 'Gln', E: 'Glu', G: 'Gly', H: 'His', I: 'Ile', L: 'Leu', K: 'Lys', M: 'Met', F: 'Phe', P: 'Pro', S: 'Ser', T: 'Thr', W: 'Trp', Y: 'Tyr', V: 'Val', '*': '终止' }
const CHARGE = { D: 'c4', E: 'c4', K: 'c2', R: 'c2', H: 'c2', '*': 'stop' }
BIO.tools.codon = el => {
  const input = H('input', { type: 'text', value: 'ATGGCTGAACATTGGAAACGTTAA', maxlength: 90, 'aria-label': '核苷酸序列', autocomplete: 'off', spellcheck: 'false' })
  const row = H('div', { class: 'codons' })
  const note = H('p', { class: 'readout', 'aria-live': 'polite' })
  const translate = () => {
    const mrna = input.value.toUpperCase().replace(/T/g, 'U')
    if (/[^AUGC]/.test(mrna)) {
      row.replaceChildren()
      note.textContent = '序列只能包含 A、T、U、G、C。'
      return
    }
    const list = mrna.match(/.{1,3}/g) ?? []
    const peptide = []
    let over = false
    row.replaceChildren(...list.map(c => {
      const full = c.length === 3
      const a = full ? CODE['UCAG'.indexOf(c[0]) * 16 + 'UCAG'.indexOf(c[1]) * 4 + 'UCAG'.indexOf(c[2])] : ''
      const cls = `${over || !full ? 'off' : ''} ${CHARGE[a] ?? ''}`
      if (full && !over && a !== '*') peptide.push(THREE[a])
      if (a === '*') over = true
      return H('span', { class: cls }, H('code', {}, c), H('b', {}, a ? THREE[a] : '—'))
    }))
    note.innerHTML = `肽链：<b>${peptide.join('-') || '无'}</b>${over ? '，遇到终止密码子后结束。' : '，没有遇到终止密码子。'}`
  }
  const edit = fn => () => { input.value = fn(input.value); translate() }
  input.addEventListener('input', translate)
  el.append(H('div', { class: 'panel' }, input,
    press('第 5 位插入 A', edit(v => `${v.slice(0, 4)}A${v.slice(4)}`)), press('删除第 5 位', edit(v => v.slice(0, 4) + v.slice(5))),
    press('恢复示例', edit(() => 'ATGGCTGAACATTGGAAACGTTAA'))), row, note)
  translate()
}

BIO.tools.oxphos = el => {
  const cases = {
    none: ['正常', 100, 100, 100, '电子传递与 ATP 合成互相配合。'],
    rot: ['鱼藤酮', 12, 10, 15, '复合体 I 受阻，NADH 的电子不能进入。加入琥珀酸仍可使复合体 II 供电子。'],
    cn: ['氰化物', 2, 2, 5, '复合体 IV 受阻，全部电子载体处于还原状态，呼吸停止。'],
    oligo: ['寡霉素', 15, 0, 135, '质子不能经 Fₒ 返回，梯度过高，电子传递随之减慢。'],
    dnp: ['DNP', 190, 5, 10, '质子直接穿过内膜，梯度消失，能量变为热。'],
    both: ['寡霉素后加 DNP', 190, 0, 10, '耗氧恢复，但 ATP 合酶仍受抑制。'],
  }
  const rows = ['耗氧速率', 'ATP 合成', '质子梯度'].map(name => {
    const bar = H('i')
    const value = H('b')
    return { bar, value, node: H('div', {}, H('span', {}, name), bar, value) }
  })
  const note = H('p', { class: 'readout', 'aria-live': 'polite' })
  const set = k => {
    cases[k].slice(1, 4).forEach((v, i) => {
      rows[i].bar.style.setProperty('--w', `${v / 2}%`)
      rows[i].value.textContent = `${v}%`
    })
    note.textContent = `${cases[k][4]}数值为示意，正常状态记为 100%。`
  }
  el.append(H('div', { class: 'panel' }, BIO.segment(Object.entries(cases).map(([k, v]) => [k, v[0]]), 'none', set)), H('div', { class: 'bars live-bars' }, rows.map(r => r.node)), note)
  set('none')
}

BIO.tools.beta = el => {
  const state = { n: 16, odd: 0, even: 0 }
  const out = H('div', { class: 'scroll' })
  const paint = () => {
    const { n, odd, even } = state
    const rounds = n / 2 - 1
    const rows = [
      ['NADH', rounds, 2.5], ['FADH₂', rounds - odd, 1.5], ['乙酰 CoA', n / 2, 10], ['还原双键消耗 NADPH', -even, 2.5], ['活化', -1, 2],
    ].filter(r => r[1])
    const total = rows.reduce((s, r) => s + r[1] * r[2], 0)
    const show = v => String(v).replace('-', '−')
    out.replaceChildren(H('table', {}, H('thead', {}, H('tr', {}, ['来源', '数量', '每个 ATP', '合计'].map(t => H('th', {}, t)))),
      H('tbody', {}, rows.map(r => H('tr', {}, H('td', {}, r[0]), H('td', {}, show(r[1])), H('td', {}, r[2]), H('td', {}, show(r[1] * r[2])))),
        H('tr', { class: 'sum' }, H('td', { colspan: 3 }, `C${n}:${odd + even}，共 ${rounds} 轮 β 氧化，净得`), H('td', {}, H('b', {}, total))))))
  }
  const set = key => v => { state[key] = v; paint() }
  el.append(H('div', { class: 'panel' },
    BIO.slider('碳原子数（偶数）', 8, 24, 2, 16, v => v, set('n')),
    BIO.slider('奇数位双键数', 0, 2, 1, 0, v => v, set('odd')),
    BIO.slider('偶数位双键数', 0, 2, 1, 0, v => v, set('even'))), out)
  paint()
}

BIO.tools.organs = el => {
  const data = {
    fed: ['进食后', '胰岛素升高', {
      肝: ['葡萄糖、氨基酸', '合成糖原和脂肪酸，以 VLDL 输出脂肪'], 脑: ['葡萄糖', '无输出'], 骨骼肌: ['葡萄糖', '合成糖原与蛋白质'],
      脂肪组织: ['葡萄糖、乳糜微粒与 VLDL 的脂肪酸', '储存三酰甘油'], 心肌: ['脂肪酸、葡萄糖', '无输出'], 红细胞: ['葡萄糖', '乳酸'],
    }],
    fast: ['空腹过夜', '胰高血糖素升高', {
      肝: ['脂肪酸', '分解糖原并进行糖异生，输出葡萄糖'], 脑: ['葡萄糖', '无输出'], 骨骼肌: ['脂肪酸', '丙氨酸、谷氨酰胺'],
      脂肪组织: ['自身脂肪酸', '脂肪酸、甘油'], 心肌: ['脂肪酸', '无输出'], 红细胞: ['葡萄糖', '乳酸'],
    }],
    starve: ['长期饥饿', '胰岛素很低，胰高血糖素高', {
      肝: ['脂肪酸', '大量酮体、少量葡萄糖'], 脑: ['酮体约三分之二，葡萄糖约三分之一', '无输出'], 骨骼肌: ['脂肪酸', '氨基酸输出减少'],
      脂肪组织: ['自身脂肪酸', '大量脂肪酸、甘油'], 心肌: ['脂肪酸、酮体', '无输出'], 红细胞: ['葡萄糖', '乳酸'],
    }],
    run: ['剧烈运动', '肾上腺素升高', {
      肝: ['脂肪酸', '葡萄糖，并利用乳酸进行糖异生'], 脑: ['葡萄糖', '无输出'], 骨骼肌: ['磷酸肌酸、肌糖原、血糖', '乳酸、丙氨酸'],
      脂肪组织: ['自身脂肪酸', '脂肪酸、甘油'], 心肌: ['脂肪酸、乳酸', '无输出'], 红细胞: ['葡萄糖', '乳酸'],
    }],
  }
  let mode = 'fed'
  let organ = '肝'
  const grid = H('div', { class: 'organs' })
  const note = H('p', { class: 'readout', 'aria-live': 'polite' })
  const paint = () => {
    const [name, hormone, organs] = data[mode]
    grid.replaceChildren(...Object.keys(organs).map(o => H('button', { type: 'button', 'aria-pressed': o === organ, onclick: () => { organ = o; paint() } }, o)))
    note.innerHTML = `<b>${name}</b>（${hormone}）　<b>${organ}</b><br>主要燃料：${organs[organ][0]}<br>输出或结果：${organs[organ][1]}`
  }
  el.append(H('div', { class: 'panel' }, BIO.segment(Object.entries(data).map(([k, v]) => [k, v[0]]), mode, v => { mode = v; paint() })), grid, note)
  paint()
}
