import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const source = readFileSync(new URL('../public/theme.js', import.meta.url), 'utf8')

function setup({ stored = null, accent = null, dark = false, blocked = false } = {}) {
  const root = { dataset: {}, style: {} }
  const tags = {}
  const media = new EventTarget()
  media.matches = dark
  const window = new EventTarget()
  window.matchMedia = () => media
  const storage = new Map()
  if (stored !== null) storage.set('kira:theme', stored)
  if (accent !== null) storage.set('kira:accent', accent)
  const localStorage = {
    getItem(key) { if (blocked) throw new Error('blocked'); return storage.get(key) ?? null },
    setItem(key, value) { if (blocked) throw new Error('blocked'); storage.set(key, value) },
  }
  const context = vm.createContext({
    window, localStorage,
    document: {
      documentElement: root,
      querySelector: selector => ({ setAttribute: (_, value) => { tags[selector] = value } }),
    },
  })
  vm.runInContext(source, context)
  return {
    root, tags, storage, theme: window.kiraTheme,
    system(value) { media.matches = value; media.dispatchEvent(new Event('change')) },
    storageEvent(value, key = 'kira:theme', area = localStorage) {
      if (area === localStorage) {
        if (key === null) storage.clear()
        else if (value === null) storage.delete(key)
        else storage.set(key, value)
      }
      window.dispatchEvent(Object.assign(new Event('storage'), { key, storageArea: area }))
    },
    hide() { window.dispatchEvent(new Event('pagehide')) },
    restore() { window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true })) },
  }
}

test('首次加载默认自动，跟随系统并同步根属性与浏览器配色，不写入存储', () => {
  for (const dark of [false, true]) {
    const { root, theme, tags, storage } = setup({ dark })
    assert.equal(theme.mode, 'system')
    assert.equal(theme.accent, 'red')
    assert.equal(root.dataset.accent, 'red')
    assert.equal(theme.theme, dark ? 'dark' : 'light')
    assert.equal(root.dataset.themeMode, 'system')
    assert.equal(root.style.colorScheme, theme.theme)
    assert.equal(root.style.backgroundColor, dark ? '#1c1e1d' : '#f7f4ec')
    assert.equal(tags['meta[name="theme-color"]'], root.style.backgroundColor)
    assert.equal(tags['meta[name="color-scheme"]'], theme.theme)
    assert.equal(storage.size, 0)
  }
})

test('八种主题色均可保存和恢复，明暗选择与主题色互不改写', () => {
  const { theme, root, storage, system } = setup()
  const ids = Array.from(theme.accents, color => color.id)
  assert.deepEqual(ids, ['red', 'orange', 'amber', 'green', 'teal', 'blue', 'purple', 'pink'])
  assert.equal(theme.accents[0].name, '朱红')
  for (const id of ids) {
    theme.setAccent(id)
    assert.equal(theme.accent, id)
    assert.equal(root.dataset.accent, id)
    assert.equal(storage.get('kira:accent'), id)
    assert.equal(storage.has('kira:theme'), false)
    const reloaded = setup({ stored: 'dark', accent: storage.get('kira:accent') })
    assert.equal(reloaded.root.dataset.accent, id)
    reloaded.theme.setMode('light')
    reloaded.theme.save()
    assert.equal(reloaded.storage.get('kira:accent'), id)
    reloaded.theme.setAccent('red')
    assert.equal(reloaded.storage.get('kira:theme'), 'light')
    assert.equal(reloaded.theme.theme, 'light')
  }
  system(true)
  assert.equal(theme.theme, 'dark')
  assert.equal(theme.accent, 'pink')
})

test('非法主题色回退朱红，存储被禁用时仍保留当前页面的选择', () => {
  for (const accent of ['', 'invalid', '__proto__']) {
    const app = setup({ accent, stored: 'dark' })
    assert.equal(app.root.dataset.accent, 'red')
    assert.equal(app.storage.get('kira:accent'), accent)
    app.theme.setAccent('purple')
    app.theme.setAccent(accent)
    assert.equal(app.theme.accent, 'red')
    assert.equal(app.storage.get('kira:accent'), 'red')
    assert.equal(app.theme.mode, 'dark')
  }
  const app = setup({ blocked: true })
  assert.equal(app.theme.accent, 'red')
  app.theme.setAccent('orange')
  app.system(true)
  app.hide()
  app.restore()
  assert.equal(app.theme.theme, 'dark')
  assert.equal(app.root.dataset.accent, 'orange')
  assert.equal(app.storage.size, 0)
})

test('跨标签页主题色单独同步，历史恢复、删除和清空按实际存储更新', () => {
  const app = setup({ stored: 'dark', accent: 'blue' })
  const changes = []
  app.theme.subscribe(state => changes.push([state.mode, state.accent, state.source]))
  app.storageEvent('pink', 'kira:accent', {})
  app.storageEvent('pink', 'other')
  assert.deepEqual(changes, [])
  // 模拟明暗动画已开始但尚未写入存储，此时另一页选择主题色。
  app.theme.setMode('light')
  app.storageEvent('teal', 'kira:accent')
  assert.deepEqual(changes.at(-1), ['light', 'teal', 'accent'])
  app.theme.save()
  app.hide()
  app.storageEvent('green', 'kira:accent')
  assert.equal(app.root.dataset.accent, 'teal')
  app.restore()
  assert.equal(app.root.dataset.accent, 'green')
  app.storageEvent(null, 'kira:accent')
  assert.equal(app.theme.accent, 'red')
  assert.equal(app.theme.mode, 'light')
  app.storageEvent('purple', 'kira:accent')
  app.storageEvent('unknown', 'kira:accent')
  assert.equal(app.theme.accent, 'red')
  app.storageEvent('amber', 'kira:accent')
  app.storageEvent(null, null)
  assert.deepEqual(changes.at(-1), ['system', 'red', 'storage'])
})

