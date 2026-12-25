// AI 助教：使用者填写自己的大模型接口，结合当前知识点对话
BIO.tutor = (() => {
  // 以下服务的接口允许网页直接访问
  const SERVICES = [
    ['DeepSeek', 'https://api.deepseek.com'],
    ['通义千问', 'https://dashscope.aliyuncs.com/compatible-mode/v1'],
    ['Kimi', 'https://api.moonshot.cn/v1'],
    ['硅基流动', 'https://api.siliconflow.cn/v1'],
    ['OpenAI', 'https://api.openai.com/v1'],
    ['Gemini', 'https://generativelanguage.googleapis.com/v1beta/openai'],
    ['OpenRouter', 'https://openrouter.ai/api/v1'],
    ['本机 Ollama', 'http://localhost:11434/v1'],
  ]
  const QUICK = [
    ['讲明白', '请用通俗的话把这个知识点讲一遍，说清楚因果关系和考试重点。'],
    ['考考我', '请围绕这个知识点出一道题考我。先只给题目，等我回答以后再批改并讲解。'],
    ['举例子', '请用一个疾病、药物或生活中的例子说明这个知识点，并解释其中的机制。'],
    ['帮我记', '请给我一个好记的方法，并列出最容易混淆的地方。'],
  ]

  // ---------- 接口设置，只保存在使用者的浏览器 ----------
  const SLOT = 'bio-tree-ai'
  const FRESH = { kind: 'openai', base: SERVICES[0][1], model: '', key: '', keep: false }
  let conf = { ...FRESH }
  try { conf = { ...FRESH, ...JSON.parse(sessionStorage.getItem(SLOT) ?? localStorage.getItem(SLOT)) } } catch (error) { BIO.persistent = false }
  const store = () => {
    if (!BIO.persistent) return
    const text = JSON.stringify(conf)
    sessionStorage.setItem(SLOT, text)
    if (conf.keep) localStorage.setItem(SLOT, text)
    else localStorage.removeItem(SLOT)
  }
  let sample = null
  let sealed = false
  const local = base => ['localhost', '127.0.0.1', '[::1]'].includes(new URL(base).hostname)
  const ready = () => (conf.kind === 'claude' ? !!sample : !!conf.model && (!!conf.key || (conf.kind === 'openai' && local(conf.base))))
  document.addEventListener('securitypolicyviolation', e => { if (e.effectiveDirective === 'connect-src') sealed = true })

  let library
  const load = () => library ??= new Promise((done, fail) => {
    document.head.append(H('script', { src: 'lib/model.js', onload: () => done(MODEL), onerror: () => fail(new Error('模型接口模块载入失败')) }))
  })

  // ---------- 面板 ----------
  const title = H('small', {})
  const log = H('div', { class: 'talk', 'aria-live': 'polite' })
  const quick = H('div', { class: 'quick' })
  const input = H('textarea', { rows: 2, placeholder: '输入问题，回车发送', 'aria-label': '向 AI 提问' })
  const send = H('button', { class: 'button hot', type: 'submit' }, '发送')
  const form = H('form', { class: 'ask' }, input, send)
  const settings = H('form', { class: 'settings', hidden: true, autocomplete: 'off' })
  const panel = H('aside', { class: 'tutor', id: 'tutor', 'aria-label': 'AI 助教', hidden: true },
    H('div', { class: 'head' }, H('h2', {}, 'AI 助教', title),
      H('button', { class: 'link', type: 'button', onclick: () => { talk().stop?.abort(); talks.delete(place()); show() } }, '新对话'),
      H('button', { class: 'link', type: 'button', onclick: () => setup(settings.hidden) }, '设置'),
      H('button', { class: 'link', type: 'button', onclick: () => toggle(false) }, '关闭')),
    settings, log, quick, form)
  document.body.append(panel)

  // 每个知识点各有一段对话，切换知识点时跟随切换
  const talks = new Map()
  let pinned = null
  const place = () => pinned ?? current
  const talk = () => {
    const id = place()
    if (!talks.has(id)) talks.set(id, { id, messages: [], view: H('div', {}), stop: null, system: '' })
    return talks.get(id)
  }

  async function brief(id) {
    const rules = '你是生物化学助教，帮助中国大学生学习。使用中文，专业名词第一次出现时附英文。先回答问题，再解释原因，篇幅适中。公式使用 $…$ 或 $$…$$。提到本站知识点时，用 [标题](#编号) 写成链接，编号只能来自下面的列表。不确定的内容要直接说明。'
    const all = `本站全部知识点（编号：标题）：\n${POINTS.map(p => `${p.id}：${p.t}`).join('\n')}`
    if (!id) return `${rules}\n\n${all}`
    const p = POINTS[INDEX.get(id)]
    await BIO.need(p.m.id)
    return `${rules}\n\n使用者正在学习“${p.m.t}”模块的知识点“${p.t}”（${p.en}）。核心结论：${p.s}\n\n以下是本页正文，格式为 Markdown，其中 fig 代码块是页面上图的数据：\n\n${BIO.note[id]}\n\n${all}`
  }

  function show() {
    const t = talk()
    const p = POINTS[INDEX.get(t.id)]
    title.textContent = p ? p.t : '生物化学'
    log.replaceChildren(t.view)
    if (!t.messages.length && !t.view.childElementCount) t.view.append(H('p', { class: 'mute' }, p ? 'AI 会参考本页正文回答。可以点击下面的按钮，也可以直接提问。' : '可以询问任何生物化学问题。打开某个知识点后，AI 会参考那一页的正文。'))
    paint()
    log.scrollTop = log.scrollHeight
  }
  let picked = ''
  document.addEventListener('selectionchange', () => {
    const s = getSelection()
    if (panel.hidden || !s.anchorNode || !main.contains(s.anchorNode)) return
    const text = s.toString().trim().slice(0, 1200)
    if (!!text !== !!picked) { picked = text; paint() }
    picked = text
  })
  function paint() {
    const busy = !!talk().stop
    send.textContent = busy ? '停止' : '发送'
    const chips = place() ? QUICK : []
    quick.replaceChildren(...[...(picked ? [['解释选中的文字', () => `请解释这段文字：\n\n${picked}`]] : []), ...chips]
      .map(([name, text]) => H('button', { class: 'chip', type: 'button', disabled: busy, onmousedown: e => e.preventDefault(), onclick: () => say(typeof text === 'function' ? text() : text) }, name)))
  }

  // 接口设置完成后，继续发送之前的问题
  let waiting = ''
  function resume() {
    if (!waiting || !ready()) return
    const text = waiting
    waiting = ''
    input.value = ''
    say(text)
  }

  async function say(text) {
    const t = talk()
    if (t.stop || !text.trim()) return
    if (!ready()) { waiting = text; return setup(true) }
    setup(false)
    if (!t.messages.length) t.view.replaceChildren()
    const stop = t.stop = new AbortController()
    const question = { role: 'user', content: text }
    t.messages.push(question)
    const answer = H('div', { class: 'reply' }, H('p', { class: 'mute wait' }, '正在思考'))
    const mine = H('p', { class: 'mine' }, text)
    t.view.append(mine, answer)
    paint()
    log.scrollTop = log.scrollHeight
    let got = ''
    let queued = false
    const draw = () => {
      queued = false
      const near = log.scrollHeight - log.scrollTop - log.clientHeight < 80
      if (got) answer.innerHTML = MODEL.render(got)
      if (near && t.view.isConnected) log.scrollTop = log.scrollHeight
    }
    // 没有得到有效回答时，把问题移出对话记录
    const drop = () => { t.messages = t.messages.filter(m => m !== question) }
    const used = conf.kind === 'claude' ? { ...conf, sample } : conf
    try {
      await load()
      t.system ||= await brief(t.id)
      const out = await MODEL.ask(used, {
        system: t.system, messages: [...t.messages], signal: stop.signal,
        onText: all => { got = all; if (!queued) { queued = true; requestAnimationFrame(draw) } },
      })
      got = out.text
      // 流式读取被停止时可能正常返回已收到的部分
      stop.signal.throwIfAborted()
      draw()
      if (out.refused || !got) drop()
      else t.messages.push({ role: 'assistant', content: out.content })
      if (out.note || !got) answer.append(H('p', { class: 'mute' }, out.note || '模型没有返回内容。'))
    } catch (error) {
      draw()
      // Claude 拒绝回答时会撤回已经显示的部分
      if (error.code === 'refused') answer.replaceChildren()
      if (stop.signal.aborted) {
        if (got) t.messages.push({ role: 'assistant', content: got })
        else drop()
        $('.wait', answer)?.remove()
        answer.append(H('p', { class: 'mute' }, '已停止。'))
      } else {
        drop()
        $('.wait', answer)?.remove()
        answer.append(H('p', { class: 'fault', role: 'alert' }, sealed && used.kind !== 'claude' ? '当前网站禁止连接外部接口。请在其他网址打开本站，或下载后在本机打开，再使用自己的接口。' : window.MODEL ? MODEL.explain(error, used) : error.message),
          H('button', { class: 'button', type: 'button', onclick: () => { mine.remove(); answer.remove(); say(text) } }, '重试'))
      }
    } finally {
      t.stop = null
      if (t.view.isConnected) { paint(); log.scrollTop = log.scrollHeight }
    }
  }
  form.onsubmit = e => {
    e.preventDefault()
    const t = talk()
    if (t.stop) return t.stop.abort()
    if (!input.value.trim()) return
    const text = input.value
    if (ready()) input.value = ''
    say(text)
  }
  input.onkeydown = e => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return
    e.preventDefault()
    if (!talk().stop) form.requestSubmit()
  }

  // ---------- 设置 ----------
  function setup(on) {
    settings.hidden = !on
    log.hidden = quick.hidden = form.hidden = on
    if (!on) return
    let kind = conf.kind
    const base = H('input', { type: 'url', required: true, value: conf.base, spellcheck: 'false' })
    const model = H('input', { type: 'text', required: true, value: conf.model, list: 'models', spellcheck: 'false', placeholder: '填写服务商提供的模型名称' })
    const key = H('input', { type: 'password', value: conf.key, autocomplete: 'off', spellcheck: 'false', placeholder: '在服务商网站创建' })
    const keep = H('input', { type: 'checkbox' })
    keep.checked = conf.keep
    const names = H('datalist', { id: 'models' })
    const status = H('p', { class: 'mute', role: 'status' })
    const service = H('select', {}, SERVICES.map(([name, url]) => H('option', { value: url }, name)), H('option', { value: '' }, '其他服务'))
    const mark = () => { service.value = SERVICES.some(s => s[1] === base.value) ? base.value : '' }
    mark()
    service.onchange = () => { if (service.value) base.value = service.value; names.replaceChildren(); model.value = ''; if (!service.value) { base.value = ''; base.focus() } }
    base.oninput = mark
    const draft = () => ({ kind, base: base.value.trim().replace(/\/+$/, ''), model: model.value.trim(), key: key.value.trim(), keep: keep.checked })
    // key 只能经过加密连接发送，本机服务除外
    const check = c => {
      if (c.kind === 'claude') return ''
      if (!URL.canParse(c.base)) return '接口地址格式不正确。'
      if (new URL(c.base).protocol !== 'https:' && !local(c.base)) return '接口地址需要以 https:// 开头。'
      if (!c.key && !(c.kind === 'openai' && local(c.base))) return '请填写 API key。'
      return ''
    }
    const fetchNames = H('button', { class: 'button', type: 'button' }, '获取模型列表')
    fetchNames.onclick = async () => {
      const c = draft()
      status.textContent = check(c) || '正在获取'
      if (check(c)) return
      fetchNames.disabled = true
      try {
        const list = await (await load()).models(c)
        names.replaceChildren(...list.map(id => H('option', { value: id })))
        status.textContent = `找到 ${list.length} 个模型，点击模型输入框选择。`
        model.focus()
      } catch (error) {
        status.textContent = sealed ? '当前网站禁止连接外部接口。' : window.MODEL ? MODEL.explain(error, c) : error.message
      } finally { fetchNames.disabled = false }
    }
    const field = (name, node) => H('label', {}, H('span', {}, name), node)
    const own = H('div', { class: 'own' })
    const choose = next => {
      kind = next
      own.replaceChildren(...(kind === 'claude' ? [H('p', { class: 'mute' }, '使用你登录 claude.ai 的账号回答，用量计入你自己的账号，无需填写 key。')] : [
        kind === 'openai' && field('服务商', service), field('接口地址', base), field('API key', key), field('模型', model), names,
        H('div', { class: 'actions' }, fetchNames),
        H('label', { class: 'keep' }, keep, '在这台设备上记住 key'),
        H('p', { class: 'mute' }, 'key 只保存在你的浏览器里，只发送到上面填写的接口地址。不勾选时，关闭页面后自动清除。公用电脑请不要勾选。费用由服务商向你收取。'),
        window.claude?.use && H('p', { class: 'mute' }, 'claude.ai 会拦截页面连接外部接口。使用自己的接口时，请在其他网址打开本站，或下载后在本机打开。'),
      ].filter(Boolean)))
    }
    const options = [...(sample ? [['claude', 'Claude 账号']] : []), ['openai', 'OpenAI 兼容接口'], ['anthropic', 'Anthropic 接口']]
    settings.replaceChildren(
      H('h3', {}, '连接你自己的 AI'),
      BIO.segment(options, kind, next => {
        if (next === 'anthropic' && kind !== 'anthropic') { base.value = 'https://api.anthropic.com'; model.value = 'claude-opus-5-6'; key.value = '' }
        if (next === 'openai' && kind !== 'openai') { base.value = SERVICES[0][1]; model.value = ''; key.value = ''; mark() }
        choose(next)
      }), own, status,
      H('div', { class: 'actions' }, H('button', { class: 'button hot', type: 'submit' }, '保存'),
        conf.key && H('button', { class: 'link', type: 'button', onclick: () => { conf = { ...FRESH }; store(); setup(true) } }, '清除 key')))
    choose(kind)
    settings.onsubmit = e => {
      e.preventDefault()
      const c = draft()
      const fault = check(c)
      if (fault) { status.textContent = fault; return }
      // 更换接口后重新开始对话，已有回答只对原来的模型有效
      if (c.kind !== conf.kind || c.base !== conf.base || c.model !== conf.model || c.key !== conf.key) {
        for (const t of talks.values()) t.stop?.abort()
        talks.clear()
      }
      conf = c
      store()
      setup(false)
      show()
      input.focus()
      resume()
    }
  }

  const button = $('#ai')
  let probed = false
  function toggle(on, id = null) {
    pinned = id
    panel.hidden = !on
    document.body.classList.toggle('tutoring', on)
    button.setAttribute('aria-expanded', on)
    if (!on) return
    // 在 claude.ai 上可以使用访问者自己的 Claude
    if (!probed && window.claude?.use) {
      probed = true
      window.claude.use('sample').then(found => {
        sample = found
        if (!sample) return
        if (!conf.key) conf.kind = 'claude'
        if (!panel.hidden && !settings.hidden) setup(!ready())
        show()
        resume()
      })
    }
    load()
    show()
    setup(!ready())
    if (ready()) input.focus()
  }
  button.onclick = () => toggle(panel.hidden)
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { toggle(false); button.focus() } })

  return {
    // 切换知识点后更新面板
    follow() { pinned = null; if (!panel.hidden) show() },
    ask(id, text) { toggle(true, id); say(text) },
  }
})()
