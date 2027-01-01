import assert from 'node:assert/strict'
import { loadScreenshots } from './screenshot-helpers.mjs'
import { captureScreenshot, gotoReady, waitForPageReady } from './browser-helpers.mjs'

export async function checkThemes(browser, base) {
  async function scenario(label, check, options = {}) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: 'light', reducedMotion: 'reduce', ...options })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    try {
      await check(page, context)
      assert.deepEqual(errors, [], `${label} 浏览器异常`)
      console.log(`通过：主题 / ${label}`)
    } finally { await context.close() }
  }
  async function state(page, mode, theme) {
    await page.waitForFunction(({ mode, theme }) => document.documentElement.dataset.themeMode === mode && document.documentElement.dataset.theme === theme, { mode, theme })
    assert.equal(await page.locator('html').evaluate(el => getComputedStyle(el).colorScheme), theme)
  }
  const settled = page => page.waitForFunction(() => !document.documentElement.classList.contains('theme-transition'))
  const overflow = async page => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '主题页面不应横向溢出')
  async function checkAccent(page, id) {
    await page.locator(`html[data-accent="${id}"] .swatches [data-accent="${id}"][aria-pressed="true"]`).waitFor({ state: 'attached' })
    const selected = page.locator('.swatches [aria-pressed="true"]')
    assert.equal(await selected.count(), 1)
    assert.equal(await selected.locator('svg').count(), 1)
    assert.equal(await page.locator('.accent-trigger').getAttribute('aria-label'), `主题色设置，当前${(await selected.textContent()).trim()}`)
    const spot = await selected.locator('span').evaluate(el => getComputedStyle(el).backgroundColor)
    assert.equal(await page.locator('.accent-chip').evaluate(el => getComputedStyle(el).backgroundColor), spot)
    assert.equal(await page.locator('.title-underline').evaluate(el => getComputedStyle(el).color), spot)
    assert.equal(await page.locator('.hero-cat [fill="var(--spot)"]').first().evaluate(el => getComputedStyle(el).fill), spot)
  }

  await scenario('八色明暗色板、键盘选择、焦点返回与恢复默认', async page => {
    await gotoReady(page, base)
    const trigger = page.locator('.accent-trigger')
    const panel = page.locator('#accent-panel')
    assert.equal(await trigger.innerText(), '')
    assert.ok(await trigger.locator('.accent-chip').isVisible())
    assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
    assert.equal(await page.evaluate(() => localStorage.getItem('kira:accent')), null)
    await checkAccent(page, 'red')
    await trigger.focus()
    await page.keyboard.press('Enter')
    await panel.waitFor()
    await page.keyboard.press('Tab')
    assert.ok(await panel.getByRole('button', { name: '恢复默认' }).evaluate(el => el === document.activeElement))
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Space')
    await checkAccent(page, 'orange')
    await page.keyboard.press('Escape')
    assert.ok(await panel.isHidden())
    assert.ok(await trigger.evaluate(el => el === document.activeElement))
    await trigger.click()
    const swatches = panel.locator('.swatches button')
    const palette = () => swatches.locator('span').evaluateAll(items => items.map(el => getComputedStyle(el).backgroundColor))
    const ids = await swatches.evaluateAll(items => items.map(el => el.dataset.accent))
    assert.equal(ids.length, 8)
    const light = await palette()
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme })
      await state(page, 'system', scheme)
      const colors = await palette()
      assert.equal(new Set(colors).size, 8)
      if (scheme === 'dark') assert.ok(colors.every((color, i) => color !== light[i]))
      for (const id of ids) {
        await panel.locator(`[data-accent="${id}"]`).click()
        await checkAccent(page, id)
        assert.deepEqual(await palette(), colors, '换色不能改变其他色块')
        assert.equal(await page.evaluate(() => localStorage.getItem('kira:accent')), id)
      }
      assert.equal(await page.evaluate(() => localStorage.getItem('kira:theme')), null)
    }
    await page.locator('.nav-github').focus()
    assert.ok(await panel.isHidden())
    await trigger.click()
    await page.locator('.hero-description').click()
    assert.ok(await panel.isHidden())
    await page.locator('.theme-button').click()
    await state(page, 'dark', 'dark')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await waitForPageReady(page)
    await checkAccent(page, 'pink')
    await trigger.click()
    await panel.getByRole('button', { name: '恢复默认' }).click()
    await checkAccent(page, 'red')
    assert.equal(await page.evaluate(() => localStorage.getItem('kira:accent')), 'red')
    assert.equal(await page.evaluate(() => localStorage.getItem('kira:theme')), 'dark')
  })

  await scenario('320px 手机导航互斥、点击区域、放大字号和滚动时保持展开', async page => {
    await gotoReady(page, base)
    const trigger = page.locator('.accent-trigger')
    const menu = page.locator('.menu-button')
    const panel = page.locator('#accent-panel')
    assert.equal(await trigger.innerText(), '')
    assert.ok(await trigger.locator('.accent-chip').isVisible())
    await menu.tap()
    await page.locator('#mobile-nav').waitFor()
    await trigger.tap()
    await panel.waitFor()
    await page.locator('#mobile-nav').waitFor({ state: 'hidden' })
    assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
    for (const size of [100, 200]) {
      await page.evaluate(size => { document.documentElement.style.fontSize = `${size}%` }, size)
      await overflow(page)
      assert.ok(await panel.evaluate(el => {
        const box = el.getBoundingClientRect()
        return box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight && el.scrollWidth <= el.clientWidth
      }))
      const actions = page.locator('.accent-trigger, .nav-actions > a, .nav-actions > button')
      assert.ok(await actions.evaluateAll(items => {
        const boxes = items.map(el => el.getBoundingClientRect())
        return boxes.every((box, i) => box.width >= 44 && box.height >= 44 && box.right <= innerWidth &&
          Math.abs(box.top - boxes[0].top) < 2 && (!i || box.left >= boxes[i - 1].right))
      }))
      assert.ok(await panel.locator('button').evaluateAll(items => items.every(el => el.offsetWidth >= 44 && el.offsetHeight >= 44)))
    }
    await panel.locator('[data-accent="blue"]').tap()
    await checkAccent(page, 'blue')
    await page.evaluate(() => window.scrollTo({ top: 400, behavior: 'instant' }))
    await page.waitForFunction(() => window.scrollY >= 400)
    assert.ok(await panel.evaluate(el => el.getBoundingClientRect().top > 0 && !el.closest('.is-hidden')))
    await menu.tap()
    await page.locator('#mobile-nav').waitFor()
    assert.ok(await panel.isHidden())
    assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
  }, { viewport: { width: 320, height: 740 }, isMobile: true, hasTouch: true })

  await scenario('主站和分享页实时同步主题色，清空存储后回到自动与朱红', async (page, context) => {
    await gotoReady(page, base)
    const share = await context.newPage()
    await gotoReady(share, `${base}/c/?w=invalid.value`)
    assert.equal(await share.locator('.accent-trigger').count(), 0)
    await page.locator('.accent-trigger').click()
    await page.locator('.swatches [data-accent="blue"]').click()
    await share.locator('html[data-accent="blue"]').waitFor()
    assert.equal(await share.locator('.button-secondary').evaluate(el => getComputedStyle(el).color),
      await page.locator('.hero-actions .button').evaluate(el => getComputedStyle(el).backgroundColor))
    await page.locator('.theme-button').click()
    await state(share, 'dark', 'dark')
    await checkAccent(page, 'blue')
    await share.evaluate(() => localStorage.setItem('kira:accent', 'green'))
    await checkAccent(page, 'green')
    await state(page, 'dark', 'dark')
    await share.evaluate(() => localStorage.clear())
    await checkAccent(page, 'red')
    await state(page, 'system', 'light')
  })

  for (const [width, height] of [[1440, 1000], [375, 812], [320, 740], [812, 375]]) {
    await scenario(`${width} 自动、循环选择、刷新、全站深色与图片`, async (page, context) => {
      await gotoReady(page, base)
      await state(page, 'system', 'dark')
      const button = page.locator('.theme-button')
      assert.equal(await button.innerText(), '')
      assert.match(await button.getAttribute('aria-label'), /自动（跟随系统）.*深色/)
      const rect = await button.boundingBox()
      assert.ok(rect.width >= 44 && rect.height >= 44)
      assert.equal(await page.locator('.site-header a[href="#download"]').count(), 0)
      assert.equal(await page.locator('.nav-github').innerText(), '')
      assert.ok(await page.locator('.nav-github').isVisible())
      assert.match(await page.locator('.nav-github').getAttribute('aria-label'), /GitHub/)
      assert.equal(await page.locator('.nav-qq').innerText(), '')
      assert.ok(await page.locator('.nav-qq').isVisible())
      assert.match(await page.locator('.nav-qq').getAttribute('aria-label'), /QQ 频道/)
      const iconColors = () => page.locator('.nav-github, .nav-qq').evaluateAll(elements => elements.map(element => getComputedStyle(element).color))
      const darkIconColors = await iconColors()
      assert.equal(darkIconColors[0], darkIconColors[1], '深色主题下 GitHub 和 QQ 图标颜色一致')
      assert.equal(await page.locator('.site-header .brand').innerText(), 'Kira.')
      assert.equal(await page.locator('.site-footer .brand').innerText(), 'Kira.')
      await button.click()
      await state(page, 'dark', 'dark')
      assert.equal(await page.locator('html.theme-transition').count(), 0, '实际配色不变时不应播放动画')
      assert.equal(await page.evaluate(() => localStorage.getItem('kira:theme')), 'dark')
      await page.reload({ waitUntil: 'domcontentloaded' })
      await waitForPageReady(page)
      await page.emulateMedia({ colorScheme: 'light' })
      await state(page, 'dark', 'dark')
      await button.click()
      await state(page, 'light', 'light')
      const lightIconColors = await iconColors()
      assert.equal(lightIconColors[0], lightIconColors[1], '浅色主题下 GitHub 和 QQ 图标颜色一致')
      assert.notEqual(lightIconColors[1], darkIconColors[1], 'QQ 图标颜色应跟随主题变化')
      await button.click()
      await state(page, 'system', 'light')
      await page.emulateMedia({ colorScheme: 'dark' })
      await state(page, 'system', 'dark')
      await overflow(page)
      await loadScreenshots(page)
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      const screenshots = await page.locator('[data-screenshot-id]').evaluateAll(images => images.map(image => ({
        id: image.dataset.screenshotId, src: image.getAttribute('src'), filter: getComputedStyle(image).filter,
      })))
      assert.equal(screenshots.length, 10)
      for (const image of screenshots) {
        const shared = ['reader', 'spread'].includes(image.id)
        assert.equal(image.src, `/screenshots/reading-edition/${image.id}${shared ? '' : '-dark'}.webp`)
        assert.equal(image.filter, shared ? 'brightness(0.85)' : 'none', `${image.id} 原生深色图不应额外压暗`)
      }
      await captureScreenshot(page, { path: `artifacts/theme-home-dark-${width}.png`, fullPage: true })
      await page.getByRole('button', { name: '放大查看：漫画首页', exact: true }).click()
      await page.locator('.image-preview-image').evaluate(el => el.decode())
      assert.equal(await page.locator('.image-preview').evaluate(el => getComputedStyle(el).colorScheme), 'dark')
      assert.equal(await page.locator('.image-preview-image').evaluate(el => getComputedStyle(el).filter), 'none')
      assert.match(await page.locator('.image-preview-image').getAttribute('src'), /discover-dark-full\.webp$/)
      assert.ok(await page.locator('.image-preview-viewport').evaluate(el => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1))
      await captureScreenshot(page, { path: `artifacts/theme-preview-dark-${width}.png` })
      const dimensions = () => page.locator('[data-screenshot-id]').evaluateAll(images => images.map(image => [image.dataset.screenshotId, image.clientWidth, image.clientHeight]))
      const darkDimensions = await dimensions()
      for (const theme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme: theme })
        await state(page, 'system', theme)
        const expected = `/screenshots/reading-edition/discover${theme === 'dark' ? '-dark' : ''}-full.webp`
        await page.waitForFunction(src => document.querySelector('.image-preview-image')?.getAttribute('src') === src, expected)
        await page.locator('.image-preview-image').evaluate(image => image.decode())
        assert.equal(await page.getByRole('link', { name: '查看原图', exact: true }).getAttribute('href'), expected)
        assert.deepEqual(await dimensions(), darkDimensions, '主题切换不改变页面截图尺寸')
        assert.ok(await page.locator('.image-preview-viewport').evaluate(element => element.scrollHeight <= element.clientHeight + 1 && element.scrollWidth <= element.clientWidth + 1))
      }
      await page.keyboard.press('Escape')
      await gotoReady(page, `${base}/#docs/login`)
      await page.locator('.prose-docs h1').waitFor()
      await state(page, 'system', 'dark')
      await overflow(page)
      assert.equal(await page.locator('.prose-docs img').first().evaluate(el => getComputedStyle(el).filter), 'brightness(0.85)')
      if (width === 375 || width === 1440) await captureScreenshot(page, { path: `artifacts/theme-docs-dark-${width}.png`, fullPage: true })
      if (width === 375) {
        await page.addStyleTag({ content: 'html { font-size: 200%; }' })
        await overflow(page)
        await captureScreenshot(page, { path: 'artifacts/theme-docs-dark-text-200.png', fullPage: true })
      }
      await button.click()
      await state(page, 'dark', 'dark')
      await gotoReady(page, `${base}/c/?w=invalid.value`)
      await state(page, 'dark', 'dark')
      assert.equal(await page.locator('.theme-button').count(), 0)
      assert.ok(await page.locator('#open-app').isDisabled())
      await overflow(page)
      if (width === 375 || width === 1440) await captureScreenshot(page, { path: `artifacts/theme-share-dark-${width}.png`, fullPage: true })
      const other = await context.newPage()
      await gotoReady(other, base)
      await other.locator('.theme-button').click()
      await state(other, 'light', 'light')
      await state(page, 'light', 'light')
      await other.evaluate(() => localStorage.clear())
      await state(page, 'system', 'dark')
    }, { viewport: { width, height }, colorScheme: 'dark', isMobile: width < 768, hasTouch: width < 768 })
  }

  await scenario('应用脚本加载前即恢复深色，首屏不闪浅色', async page => {
    await page.addInitScript(() => {
      localStorage.setItem('kira:theme', 'dark')
      localStorage.setItem('kira:accent', 'purple')
    })
    let release
    const gate = new Promise(resolve => { release = resolve })
    await page.route(/\/(assets\/index-[^/]+\.js|src\/main\.js)(\?.*)?$/, async route => {
      await gate
      await route.continue()
    })
    try {
      await page.goto(base, { waitUntil: 'commit' })
      await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark')
      assert.equal(await page.locator('html').getAttribute('data-accent'), 'purple')
      assert.equal(await page.locator('html').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(28, 30, 29)')
      assert.equal(await page.locator('.theme-button').count(), 0)
    } finally { release() }
    await page.locator('.theme-button').waitFor()
    await state(page, 'dark', 'dark')
    await checkAccent(page, 'purple')
  })

  for (const width of [1440, 375]) {
    await scenario(`${width} 真实双向圆形快照、按钮圆心、键盘、连点与清理`, async page => {
      await page.addInitScript(() => {
        window.__themeAnimations = []
        const animate = Element.prototype.animate
        Element.prototype.animate = function (frames, options) {
          const animation = animate.call(this, frames, options)
          if (options?.pseudoElement === '::view-transition-new(root)') {
            animation.pause()
            animation.currentTime = 350
            window.__themeAnimations.push({ animation, frames, options })
          }
          return animation
        }
      })
      await gotoReady(page, base)
      const button = page.locator('.theme-button')
      for (const [index, mode] of ['dark', 'light'].entries()) {
        const rect = await button.boundingBox()
        if (index === 0) await button.click()
        else { await button.focus(); await page.keyboard.press('Enter') }
        await page.waitForFunction(count => window.__themeAnimations.length === count, index + 1)
        await state(page, mode, mode)
        const sample = await page.evaluate(() => {
          const { frames, options } = window.__themeAnimations.at(-1)
          return { frames, options, oldZ: getComputedStyle(document.documentElement, '::view-transition-old(root)').zIndex, newZ: getComputedStyle(document.documentElement, '::view-transition-new(root)').zIndex }
        })
        const x = rect.x + rect.width / 2
        const y = rect.y + rect.height / 2
        assert.equal(sample.frames.clipPath[0], `circle(0px at ${x}px ${y}px)`)
        const radius = Number(sample.frames.clipPath[1].match(/^circle\(([\d.]+)px/)[1])
        assert.ok(radius >= Math.hypot(Math.max(x, width - x), Math.max(y, 812 - y)) - 1)
        assert.equal(sample.options.duration, 1000)
        assert.equal(sample.options.easing, 'ease-out')
        assert.equal(await page.evaluate(() => localStorage.getItem('kira:theme')), mode, '动画尚未结束也应保存选择')
        assert.ok(Number(sample.newZ) > Number(sample.oldZ))
        await button.evaluate(el => { el.click(); el.click() })
        assert.equal(await page.locator('html').getAttribute('data-theme-mode'), mode)
        assert.equal(await page.evaluate(() => window.__themeAnimations.length), index + 1)
        await page.evaluate(() => window.kiraTheme.setAccent('teal'))
        assert.equal(await page.evaluate(() => window.__themeAnimations.at(-1).animation.playState), 'paused', '换色不应取消明暗动画')
        await captureScreenshot(page, { path: `artifacts/theme-transition-${mode}-${width}.png` })
        await page.evaluate(() => window.__themeAnimations.at(-1).animation.finish())
        await settled(page)
        assert.equal(await page.evaluate(() => localStorage.getItem('kira:theme')), mode)
        assert.equal(await button.getAttribute('aria-disabled'), 'false')
      }
      await button.click()
      await state(page, 'system', 'light')
      assert.equal(await page.evaluate(() => window.__themeAnimations.length), 2, '回到同色自动模式不应生成动画')
      await page.emulateMedia({ colorScheme: 'dark' })
      await state(page, 'system', 'dark')
      assert.equal(await page.evaluate(() => window.__themeAnimations.length), 2, '系统变化直接更新')
      await page.emulateMedia({ colorScheme: 'light' })
      await state(page, 'system', 'light')
      await button.click()
      await page.waitForFunction(() => window.__themeAnimations.length === 3)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await settled(page)
      assert.equal(await page.evaluate(() => document.getAnimations().filter(item => item.effect?.pseudoElement).length), 0)
    }, { viewport: { width, height: 812 }, reducedMotion: 'no-preference', isMobile: width < 768, hasTouch: width < 768 })
  }

  for (const failure of ['missing', 'throw', 'ready', 'animate', 'storage']) {
    await scenario(`降级：${failure}`, async page => {
      await page.addInitScript(failure => {
        if (failure === 'missing') document.startViewTransition = undefined
        if (failure === 'throw') document.startViewTransition = () => { throw new Error('unavailable') }
        if (failure === 'ready') document.startViewTransition = update => {
          const done = Promise.resolve().then(update)
          return { ready: done.then(() => { throw new Error('snapshot failed') }), finished: done, skipTransition() {} }
        }
        if (failure === 'animate') {
          const animate = Element.prototype.animate
          Element.prototype.animate = function (frames, options) {
            if (options?.pseudoElement) throw new Error('pseudo animation unavailable')
            return animate.call(this, frames, options)
          }
        }
        if (failure === 'storage') {
          Storage.prototype.getItem = Storage.prototype.setItem = () => { throw new Error('blocked') }
        }
      }, failure)
      await gotoReady(page, base)
      if (failure === 'storage') {
        await checkAccent(page, 'red')
        await page.locator('.accent-trigger').click()
        await page.locator('.swatches [data-accent="amber"]').click()
        await checkAccent(page, 'amber')
      }
      const button = page.locator('.theme-button')
      await button.click()
      await state(page, 'dark', 'dark')
      await settled(page)
      await button.click()
      await state(page, 'light', 'light')
      await settled(page)
      assert.equal(await button.getAttribute('aria-disabled'), 'false')
      if (failure === 'storage') await checkAccent(page, 'amber')
    }, { reducedMotion: failure === 'storage' ? 'reduce' : 'no-preference' })
  }

  await scenario('自然时钟动画结束后不残留快照或填充动画', async page => {
    await gotoReady(page, base)
    await page.locator('.theme-button').click()
    await state(page, 'dark', 'dark')
    await settled(page)
    await page.waitForFunction(() => document.getAnimations()
      .filter(animation => animation.animationName !== 'screenshot-tag-float')
      .every(animation => animation.playState !== 'running'))
    assert.equal(await page.evaluate(() => document.getAnimations().filter(animation => animation.effect?.pseudoElement).length), 0)
  }, { reducedMotion: 'no-preference' })
}
