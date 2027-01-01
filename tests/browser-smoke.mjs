import assert from 'node:assert/strict'
import { loadScreenshots } from './screenshot-helpers.mjs'
import { site } from '../src/content/site.js'
import { captureScreenshot, gotoReady, waitForPageReady } from './browser-helpers.mjs'
import { browserViewports, quickViewports } from './browser-options.mjs'
import { mockReleaseManifest } from './release-fixture.js'

async function checkOverflow(page, label) {
  const size = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }))
  assert.ok(size.content <= size.viewport + 1, `${label} 横向溢出: ${JSON.stringify(size)}`)
}

async function checkChapterPosition(page, id) {
  const { top, header } = await page.locator(`#${id}`).evaluate(section => ({
    top: Math.min(...[...section.querySelectorAll('.section-heading, .novel-header, .download-copy, .download-panel')]
      .map(element => element.getBoundingClientRect().top)),
    header: document.querySelector('.site-header').offsetHeight,
  }))
  assert.ok(top >= header && top <= header + 32, `${id} 正文起点 ${top}px 应紧邻顶栏预留区 ${header}px`)
}

async function checkPackageName(page) {
  const link = page.locator('.download-cta')
  const name = decodeURIComponent(new URL(await link.getAttribute('href')).pathname.split('/').pop())
  assert.equal(await link.locator('.download-asset-copy > span').innerText(), name, '按钮应显示下载地址对应的完整文件名')
}

async function checkAndroidRow(page) {
  const picker = await page.locator('.architecture-trigger').boundingBox()
  const mirror = await page.locator('.download-source-toggle').boundingBox()
  assert.ok(picker.x + picker.width < mirror.x && Math.abs(picker.y - mirror.y) <= 2, 'Android 架构和镜像按钮应左右同排且互不遮挡')
}

async function checkPreviewFit(page, label) {
  const regions = await page.locator('.image-preview, .image-preview-panel, .image-preview-viewport').evaluateAll(elements => elements.map(el => ({ height: el.clientHeight, content: el.scrollHeight, width: el.clientWidth, contentWidth: el.scrollWidth })))
  assert.ok(regions.every(region => region.content <= region.height + 1 && region.contentWidth <= region.width + 1), `${label} 不应需要滚动: ${JSON.stringify(regions)}`)
}

