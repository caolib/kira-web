// 两个静态入口共用；在首屏样式和 Vue 加载前恢复主题，避免浅色闪烁。
;(() => {
  const storageKey = 'kira:theme'
  const accentKey = 'kira:accent'
  const accents = [
    { id: 'red', name: '朱红' },
    { id: 'orange', name: '橘橙' },
    { id: 'amber', name: '琥珀' },
    { id: 'green', name: '松绿' },
    { id: 'teal', name: '青碧' },
    { id: 'blue', name: '海蓝' },
    { id: 'purple', name: '藤紫' },
    { id: 'pink', name: '莓粉' },
  ]
  const normalizeAccent = value => accents.some(color => color.id === value) ? value : accents[0].id
  const root = document.documentElement
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const colors = { light: '#f7f4ec', dark: '#1c1e1d' }
  const listeners = new Set()
  const normalize = value => ['system', 'dark', 'light'].includes(value) ? value : 'system'
  let mode = readMode()
  let accent = readAccent()

  function readAccent(fallback = accents[0].id) {
    try { return normalizeAccent(localStorage.getItem(accentKey)) }
    catch { return fallback }
  }

  function readMode(fallback = 'system') {
    try { return normalize(localStorage.getItem(storageKey)) }
    catch { return fallback }
  }

  function resolve(value = mode) {
    const selected = normalize(value)
    return selected === 'system' ? (media.matches ? 'dark' : 'light') : selected
  }

  function apply(source) {
    const theme = resolve()
    root.dataset.themeMode = mode
    root.dataset.theme = theme
    root.dataset.accent = accent
    root.style.colorScheme = theme
    root.style.backgroundColor = colors[theme]
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors[theme])
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme)
    for (const listener of listeners) listener({ mode, theme, accent, source })
  }

  function save() {
    try { localStorage.setItem(storageKey, mode) }
    catch { /* 存储被禁用时，当前页面仍可切换。 */ }
  }

  function onSystemChange() {
    if (mode === 'system') apply('system')
  }

  function onStorage(event) {
    if (event.key !== storageKey && event.key !== accentKey && event.key !== null) return
    try { if (event.storageArea !== localStorage) return }
    catch { return }
    if (event.key !== accentKey) mode = readMode(mode)
    if (event.key !== storageKey) accent = readAccent(accent)
    apply(event.key === accentKey ? 'accent' : 'storage')
  }

  function listen() {
    media.addEventListener('change', onSystemChange)
    window.addEventListener('storage', onStorage)
  }

  window.kiraTheme = {
    accents,
    get accent() { return accent },
    setAccent(value) {
      accent = normalizeAccent(value)
      apply('accent')
      try { localStorage.setItem(accentKey, accent) }
      catch { /* 存储不可用时保留当前页的选择。 */ }
    },
    get mode() { return mode },
    get theme() { return root.dataset.theme },
    resolve,
    save,
    setMode(value) {
      mode = normalize(value)
      apply('user')
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }

  apply('init')
  listen()
  window.addEventListener('pagehide', () => {
    media.removeEventListener('change', onSystemChange)
    window.removeEventListener('storage', onStorage)
  })
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return
    mode = readMode(mode)
    accent = readAccent(accent)
    apply('storage')
    listen()
  })
})()
