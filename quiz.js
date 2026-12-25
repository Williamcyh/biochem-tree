// 刷题：单题组件与刷题页面
const KIND = { c: '选择', f: '填空', s: '简答', e: '论述' }
const LETTER = 'ABCDEFG'
const shuffle = list => {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

function record(q, right) {
  const r = BIO.store.quiz[q.id] ??= { n: 0, r: 0 }
  r.n++
  if (right) r.r++
  r.ok = right ? 1 : 0
  BIO.save()
}

// 统一大小写、全角字符、希腊字母写法和标点，再比较填空答案
const plain = text => text.normalize('NFKC').toLowerCase().replace(/alpha/g, 'α').replace(/beta/g, 'β').replace(/[\s\-‐–—'′"“”·・,，。.、]/g, '')
function accepts(answer) {
  const full = answer.normalize('NFKC')
  const outer = full.replace(/\([^)]*\)/g, '')
  const inner = [...full.matchAll(/\(([^)]*)\)/g)].map(m => m[1])
  return new Set([full, outer, ...inner].flatMap(s => [s, ...s.split(/[/;；=]|或/)]).map(plain).filter(Boolean))
}

BIO.question = (q, { onDone, number } = {}) => {
  const node = H('div', { class: `q q-${q.k}` })
  const result = H('div', { class: 'result', 'aria-live': 'polite' })
  const source = POINTS[INDEX.get(q.p)]
  const star = H('button', { class: 'star', type: 'button' })
  const paintStar = () => {
    star.setAttribute('aria-pressed', !!BIO.store.star[q.id])
    star.textContent = BIO.store.star[q.id] ? '已收藏' : '收藏'
  }
  star.onclick = () => {
    if (BIO.store.star[q.id]) delete BIO.store.star[q.id]
    else BIO.store.star[q.id] = 1
    BIO.save()
    paintStar()
  }
  paintStar()
  node.append(H('p', { class: 'meta' }, `${number ? `${number}　` : ''}${KIND[q.k]}　${q.src}`, star))
  let finished = false
  const finish = right => {
    if (finished) return
    finished = true
    node.classList.add(right ? 'right' : 'wrong')
    record(q, right)
    onDone?.(right)
  }
  // 把题目、使用者的回答和参考答案一起交给 AI 助教
  const teach = () => {
    const text = selector => $$(selector, node).map(n => n.innerText.trim()).join('\n')
    const written = $$('.stem input, textarea', node).map(n => n.value.trim()).filter(Boolean).join('；')
    const mine = q.k === 'c' ? text('.option.no') || '选择正确' : written || '没有填写'
    BIO.tutor.ask(q.p, `请讲解这道${KIND[q.k]}题，${q.k === 'c' ? '说明正确选项的依据，并指出其他选项的问题' : '对照参考答案批改我的回答，指出遗漏和错误'}。\n\n题目：${text('.stem')}\n${text('.option')}\n我的回答：${mine}\n参考答案：${text('.result > p:first-child, .answer')}`)
  }
  const explain = () => H('p', { class: 'back actions' }, H('a', { href: `#${q.p}` }, `回到知识点：${source.t}`),
    H('button', { class: 'button', type: 'button', onclick: teach }, q.k === 'c' ? '让 AI 讲解' : '让 AI 批改'))

  if (q.k === 'c') {
    const order = q.x ? q.o.map((_, i) => i) : shuffle(q.o.map((_, i) => i))
    const buttons = order.map((original, i) => H('button', {
      type: 'button', class: 'option', 'data-key': i + 1,
      onclick() {
        buttons.forEach((b, j) => {
          b.disabled = true
          if (order[j] === q.a) b.classList.add('yes')
        })
        if (original !== q.a) this.classList.add('no')
        const right = original === q.a
        result.replaceChildren(H('p', {}, H('b', {}, right ? '回答正确。' : `正确答案：${LETTER[order.indexOf(q.a)]}。`), H('span', { html: q.n ?? '' })), explain())
        finish(right)
      },
    }, H('i', {}, LETTER[i]), H('span', { html: q.o[original] })))
    node.append(H('p', { class: 'stem', html: q.q }), H('div', { class: 'options' }, buttons), result)
    return node
  }

  if (q.k === 'f') {
    const pieces = q.q.split(/_{2,}/)
    const inputs = q.a.map((_, i) => H('input', { type: 'text', 'aria-label': `第 ${i + 1} 空`, autocomplete: 'off', spellcheck: 'false' }))
    const stem = H('p', { class: 'stem' })
    pieces.forEach((piece, i) => {
      stem.append(H('span', { html: piece }))
      if (i < pieces.length - 1 && inputs[i]) stem.append(inputs[i])
    })
    if (pieces.length - 1 < inputs.length) stem.append(...inputs.slice(pieces.length - 1))
    const submit = H('button', { type: 'button', class: 'button hot' }, '核对答案')
    submit.onclick = () => {
      // 用顿号或“和”并列的相邻空格可以交换顺序
      const group = q.a.map(() => 0)
      for (let i = 1; i < group.length; i++) group[i] = /^\s*(、|和|与)\s*$/.test(pieces[i] ?? '') ? group[i - 1] : i
      const used = new Set()
      const marks = inputs.map((input, i) => {
        const hit = q.a.findIndex((a, j) => group[j] === group[i] && !used.has(j) && accepts(a).has(plain(input.value)))
        used.add(hit)
        const right = hit >= 0
        input.classList.add(right ? 'yes' : 'no')
        input.disabled = true
        return right
      })
      submit.remove()
      const right = marks.every(Boolean)
      const answer = H('p', {}, H('b', {}, right ? '回答正确。' : '参考答案：'), q.a.join('；'))
      const settle = ok => { judge.remove(); finish(ok) }
      const judge = H('p', { class: 'actions' },
        H('button', { type: 'button', class: 'button', onclick: () => settle(true) }, '意思相同，算我答对'),
        H('button', { type: 'button', class: 'button', onclick: () => settle(false) }, '我答错了'))
      result.replaceChildren(answer, ...(right ? [] : [judge]), explain())
      if (right) finish(true)
    }
    inputs.forEach((input, i) => {
      input.onkeydown = e => {
        if (e.key !== 'Enter') return
        e.stopPropagation()
        if (inputs[i + 1]) inputs[i + 1].focus()
        else submit.click()
      }
    })
    node.append(stem, submit, result)
    return node
  }

  const show = H('button', { type: 'button', class: 'button hot' }, '查看参考答案')
  const draft = H('textarea', { rows: 4, placeholder: '可以先写下自己的要点，再对照答案', 'aria-label': '我的回答' })
  show.onclick = () => {
    show.remove()
    const judge = H('p', { class: 'actions' },
      H('button', { type: 'button', class: 'button', onclick: () => { judge.remove(); finish(true) } }, '要点都答到了'),
      H('button', { type: 'button', class: 'button', onclick: () => { judge.remove(); finish(false) } }, '还需要复习'))
    result.replaceChildren(H('div', { class: 'answer', html: q.a }), judge, explain())
  }
  node.append(H('p', { class: 'stem', html: q.q }), draft, show, result)
  return node
}

// ---------- 刷题页面 ----------
const setup = { ch: new Set(), kind: new Set(['c', 'f']), mode: 'all', random: true }
const MODES = [['all', '全部'], ['new', '没做过'], ['wrong', '错题'], ['star', '收藏']]
const inMode = {
  all: () => true,
  new: q => !BIO.store.quiz[q.id],
  wrong: q => BIO.store.quiz[q.id]?.ok === 0,
  star: q => BIO.store.star[q.id],
}
const selection = () => BIO.quiz.filter(q => (!setup.ch.size || setup.ch.has(q.ch)) && setup.kind.has(q.k) && inMode[setup.mode](q))

// 未完成的刷题：place 为知识点编号，从选题页开始的一轮为空字符串
const pointRun = id => ({ place: id, list: BIO.quiz.filter(q => q.p === id), title: POINTS[INDEX.get(id)].t })
const revive = ({ ids, i, wrong, ...rest }) => {
  const find = id => BIO.quiz.find(q => q.id === id)
  // 题库更新后略过已经不存在的题目
  return { ...rest, list: ids.map(find).filter(Boolean), i: ids.slice(0, i).filter(find).length, wrong: wrong.map(find).filter(Boolean), resumed: true }
}
const unfinished = main => {
  const runs = Object.entries(BIO.store.runs).sort((a, b) => b[1].at - a[1].at)
  if (!runs.length) return null
  return H('section', { class: 'unfinished' }, H('h2', {}, '继续上次的刷题'),
    H('ul', {}, runs.map(([place, saved]) => H('li', {},
      H('div', {}, H('b', {}, saved.title),
        H('small', { class: 'mute' }, `已完成 ${saved.i} / ${saved.ids.length} 题，错 ${saved.wrong.length} 题　${new Date(saved.at).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}`),
        H('progress', { max: saved.ids.length, value: saved.i, 'aria-label': `${saved.title}的进度` })),
      H('button', { class: 'button hot', type: 'button', onclick: () => swap(() => run(main, revive(BIO.store.runs[place]))) }, '继续'),
      H('button', { class: 'link', type: 'button', onclick() { delete BIO.store.runs[place]; BIO.save(); this.closest(runs.length > 1 && this.closest('ul').childElementCount > 1 ? 'li' : 'section').remove() } }, '移除')))))
}

BIO.quizPage = (main, target) => {
  main.className = 'quiz'
  if (INDEX.has(target)) return run(main, BIO.store.runs[target] ? revive(BIO.store.runs[target]) : pointRun(target))
  const mod = BIO.tree.find(m => m.id === target)
  if (mod) setup.ch = new Set([mod.id])
  const start = H('button', { class: 'button hot big', type: 'button' })
  const paint = () => {
    const n = selection().length
    start.textContent = n ? `开始刷题（${n} 道）` : '当前条件下没有题目'
    start.disabled = !n
  }
  const title = () => {
    const names = BIO.tree.filter(m => setup.ch.has(m.id)).map(m => m.t)
    const range = !names.length ? '全部章节' : names.length > 2 ? `${names.length} 个章节` : names.join('、')
    return `刷题：${range}${setup.mode === 'all' ? '' : `，${MODES.find(m => m[0] === setup.mode)[1]}`}`
  }
  start.onclick = () => swap(() => run(main, { place: '', list: setup.random ? shuffle(selection()) : selection(), title: title() }))
  const chip = (set, value, label) => H('button', {
    type: 'button', class: 'chip', 'aria-pressed': set.has(value),
    onclick() {
      if (set.has(value)) set.delete(value)
      else set.add(value)
      this.setAttribute('aria-pressed', set.has(value))
      paint()
    },
  }, label)
  const tried = Object.values(BIO.store.quiz)
  const chapter = m => {
    const all = BIO.quiz.filter(q => q.ch === m.id)
    const did = all.filter(q => BIO.store.quiz[q.id]).length
    return chip(setup.ch, m.id, [BIO.glyph(m.id, 24), m.t, H('small', {}, did ? `${did}/${all.length}` : all.length)])
  }
  main.replaceChildren(
    H('section', { class: 'hero' }, BIO.drift(['gene', 'amino', 'virus', 'enzyme', 'nucleic', 'bacterium', 'atp', 'clinic', 'energy', 'key']), H('h1', {}, '刷题'),
      H('p', {}, `共 ${BIO.quiz.length} 道，来自课件章节习题、小测和各知识点练习。每道题都能回到对应知识点。`),
      tried.length > 0 && H('p', { class: 'mute' }, `已做 ${tried.length} 道，最近一次答对 ${tried.filter(r => r.ok).length} 道`),
      H('p', { class: 'mute' }, BIO.persistent ? '刷题进度、错题和收藏会自动保存在这个浏览器里。' : '当前网站不能保存记录，关闭页面后进度会清除。')),
    unfinished(main) ?? '',
    H('section', { class: 'setup' },
      ...['上', '下'].map(b => H('fieldset', {}, H('legend', {}, `生化${b}`), BIO.tree.filter(m => m.book === b).map(chapter))),
      H('fieldset', {}, H('legend', {}, '题型'), Object.entries(KIND).map(([k, name]) => chip(setup.kind, k, name))),
      H('fieldset', {}, H('legend', {}, '范围'), BIO.segment(MODES, setup.mode, v => { setup.mode = v; paint() })),
      H('fieldset', {}, H('legend', {}, '顺序'), BIO.segment([['1', '随机'], ['0', '按章节']], setup.random ? '1' : '0', v => { setup.random = v === '1' })),
      H('p', { class: 'mute' }, '不选择章节时包含全部章节。'), start))
  BIO.watch(main)
  paint()
}

// 人前胰岛素原的完整序列（110 个残基），答对一题延长一个氨基酸
const INSULIN = 'MALWMRLLPLLALLALWGPDPAAAFVNQHLCGSHLVEALYLVCGERGFFYTPKTRREAEDLQVGQVELGGGPGAGSLQPLALEGSLQKRGIVEQCCTSICSLYQLENYCN'
const SIDE = a => ('DE'.includes(a) ? 'c4' : 'KRH'.includes(a) ? 'c2' : 'STNQYC'.includes(a) ? 'c3' : 'c1')
function peptide(made) {
  const beads = H('div', { class: 'beads' })
  const ribosome = H('div', { class: 'ribosome' }, BIO.glyph('gene', 54))
  const label = H('p', { class: 'mute' })
  const bead = i => H('span', { class: SIDE(INSULIN[i % INSULIN.length]) }, INSULIN[i % INSULIN.length])
  const paint = () => { label.textContent = `答对一题，核糖体就为前胰岛素原接上一个氨基酸：${made} / ${INSULIN.length}${made >= INSULIN.length ? '，已完成一条肽链' : ''}` }
  for (let i = Math.max(0, made - 30); i < made; i++) beads.append(bead(i))
  paint()
  return {
    node: H('div', { class: 'peptide' }, H('div', { class: 'line', 'aria-hidden': 'true' }, beads, ribosome), label),
    made: () => made,
    add(right) {
      if (!right) {
        if (!calm.matches) ribosome.animate([{ transform: 'none' }, { transform: 'translateX(-6px) rotate(-5deg)' }, { transform: 'translateX(5px) rotate(4deg)' }, { transform: 'none' }], { duration: 380 })
        return
      }
      const node = bead(made++)
      beads.append(node)
      if (beads.childElementCount > 40) beads.firstChild.remove()
      paint()
      if (calm.matches) return
      const easing = 'cubic-bezier(.2,.9,.3,1.200)'
      for (const b of beads.children) b.animate([{ transform: 'translateX(34px)' }, { transform: 'none' }], { duration: 420, easing })
      node.animate([{ opacity: 0, transform: 'translateX(34px) scale(.3)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing })
    },
  }
}

// 网页更新后恢复正在进行的刷题与未提交的文字
let session = null
BIO.snapshot = () => ({ session: session && $('.run') ? session() : null })
BIO.resume = data => {
  if (data?.session && location.hash.startsWith('#quiz')) run(main, revive(data.session))
}

function run(main, { place, list, title, i = 0, wrong = [], made = 0, text = [], resumed = false }) {
  const chain = peptide(made)
  let answered = false
  const stage = H('div', { class: 'stage' })
  const fields = () => $$('input, textarea', stage)
  // 当前题答完后，下次从后一题继续
  session = () => ({ place, title, ids: list.map(q => q.id), i: i + answered, wrong: wrong.map(q => q.id), made: chain.made(), text: answered ? [] : fields().map(n => n.value), at: Date.now() })
  const keep = () => { BIO.store.runs[place] = session(); BIO.save() }
  stage.addEventListener('input', keep)
  const meter = H('i')
  const count = H('span', { class: 'mute' })
  const next = H('button', { class: 'button hot', type: 'button' }, '下一题')
  const show = () => {
    if (i >= list.length) return end()
    count.textContent = `${i + 1} / ${list.length}`
    meter.style.transform = `scaleX(${i / list.length})`
    const q = list[i]
    next.textContent = '跳过'
    const card = BIO.question(q, { onDone(right) { answered = true; if (!right) wrong.push(q); chain.add(right); keep(); next.textContent = i + 1 < list.length ? '下一题' : '查看结果' } })
    stage.replaceChildren(card)
    fields().forEach((n, k) => { n.value = text[k] ?? '' })
    text = []
    enter(card, 40)
  }
  const end = () => {
    delete BIO.store.runs[place]
    BIO.save()
    meter.style.transform = 'scaleX(1)'
    count.textContent = ''
    next.remove()
    stage.replaceChildren(H('div', { class: 'end' }, H('h2', {}, wrong.length ? `完成，${wrong.length} 道需要复习` : '全部完成'),
      wrong.length > 0 && H('ul', {}, [...new Set(wrong.map(q => q.p))].map(id => H('li', {}, H('a', { href: `#${id}` }, POINTS[INDEX.get(id)].t)))),
      H('div', { class: 'actions' },
        wrong.length > 0 && H('button', { class: 'button hot', type: 'button', onclick: () => run(main, { place, list: wrong, title }) }, '重做错题'),
        H('button', { class: 'button', type: 'button', onclick: () => BIO.quizPage(main, '') }, '返回选题'))))
  }
  next.onclick = () => {
    i++
    answered = false
    stage.replaceChildren()
    keep()
    show()
  }
  const again = () => {
    delete BIO.store.runs[place]
    BIO.save()
    run(main, place ? pointRun(place) : { place, list, title })
  }
  main.replaceChildren(H('section', { class: 'run' },
    H('div', { class: 'top' }, H('button', { class: 'link', type: 'button', onclick: () => BIO.quizPage(main, '') }, '返回选题'), H('h1', {}, title),
      resumed && H('button', { class: 'link', type: 'button', onclick: again }, '从第一题重做'), count),
    H('div', { class: 'meter' }, meter), chain.node, stage, H('div', { class: 'actions end' }, H('span', { class: 'mute keys' }, '键盘：1–4 选择，回车进入下一题'), next)))
  show()
}
addEventListener('keydown', e => {
  const stage = $('.run .stage')
  if (!stage || e.target.closest?.('input, textarea, select, .tutor') || e.metaKey || e.ctrlKey) return
  if (/^[1-7]$/.test(e.key)) $(`.option[data-key="${e.key}"]:not(:disabled)`, stage)?.click()
  if (e.key === 'Enter' && !e.target.matches('button, a')) $('.run > .actions .button')?.click()
})