export async function checkBrowserSmoke(browser, base, { quick = false } = {}) {
  const results = []
  for (const [width, height] of quick ? quickViewports : browserViewports) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', isMobile: width < 768, hasTouch: width < 768 })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await mockReleaseManifest(page)
    await gotoReady(page, base)
    await page.locator('h1').waitFor()
    await checkOverflow(page, `${width} 首页`)
    assert.equal(await page.title(), 'Kira — 让日常闪闪发光')
    assert.equal(await page.locator('#hero-title').textContent(), '翻开故事，让平凡的日常闪闪发光。')
    const titleFonts = await page.locator('#hero-title, #hero-title .title-underline').evaluateAll(elements =>
      elements.map(element => getComputedStyle(element).fontFamily.split(',')[0].replaceAll('"', '')))
    assert.deepEqual(titleFonts, ['HY YouYuan', 'HY YouYuan'], '主标题和强调文字都优先使用汉仪有圆')
    const heroShots = page.locator('#hero-top .phone-shot img')
    assert.deepEqual(await heroShots.evaluateAll(images => images.map(image => image.dataset.screenshotId)), ['discover', 'reader'], '首屏展示漫画首页和阅读界面的应用截图')
    await heroShots.evaluateAll(images => Promise.all(images.map(image => image.decode())))
    const line = page.locator('#cover-line')
    const firstLine = await line.textContent()
    await page.getByRole('button', { name: '切换漫画对白' }).click()
    assert.notEqual(await line.textContent(), firstLine, '点击气泡应切换对白')
    assert.equal(await page.locator('#reading-flow .phone-shot').count(), 2, '书签和评论截图归入同一部分')
    assert.deepEqual(await page.locator('#reading-flow .flow-number').allTextContents(), ['01', '02', '03', '04'], '续读、合并、总结和疑似剧透沿用编号说明')
    assert.equal(await page.locator('#reading-flow ul:not(.summary-body ul)').count(), 0, '功能说明不应重复渲染成列表')
    assert.equal(await page.locator('#reading-flow .summary-body li').count(), 3, 'AI 总结展示三条要点')
    const spoiler = page.getByRole('button', { name: '点击查看疑似剧透评论' })
    assert.equal(await page.locator('.spoiler-opened').count(), 0)
    await spoiler.click()
    assert.ok(await page.locator('.spoiler-opened .c-body').isVisible())
    await page.getByRole('button', { name: '遮挡', exact: true }).click()
    assert.ok(await spoiler.isVisible())
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForFunction(() => scrollY === 0 && document.querySelector('.site-header:not(.is-hidden) .header-surface')?.getBoundingClientRect().top >= -0.1)
    const actions = await page.locator('.nav-actions > a, .nav-actions > button').evaluateAll(elements => elements
      .filter(element => element.getClientRects().length)
      .map(element => { const { x, y, width, height } = element.getBoundingClientRect(); return { x, y, width, height } }))
    assert.equal(actions.length, width < 768 ? 4 : 3, `${width} 顶部图标数量`)
    assert.equal(actions[0].y, (await page.locator('.site-header .brand').boundingBox()).y, `${width} 品牌与顶部图标应保持同一行`)
    const qq = page.locator('.nav-github + .nav-qq')
    assert.ok(await qq.isVisible(), `${width} QQ 图标应位于 GitHub 右侧且直接可见`)
    assert.equal(await qq.innerText(), '')
    assert.match(await qq.getAttribute('aria-label'), /QQ 频道/)
    assert.equal(await qq.getAttribute('href'), site.qqChannelUrl)
    assert.equal(await qq.getAttribute('target'), '_blank')
    await context.route(site.qqChannelUrl, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>QQ 频道</title>' }))
    const [popup] = await Promise.all([page.waitForEvent('popup'), qq.click()])
    await popup.waitForLoadState()
    assert.equal(popup.url(), site.qqChannelUrl, `${width} QQ 图标应打开 QQ 频道`)
    assert.equal(await popup.evaluate(() => window.opener), null)
    await popup.close()
    for (const [index, action] of actions.entries()) {
      assert.ok(action.width >= 44 && action.height >= 44, `${width} 顶部图标点击区域至少 44px`)
      if (index === 0) continue
      const previous = actions[index - 1]
      assert.ok(Math.abs(action.x - previous.x - previous.width - 8) < 1, `${width} 顶部图标间距应为 8px`)
      assert.equal(action.y, previous.y, `${width} 顶部图标应对齐`)
    }
    await captureScreenshot(page.locator('.site-header'), { path: `artifacts/nav-spacing-${width}.png` })
    if (!quick || process.env.TEST_SCREENSHOTS === '1') await loadScreenshots(page)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await captureScreenshot(page, { path: `artifacts/home-${width}.png`, fullPage: true })
    assert.equal(await page.locator('canvas').count(), 0, '新首页不应加载 3D 画布')

    const previewButton = page.getByRole('button', { name: '放大查看：漫画首页', exact: true })
    await previewButton.click()
    await page.locator('dialog[open]').waitFor()
    await page.locator('.image-preview-image').evaluate(image => image.decode())
    await checkPreviewFit(page, `${width} 首页预览`)
    const viewportBox = await page.locator('.image-preview-viewport').boundingBox()
    await page.mouse.move(viewportBox.x + viewportBox.width / 2, viewportBox.y + viewportBox.height / 2)
    await page.mouse.wheel(0, -400)
    await page.locator('.image-preview-viewport.is-zoomed').waitFor()
    const zoomed = await page.locator('.image-preview-viewport').evaluate(element => ({
      percent: Number(document.querySelector('.image-preview-hint').textContent.match(/(\d+)%/)?.[1] || 0),
      scroll: element.scrollHeight,
      client: element.clientHeight,
    }))
    assert.ok(zoomed.percent > 100, `${width} 滚轮向上应放大图片`)
    assert.ok(zoomed.scroll > zoomed.client, `${width} 放大后图片应超过可视区域`)
    assert.match(await page.locator('.image-preview-hint').innerText(), /% · 滚轮/)
    const scrollTop = await page.locator('.image-preview-viewport').evaluate(element => element.scrollTop)
    assert.ok(scrollTop > 0, `${width} 放大后应围绕光标定位并可滚动`)
    await page.mouse.move(viewportBox.x + viewportBox.width / 2, viewportBox.y + viewportBox.height / 2)
    await page.mouse.down()
    await page.mouse.move(viewportBox.x + viewportBox.width / 2, viewportBox.y + viewportBox.height / 2 - 60)
    await page.mouse.up()
    assert.ok(await page.locator('.image-preview-viewport').evaluate((element, previous) => element.scrollTop > previous, scrollTop), `${width} 拖动应平移放大后的图片`)
    for (let step = 0; step < 8; step++) await page.keyboard.press('-')
    await page.waitForFunction(() => !document.querySelector('.image-preview-viewport.is-zoomed'))
    await checkPreviewFit(page, `${width} 缩回整图`)
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('dialog[open]').count(), 0)
    assert.equal(await page.evaluate(() => document.body.style.overflow), '')
    assert.ok(await previewButton.evaluate(el => el === document.activeElement), '关闭预览应恢复焦点')

    await page.getByRole('link', { name: '下载 Kira', exact: true }).first().click()
    await page.locator('#download').waitFor()
    await page.locator('.download-cta').waitFor()
    await checkChapterPosition(page, 'download')
    if (width === 1440) {
      const chapters = ['experience', 'reading-flow', 'wide-spread', 'novel-corner', 'download']
      for (const index of [3, 2, 1, 0]) {
        await page.locator('.rail-item').nth(index + 1).click()
        await checkChapterPosition(page, chapters[index])
      }
      await page.locator('.rail-item').first().click()
      assert.equal(await page.evaluate(() => scrollY), 0)
      for (const [index, chapter] of chapters.entries()) {
        await page.locator('.rail-item').nth(index + 1).click()
        await checkChapterPosition(page, chapter)
      }
    }
    const mirrorGuide = page.locator('.mirror-guide')
    const mirrorPointer = page.locator('.mirror-pointer')
    assert.equal(await mirrorGuide.locator('.mirror-guide-copy').textContent(), '下载失败？先试试镜像喵！')
    assert.equal(await mirrorPointer.getAttribute('viewBox'), '0 0 138 80', '镜像提示使用顶部同款探头猫')
    const mirrorGeometry = await mirrorPointer.evaluate((pointer, button) => {
      const p = pointer.getBoundingClientRect()
      const b = button.getBoundingClientRect()
      const bubble = pointer.parentElement.querySelector('.mirror-guide-copy').getBoundingClientRect()
      return {
        pointerEvents: getComputedStyle(pointer).pointerEvents,
        color: getComputedStyle(pointer).color,
        ink: getComputedStyle(document.body).color,
        bubbleBottom: bubble.bottom,
        catTop: p.top,
        overlapsTop: p.bottom > b.top && p.left < b.right && p.right > b.left,
        overflow: document.documentElement.scrollWidth - innerWidth,
      }
    }, await page.locator('.download-source-toggle').elementHandle())
    assert.equal(mirrorGeometry.pointerEvents, 'none', '探头猫不应挡住镜像按钮点击')
    assert.equal(mirrorGeometry.color, 'rgb(28, 30, 29)', '探头猫线条使用黑色墨线')
    assert.ok(mirrorGeometry.bubbleBottom <= mirrorGeometry.catTop, '对白气泡不能挡住探头猫头部')
    assert.equal(await mirrorPointer.evaluate(element => getComputedStyle(element).getPropertyValue('--spot').trim()), '#1c1e1d', '探头猫不应使用主题色')
    assert.equal(await mirrorGuide.locator('.mirror-guide-copy').evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(255, 255, 255)', '对白气泡使用白底')
    assert.equal(await mirrorGuide.locator('.mirror-guide-copy').evaluate(element => getComputedStyle(element).borderTopColor), 'rgb(28, 30, 29)', '对白气泡使用黑线')
    assert.equal(mirrorGeometry.overlapsTop, true, '探头猫应趴在镜像按钮上沿')
    assert.ok(mirrorGeometry.overflow <= 1, '镜像提示不应造成横向溢出')
    const architecture = page.getByRole('combobox', { name: /安装包架构/ })
    assert.equal(await architecture.innerText(), 'ARM64')
    await checkAndroidRow(page)
    await checkPackageName(page)
    assert.doesNotMatch(await page.locator('.release-downloads').innerText(), /安装包架构|推荐/)
    assert.equal(await page.locator('.release-assets a').count(), 1, '只显示当前架构的下载链接')
    const originalDownload = await page.locator('.download-cta').getAttribute('href')
    assert.match(originalDownload, /^https:\/\/github\.com\/caolib\/kira\/releases\/download\/.*-arm64-v8a\.apk$/)
    await page.getByRole('button', { name: '使用镜像', exact: true }).click()
    await checkAndroidRow(page)
    await checkPackageName(page)
    assert.equal(await page.locator('.download-cta').getAttribute('href'), site.downloadMirrorPrefix + originalDownload)
    assert.match(await page.locator('.download-cta').innerText(), /镜像下载/)
    assert.match(await page.locator('.download-cta').innerText(), /gh-proxy\.org/)
    await page.getByRole('button', { name: '使用原链接', exact: true }).click()
    assert.equal(await page.locator('.download-cta').getAttribute('href'), originalDownload)
    await architecture.click()
    await page.getByRole('option', { name: /ARMv7/ }).click()
    await checkPackageName(page)
    assert.match(await page.locator('.download-cta').getAttribute('href'), /-armeabi-v7a\.apk$/)
    await architecture.press('End')
    // 键盘展开菜单后，停在上次点击位置的指针不应抢走高亮。
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const lastOption = page.getByRole('option').last()
    assert.equal(await architecture.getAttribute('aria-activedescendant'), await lastOption.getAttribute('id'))
    await architecture.press('Enter')
    await checkPackageName(page)
    assert.match(await page.locator('.download-cta').getAttribute('href'), /-x86_64\.apk$/)
    await architecture.press('ArrowDown')
    await architecture.press('Escape')
    assert.equal(await architecture.getAttribute('aria-expanded'), 'false')
    await page.locator('input[value="windows"]').check()
    assert.match(await page.locator('.platform-description').innerText(), /大一点的屏幕/)
    assert.equal(await architecture.count(), 0)
    await checkPackageName(page)
    assert.match(await page.locator('.download-cta').getAttribute('href'), /-windows-x64-setup\.exe$/)
    await page.locator('input[value="ios"]').check()
    assert.equal(await page.locator('.download-cta').getAttribute('href'), site.iosReleasesUrl, '无 IPA 时链接到 iOS 发布页')
    assert.equal(await mirrorGuide.count(), 0)
    await page.locator('input[value="linux"]').check()
    assert.equal(await page.locator('.download-cta').count(), 0, '无安装包时应清除上一平台的下载链接')
    await page.locator('input[value="macos"]').check()
    assert.match(await page.locator('.download-cta').getAttribute('href'), /-macos-universal\.dmg$/)
    await checkPackageName(page)
    await page.locator('.faq-list summary').first().click()
    assert.equal(await page.locator('.faq-list details[open]').count(), 1)

    if (width < 768) {
      await page.getByRole('button', { name: '打开导航', exact: true }).click()
      await page.locator('#mobile-nav').getByRole('link', { name: /使用指南/ }).click()
      await page.locator('#mobile-nav').waitFor({ state: 'detached' })
    } else {
      await page.locator('.desktop-nav').getByRole('link', { name: '使用指南', exact: true }).click()
    }
    await page.locator('.prose-docs h1').waitFor()
    assert.match(await page.title(), /下载与安装/)
    await checkOverflow(page, `${width} 文档`)
    if (width === 375 || width === 1440) await captureScreenshot(page, { path: `artifacts/docs-${width}.png`, fullPage: true })

    if (width < 768) {
      assert.equal(await page.locator('select').count(), 0, '手机指南不应使用原生下拉列表')
      await page.locator('.mobile-doc-directory summary').click()
      await checkOverflow(page, `${width} 展开的指南目录`)
      if (width === 375) await captureScreenshot(page.locator('.mobile-doc-directory'), { path: 'artifacts/docs-directory-375.png' })
      await page.keyboard.press('Escape')
      assert.equal(await page.locator('.mobile-doc-directory[open]').count(), 0)
      await page.keyboard.press('Enter')
      await page.getByRole('navigation', { name: '手机指南目录', exact: true }).getByRole('link', { name: /令牌登录/ }).click()
      assert.equal(await page.locator('.mobile-doc-directory[open]').count(), 0)
    } else await page.locator('.docs-nav').getByRole('link', { name: /令牌登录/ }).click()
    await page.waitForFunction(() => document.querySelector('.prose-docs h1')?.textContent === '令牌登录')
    assert.match(page.url(), /#docs\/login$/)
    await checkOverflow(page, `${width} 登录指南`)
    const docImage = page.locator('.doc-image-trigger').first()
    await docImage.scrollIntoViewIfNeeded()
    await docImage.focus()
    await page.keyboard.press('Enter')
    await page.locator('dialog[open]').waitFor()
    await page.locator('.image-preview-image').evaluate(image => image.decode())
    await checkPreviewFit(page, `${width} 文档预览`)
    if (width === 812) await captureScreenshot(page, { path: 'artifacts/preview-landscape.png' })
    await page.getByRole('button', { name: '原始像素', exact: true }).click()
    assert.equal(await page.locator('.image-preview-viewport.is-original').count(), 1)
    await page.getByRole('button', { name: '适合窗口', exact: true }).click()
    await checkPreviewFit(page, `${width} 适合窗口`)
    await page.keyboard.press('Escape')
    assert.ok(await docImage.evaluate(el => el === document.activeElement), '文档预览应恢复图片按钮焦点')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await waitForPageReady(page)
    assert.equal(await page.locator('.prose-docs h1').innerText(), '令牌登录')
    await page.goBack({ waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => document.querySelector('.prose-docs h1')?.textContent === '下载与安装')
    assert.deepEqual(errors, [], `${width} 浏览器异常`)
    results.push({ viewport: `${width}×${height}`, home: 'pass', preview: 'pass', download: 'pass', docs: 'pass', history: 'pass', overflow: 'none' })
    await context.close()
  }

  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' })
  const page = await context.newPage()
  await gotoReady(page, `${base}/#docs/AI`)
  await checkOverflow(page, 'AI 指南')
  const images = await page.locator('.prose-docs img').evaluateAll(images => images.map(image => image.src))
  for (const src of images) assert.equal((await context.request.get(src)).status(), 200, src)
  await mockReleaseManifest(page)
  await gotoReady(page, `${base}/#download`)
  await page.locator('.architecture-trigger').waitFor()
  await checkChapterPosition(page, 'download')
  await page.addStyleTag({ content: 'html { font-size: 200%; }' })
  await checkOverflow(page, '200% 字体')
  await captureScreenshot(page, { path: 'artifacts/home-text-200.png', fullPage: true })
  await gotoReady(page, `${base}/c/?w=abc.def`)
  assert.ok(await page.locator('#open-app').isDisabled())
  assert.match(await page.locator('#status-title').innerText(), /无效/)
  await checkOverflow(page, '无效分享页')
  await captureScreenshot(page, { path: 'artifacts/share-invalid-375.png', fullPage: true })
  await gotoReady(page, `${base}/c/?w=test-manga_01`)
  assert.ok(await page.locator('#open-app').isEnabled())
  assert.match(await page.locator('#status').innerText(), /尝试|请求/)
  await checkOverflow(page, '有效分享页')
  await captureScreenshot(page, { path: 'artifacts/share-375.png', fullPage: true })
  assert.equal((await context.request.get(`${base}/.well-known/assetlinks.json`)).status(), 200)
  await context.close()

  console.table(results)
  console.log('通过：响应式页面、预览焦点、下载选择、FAQ、文档深链/历史、图片、200% 缩放、分享页及域名验证文件。')
}

export async function checkScreenshotMotion(browser, base) {
  const motionContext = await browser.newContext({ viewport: { width: 812, height: 375 }, reducedMotion: 'no-preference', colorScheme: 'light' })
  const motionPage = await motionContext.newPage()
  await gotoReady(motionPage, base)
  await motionPage.locator('.study-wide').scrollIntoViewIfNeeded()
  await motionPage.waitForFunction(() => document.getAnimations().filter(animation => animation.animationName !== 'screenshot-tag-float').every(animation => animation.playState !== 'running'))
  await motionPage.getByRole('button', { name: '放大查看：横屏跨页阅读', exact: true }).click()
  await motionPage.locator('.image-preview-image').evaluate(image => image.decode())
  await checkPreviewFit(motionPage, '横屏大图预览')
  await captureScreenshot(motionPage, { path: 'artifacts/spread-preview-landscape.png' })
  await motionPage.keyboard.press('Escape')
  await motionPage.locator('dialog[open]').waitFor({ state: 'hidden' })
  assert.equal(await motionPage.getByRole('button', { name: '换一张', exact: true }).count(), 0)
  assert.equal(await motionPage.locator('.stack-shot').evaluateAll(buttons => buttons.every(button => button.tabIndex === 0)), true)
  await motionPage.locator('.stack-shot.is-back').focus()
  await motionPage.keyboard.press('Enter')
  await motionPage.getByRole('button', { name: '放大查看：横屏首页', exact: true }).waitFor()
  assert.equal(await motionPage.locator('.stack-shot').count(), 2, '堆叠应同时渲染两张截图')
  assert.equal(await motionPage.locator('.study-controls').count(), 0, '横屏截图不再显示 tab')
  assert.equal(await motionPage.locator('#experience .comic-spread .phone-shot').count(), 2, '漫画详情和书架应直接并排显示')
  await motionPage.waitForFunction(() => document.getAnimations().filter(animation => animation.animationName !== 'screenshot-tag-float').every(animation => animation.playState !== 'running'))
  assert.equal(await motionPage.evaluate(() => document.getAnimations().filter(animation => animation.animationName !== 'screenshot-tag-float' && animation.playState === 'running').length), 0, '除可见截图标签外，静止页面不应持续播放动画')
  const beforeAutomatic = await motionPage.locator('.stack-shot.is-front').getAttribute('data-shot')
  await motionPage.mouse.move(0, 0)
  await motionPage.evaluate(() => document.activeElement?.blur())
  await motionPage.waitForFunction(() => document.querySelector('.screenshot-study')?.dataset.rotation === 'playing')
  await motionPage.waitForFunction(previous => document.querySelector('.stack-shot.is-front')?.dataset.shot !== previous, beforeAutomatic, { timeout: 7500 })
  await motionPage.waitForFunction(() => !document.querySelector('.screenshot-study.is-switching'))

  for (const theme of ['dark', 'light']) {
    await motionPage.emulateMedia({ colorScheme: theme })
    const expected = `/screenshots/reading-edition/desktop${theme === 'dark' ? '-dark' : ''}.webp`
    await motionPage.waitForFunction(src => document.querySelector('[data-screenshot-id="desktop"]')?.getAttribute('src') === src, expected)
    await motionPage.locator('.screenshot-study img').evaluateAll(images => Promise.all(images.map(image => image.decode())))
    await motionPage.waitForFunction(() => document.querySelector('.screenshot-study')?.dataset.rotation === 'playing')
    const front = await motionPage.locator('.stack-shot.is-front').getAttribute('data-shot')
    await motionPage.waitForFunction(previous => document.querySelector('.stack-shot.is-front')?.dataset.shot !== previous, front, { timeout: 7500 })
    await motionPage.waitForFunction(() => !document.querySelector('.screenshot-study.is-switching'))
  }

  await motionPage.getByRole('button', { name: '暂停截图自动切换', exact: true }).click()
  await motionPage.mouse.move(0, 0)
  await motionPage.evaluate(() => document.activeElement?.blur())
  assert.equal(await motionPage.locator('.screenshot-study').getAttribute('data-rotation'), 'paused')
  await motionPage.getByRole('button', { name: '开启截图自动切换', exact: true }).click()
  await motionPage.mouse.move(0, 0)
  await motionPage.evaluate(() => document.activeElement?.blur())
  await motionPage.waitForFunction(() => document.querySelector('.screenshot-study')?.dataset.rotation === 'playing')
  await motionPage.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await motionPage.waitForFunction(() => document.querySelector('.screenshot-study')?.dataset.rotation === 'paused')
  await motionPage.emulateMedia({ reducedMotion: 'reduce' })
  await motionPage.waitForFunction(() => !document.querySelector('.reveal-pending'))
  await motionPage.locator('.screenshot-study').scrollIntoViewIfNeeded()
  assert.equal(await motionPage.locator('.screenshot-study').getAttribute('data-rotation'), 'paused')
  await motionContext.close()
  console.log('通过：横屏预览、截图手动/自动轮换、主题切换及暂停恢复。')
}