test('保存的显式主题优先于系统，非法偏好安全回退自动', () => {
  for (const stored of ['light', 'dark']) {
    const app = setup({ stored, dark: stored === 'light' })
    assert.equal(app.theme.mode, stored)
    assert.equal(app.theme.theme, stored)
    app.system(stored === 'dark')
    assert.equal(app.theme.theme, stored)
  }
  for (const stored of ['', 'invalid', '__proto__']) {
    const app = setup({ stored, dark: true })
    assert.equal(app.theme.mode, 'system')
    assert.equal(app.theme.theme, 'dark')
    assert.equal(app.theme.resolve(stored), 'dark')
  }
})

test('三态选择与实际配色分离，持久化不进入快照更新回调', () => {
  const app = setup()
  for (const mode of ['dark', 'light', 'system']) {
    app.theme.setMode(mode)
    assert.equal(app.theme.mode, mode)
    assert.equal(app.theme.theme, mode === 'dark' ? 'dark' : 'light')
    app.theme.save()
    assert.equal(app.storage.get('kira:theme'), mode)
  }
  app.system(true)
  assert.equal(app.theme.theme, 'dark')
  assert.equal(app.storage.get('kira:theme'), 'system')
})

test('存储读写被禁用时仍能选择和跟随系统', () => {
  const app = setup({ blocked: true, dark: true })
  assert.equal(app.theme.theme, 'dark')
  app.theme.setMode('light')
  assert.doesNotThrow(() => app.theme.save())
  assert.equal(app.theme.theme, 'light')
  app.theme.setMode('system')
  app.system(false)
  assert.equal(app.theme.theme, 'light')
})

test('跨标签页偏好与清空存储实时同步，忽略其他键及 sessionStorage', () => {
  const app = setup({ dark: true })
  app.storageEvent('light')
  assert.equal(app.theme.theme, 'light')
  app.storageEvent('dark', 'unrelated')
  assert.equal(app.theme.theme, 'light')
  app.storageEvent('dark', 'kira:theme', {})
  assert.equal(app.theme.theme, 'light')
  app.storageEvent(null, null)
  assert.equal(app.theme.mode, 'system')
  assert.equal(app.theme.theme, 'dark')
})

test('订阅可清理，离页取消系统监听，历史缓存恢复后重新同步', () => {
  const app = setup()
  const changes = []
  const unsubscribe = app.theme.subscribe(state => changes.push(state.source))
  app.system(true)
  assert.deepEqual(changes, ['system'])
  unsubscribe()
  app.hide()
  app.system(false)
  assert.equal(app.theme.theme, 'dark')
  app.restore()
  assert.equal(app.theme.theme, 'light')
  app.system(true)
  assert.equal(app.theme.theme, 'dark')
  assert.deepEqual(changes, ['system'])
})

test('两个入口都在正文前同步加载共享主题脚本和色板', () => {
  for (const entry of ['../index.html', '../public/c/index.html']) {
    const html = readFileSync(new URL(entry, import.meta.url), 'utf8')
    assert.match(html, /<script src="\/theme\.js"><\/script>/)
    assert.match(html, /<link rel="stylesheet" href="\/theme\.css"/)
    assert.ok(html.indexOf('/theme.js') < html.indexOf('<body>'))
  }
})

test('八种主题色的深浅色文字、按钮、大标题及选中标记均达到对比度要求', () => {
  const css = readFileSync(new URL('../public/theme.css', import.meta.url), 'utf8')
  const tokens = block => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[\da-f]{6});/g)].map(token => [token[1], token[2]]))
  const blocks = [...css.matchAll(/^:root(?:\[data-theme='dark'\])?\s*\{([^}]+)\}/gm)].map(match => tokens(match[1]))
  assert.equal(blocks.length, 2)
  const accents = new Map([...css.matchAll(/^\[data-accent='(\w+)'\]\s*\{([^}]+)\}/gm)].map(match => [match[1], tokens(match[2])]))
  assert.deepEqual([...accents.keys()].sort(), Array.from(setup().theme.accents, color => color.id).sort())
  function luminance(hex) {
    const rgb = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255)
      .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
    return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722
  }
  function check(label, colors, fg, bg, minimum = 4.5) {
    const values = [luminance(colors[fg]), luminance(colors[bg])].sort((a, b) => b - a)
    const contrast = (values[0] + .05) / (values[1] + .05)
    assert.ok(contrast >= minimum, `${label} ${fg}/${bg}: ${contrast.toFixed(2)}`)
  }
  for (const [index, colors] of blocks.entries()) {
    const scheme = index === 0 ? 'light' : 'dark'
    const pairs = ['paper', 'surface', 'sage', 'footer', 'warning-surface'].flatMap(bg => [['ink', bg], ['muted', bg], ['accent', bg]])
    pairs.push(['on-accent', 'accent'], ['on-accent', 'accent-hover'], ['on-ink', 'ink'])
    for (const [fg, bg] of pairs) check(scheme, colors, fg, bg)
    for (const [id, palette] of accents) {
      const label = `${scheme} ${id}`
      const spot = palette[`${scheme}-spot`]
      if (id === 'red') assert.equal(spot, colors.spot)
      const accent = id === 'red' ? colors.accent : palette[`${scheme}-accent`]
      const variant = { ...colors, accent, spot }
      for (const bg of ['paper', 'surface', 'footer', 'warning-surface']) check(label, variant, 'accent', bg)
      check(label, variant, 'on-accent', 'accent')
      check(label, variant, 'spot', 'paper', 3)
      check(label, variant, 'on-accent', 'spot', 3)
    }
  }
})
