<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { Android, Apple, ArrowDown, ArrowRight, ArrowUpRight, Asterisk, BookOpen, Bookmark, ChartNoAxesColumnIncreasing, Download, Github, Linux, MessageSquare, Monitor, Plus, ShieldCheck, Sparkle, Sparkles, WifiOff, Windows } from '@/icons'
import { site } from '@/content/site'
import ImagePreview from './ImagePreview.vue'
import ArchitecturePicker from './ArchitecturePicker.vue'
import ChapterRail from './ChapterRail.vue'
import CommentPlayground from './CommentPlayground.vue'
import NovelPlayground from './NovelPlayground.vue'
import ScreenshotStudy from './ScreenshotStudy.vue'
import ScreenshotTag from './ScreenshotTag.vue'
import ScreenshotImage from './ScreenshotImage.vue'
import { useColorScheme } from '@/composables/useColorScheme'
import { resolveScreenshot } from '@/utils/screenshots'
import { useAssemblyMotion } from '@/composables/useAssemblyMotion'
import { useFloatingTags } from '@/composables/useFloatingTags'
import { useReleaseManifest } from '@/composables/useReleaseManifest'
import { formatAssetSize } from '@/utils/releases'

const homeRoot = ref(null)
const heroArtRoot = ref(null)
const comicRoot = ref(null)
const novelRoot = ref(null)
const readingFlowRoot = ref(null)
const { wideBuilding, completedGroups, finishGroup } = useAssemblyMotion(homeRoot)
const selectedShot = ref(null)
const previewOpen = () => Boolean(selectedShot.value)
const { floating: heroFloating } = useFloatingTags(heroArtRoot, previewOpen)
const { floating: comicFloating } = useFloatingTags(comicRoot, previewOpen)
const { floating: novelFloating } = useFloatingTags(novelRoot, previewOpen)
const { floating: readingFlowFloating } = useFloatingTags(readingFlowRoot, previewOpen)
const canFloatTag = (floating, group) => floating && completedGroups.value.has(group)
const platform = ref('android')
const platformDescription = computed(() => ({
  android: { title: '把阅读装进口袋。', text: '直接下载适合设备的 APK 安装包。多数较新的 Android 手机可选择 ARM64 版本。' },
  ios: { title: '把阅读装进口袋。', text: '直接下载 iOS 安装包。IPA 未签名，需自行重签后安装。' },
  windows: { title: '在大一点的屏幕上，接着读。', text: '下载 Windows 安装包，按提示安装，就可以接着读。具体兼容要求请查看对应版本说明。' },
  linux: { title: '在桌面上，也能接着读。', text: '实验性 x86_64 安装包，解压后运行。具体依赖与兼容情况请查看对应版本说明。' },
})[platform.value])
const androidArch = ref('arm64-v8a')
const useMirror = ref(false)
const mirrorHost = new URL(site.downloadMirrorPrefix).hostname
const { release, status: releaseStatus, reload: reloadRelease } = useReleaseManifest(site.releaseManifestUrl, site.repoUrl)
const releaseAssets = computed(() => release.value?.assets.filter(asset => asset.platform === platform.value) || [])
const iosAsset = computed(() => release.value?.assets.find(asset => asset.platform === 'ios') || null)
const selectedAsset = computed(() => (platform.value === 'android' && releaseAssets.value.find(asset => asset.arch === androidArch.value)) || releaseAssets.value[0] || null)
watch(releaseStatus, () => finishGroup('download-frame'), { flush: 'sync' })
const scheme = useColorScheme()
const [discover, reader, novels, novelReader, detail, bookshelf, desktop, spread, bookmarks, comments] = site.screenshots
  .map(shot => computed(() => resolveScreenshot(shot, scheme.value)))
const readingNotes = [
  { number: '01', icon: BookOpen, title: '发现喜欢的，再慢慢看。', text: '从推荐、排行到最近更新，在熟悉的漫画来源里，找到下一部想读的作品。' },
  { number: '02', icon: Bookmark, title: '每次回来，都接得上。', text: '用书架收好喜欢的作品，用阅读记录和书签留住进度。不必重新寻找上次看到的那一页。' },
  { number: '03', icon: WifiOff, title: '没网的时间，也有好故事。', text: '提前下载想看的章节，让通勤、旅途和短暂的空闲，都能成为自己的阅读时间。' },
]
const readingFlowNotes = [
  { number: '01', icon: Bookmark, text: '书签直达上次进度，页码与段落一键续读。' },
  { number: '02', icon: MessageSquare, text: '相同评论合并展示，热门讨论按人数置顶。' },
  { number: '03', icon: Sparkles, text: '本章讨论按需生成 AI 摘要，也可达量自动总结。' },
  { number: '04', icon: ShieldCheck, text: 'AI 标记疑似剧透默认遮挡，点开由你决定。' },
]
const heroNotes = [
  { kicker: 'JUST ONE', quote: 'more page.' },
  { kicker: 'TONIGHT’S LIE', quote: '再看一话就睡。' },
  { kicker: '02:14 AM', quote: '真的最后一话！' },
  { kicker: 'BOOKMARKED', quote: '明天接着看。' },
]
const heroNoteIndex = ref(0)
const heroNote = computed(() => heroNotes[heroNoteIndex.value])
const noteFlipping = ref(false)
const sparkling = ref(false)
let noteTimer
let sparkleTimer

function cycleHeroNote() {
  finishGroup('hero-note')
  heroNoteIndex.value = (heroNoteIndex.value + 1) % heroNotes.length
  noteFlipping.value = true
  clearTimeout(noteTimer)
  noteTimer = window.setTimeout(() => { noteFlipping.value = false }, 260)
}

function triggerSparkle() {
  if (sparkling.value) return
  sparkling.value = true
  clearTimeout(sparkleTimer)
  sparkleTimer = window.setTimeout(() => { sparkling.value = false }, 720)
}

onUnmounted(() => {
  clearTimeout(noteTimer)
  clearTimeout(sparkleTimer)
})
</script>

<template>
  <div ref="homeRoot" class="home-page">
    <ChapterRail />
    <section id="hero-top" class="hero container" aria-labelledby="hero-title">
      <div class="hero-copy">
        <p class="eyebrow" data-assembly-group="hero-kicker" data-build="lines"><span class="status-dot" /> 漫画 · 轻小说 · 你的阅读角落</p>
        <h1 id="hero-title" data-assembly-group="hero-title" data-build="type">翻开故事，<br />让平凡的日常<br /><span class="title-underline" :class="{ 'is-sparkling': sparkling }" @mouseenter="triggerSparkle" @click="triggerSparkle">闪闪发光。<Sparkle v-for="n in 4" :key="n" class="tagline-sparkle" :class="`tagline-sparkle-${n}`" :stroke-width="0" aria-hidden="true" /></span></h1>
        <p class="hero-description" data-assembly-group="hero-description" data-build="lines" data-build-delay="240">把喜欢的漫画装进口袋，<br class="desktop-break" />也给日常留一点沉浸在故事里的时间。</p>
        <div class="hero-actions">
          <a class="button" href="#download">下载 Kira <ArrowDown :size="18" aria-hidden="true" /></a>
          <a class="text-link" href="#experience">翻开看看 <ArrowRight :size="18" aria-hidden="true" /></a>
        </div>
        <p class="hero-platforms" data-assembly-group="hero-platforms" data-build="lines"><Android :size="14" aria-hidden="true" /> Android <span>/</span> <Apple :size="14" aria-hidden="true" /> iOS <span>/</span><Windows :size="12" aria-hidden="true" /> Windows <span>/</span><Linux :size="14" aria-hidden="true" /> Linux</p>
      </div>
      <div class="hero-art">
        <div class="art-topline" data-assembly-group="hero-art-top" data-build="rule"><span data-build="lines" data-build-delay="180">THE READING EDITION</span><span data-build="lines" data-build-delay="280">VOL. 01</span></div>
        <div ref="heroArtRoot" class="hero-art-field">
          <div class="art-circle" aria-hidden="true" />
          <span class="art-vertical" aria-hidden="true">发现 / 收藏 / 沉浸</span>
          <figure class="hero-shot hero-shot-discover">
            <button class="phone-shot hero-phone hero-phone-discover" data-assembly-group="hero-discover" data-build="frame" :aria-label="`放大查看：${discover.label}`" @click="selectedShot = discover">
              <ScreenshotImage :shot="discover" data-build="image" fetchpriority="high" />
            </button>
            <ScreenshotTag as="figcaption" :shot="discover" :icon="ChartNoAxesColumnIncreasing" assembly-group="hero-discover-caption" :floating="canFloatTag(heroFloating, 'hero-discover')" />
          </figure>
          <figure class="hero-shot hero-shot-reader">
            <button class="phone-shot hero-phone hero-phone-reader" data-assembly-group="hero-reader" data-build="frame" data-build-delay="120" :aria-label="`放大查看：${reader.label}`" @click="selectedShot = reader">
              <ScreenshotImage :shot="reader" data-build="image" data-build-delay="120" />
            </button>
            <ScreenshotTag as="figcaption" :shot="reader" assembly-group="hero-reader-caption" :floating="canFloatTag(heroFloating, 'hero-reader')" offset />
          </figure>
          <button
            type="button"
            class="reading-note"
            :class="{ 'is-flipping': noteFlipping }"
            data-assembly-group="hero-note"
            data-build="frame"
            aria-label="切换阅读便签彩蛋文案"
            title="点一下翻翻看"
            @click="cycleHeroNote"
          >
            <span data-build="lines" data-build-delay="350">{{ heroNote.kicker }}</span>
            <em><span class="assembly-note-text" data-build="lines" data-build-delay="550">{{ heroNote.quote }}</span></em>
            <Asterisk class="note-star" :size="38" :stroke-width="1.5" data-build="draw" data-build-delay="750" aria-hidden="true" />
          </button>
        </div>
        <div class="art-bottomline" data-assembly-group="hero-art-bottom" data-build="rule"><span data-build="lines" data-build-delay="180"><span class="small-cross">＋</span> 一个属于你的阅读角落</span><span data-build="lines" data-build-delay="280">点击截图或便签试试看 <ArrowUpRight :size="13" aria-hidden="true" /></span></div>
      </div>
    </section>

    <div class="edition-strip container" aria-label="产品特点">
      <span class="strip-heading" data-assembly-group="edition-heading" data-build="lines">少一点打扰，多一点故事。</span>
      <span data-assembly-group="edition-comics" data-build="lines" data-build-delay="120">漫画与轻小说</span><span data-assembly-group="edition-offline" data-build="lines" data-build-delay="240">离线阅读与本地 EPUB</span><span data-assembly-group="edition-progress" data-build="lines" data-build-delay="360">WebDAV 加密备份</span>
      <a :href="site.repoUrl" target="_blank" rel="noopener noreferrer"><Github :size="16" aria-hidden="true" /> GitHub <ArrowUpRight :size="14" aria-hidden="true" /></a>
    </div>

    <section id="experience" class="experience-section container section-space" aria-labelledby="experience-title">
      <div class="section-heading">
        <div data-assembly-group="experience-heading"><p class="eyebrow" data-build="lines">阅读这件小事</p><h2 id="experience-title" data-build="lines" data-build-delay="220">从「想看」，<br />到舍不得放下。</h2></div>
        <p class="section-intro" data-assembly-group="experience-intro" data-build="lines">不必把阅读变得复杂。<br />找到故事，翻开一页，剩下的交给 Kira。</p>
      </div>
      <div class="experience-layout">
        <div ref="comicRoot" class="comic-spread">
          <figure v-for="(shot, index) in [detail, bookshelf]" :key="shot.id">
            <button class="phone-shot comic-phone" :data-assembly-group="index ? 'comic-bookshelf' : 'comic-detail'" data-build="frame" :aria-label="`放大查看：${shot.label}`" @click="selectedShot = shot">
              <ScreenshotImage :shot="shot" data-build="image" loading="lazy" />
            </button>
            <ScreenshotTag as="figcaption" :shot="shot" :icon="index ? Bookmark : BookOpen" :assembly-group="`${index ? 'comic-bookshelf' : 'comic-detail'}-caption`" :floating="canFloatTag(comicFloating, index ? 'comic-bookshelf' : 'comic-detail')" :offset="Boolean(index)" />
          </figure>
        </div>
        <div class="reading-notes">
          <article v-for="note in readingNotes" :key="note.number" class="reading-note-row" :data-assembly-group="`note-${note.number}-heading`" data-build="rule">
            <span class="note-number" data-build="lines">{{ note.number }}</span>
            <div><component :is="note.icon" :size="23" :stroke-width="1.5" aria-hidden="true" data-build="draw" /><h3 data-assembly-anchor data-build="lines" data-build-delay="200">{{ note.title }}</h3><p :data-assembly-group="`note-${note.number}-body`" data-build="lines">{{ note.text }}</p></div>
          </article>
          <a class="text-link notes-link" href="#docs/getting-started">初次见面？从这里开始 <ArrowUpRight :size="17" aria-hidden="true" /></a>
        </div>
      </div>
    </section>

    <section id="reading-flow" class="reading-flow container section-space" aria-labelledby="reading-flow-title">
      <div class="section-heading">
        <div data-assembly-group="reading-flow-heading"><p class="eyebrow" data-build="lines">阅读，不被打断</p><h2 id="reading-flow-title" data-build="lines" data-build-delay="220">接得上故事，<br />也看得清讨论。</h2></div>
        <p class="section-intro" data-assembly-group="reading-flow-intro" data-build="lines">书签留住进度，评论留下重点。<br />右侧是真实界面，左边可以直接点开试试看。</p>
      </div>
      <div class="flow-asymmetric">
        <div class="flow-interactive">
          <CommentPlayground />
        </div>
        <div ref="readingFlowRoot" class="comic-spread reading-flow-spread">
          <figure v-for="(shot, index) in [bookmarks, comments]" :id="shot.id" :key="shot.id">
            <button class="phone-shot comic-phone" :data-assembly-group="`${shot.id}-shot`" data-build="frame" :aria-label="`放大查看：${shot.label}`" @click="selectedShot = shot">
              <ScreenshotImage :shot="shot" data-build="image" loading="lazy" />
            </button>
            <ScreenshotTag as="figcaption" :shot="shot" :icon="index ? MessageSquare : Bookmark" :assembly-group="`${shot.id}-shot-caption`" :floating="canFloatTag(readingFlowFloating, `${shot.id}-shot`)" :offset="Boolean(index)" />
          </figure>
        </div>
      </div>
      <div class="flow-summary-strip">
        <article v-for="note in readingFlowNotes" :key="note.number" class="flow-summary-item" :data-assembly-group="`flow-${note.number}`" data-build="rule">
          <component :is="note.icon" :size="18" :stroke-width="1.6" aria-hidden="true" data-build="draw" />
          <p data-build="lines" data-build-delay="160">{{ note.text }}</p>
        </article>
      </div>
      <a class="text-link flow-ai-link" href="#docs/AI">AI 功能需配置服务，查看说明 <ArrowUpRight :size="17" aria-hidden="true" /></a>
    </section>

    <section id="wide-spread" class="wide-section container" aria-labelledby="wide-title">
      <div class="section-heading">
        <div data-assembly-group="wide-heading"><p class="eyebrow" data-build="lines">让故事，铺展开来</p><h2 id="wide-title" data-build="lines" data-build-delay="220">跨页的震撼，<br />一眼看完整。</h2></div>
        <p class="section-intro" data-assembly-group="wide-intro" data-build="lines">横过屏幕，把大场面完整展开。<br />从漫画跨页到宽屏书库，每一寸都用来好好看。</p>
      </div>
      <ScreenshotStudy :shots="[spread, desktop]" label="横屏阅读与首页截图" :paused="Boolean(selectedShot) || wideBuilding" assembly-group="wide-stack" @interact="finishGroup('wide-stack')" @preview="selectedShot = $event" />
    </section>

    <section id="novel-corner" class="novel-section" aria-labelledby="novel-title">
      <div class="container">
        <div class="novel-header">
          <div class="novel-heading">
            <p class="eyebrow" data-assembly-group="novel-kicker" data-build="lines">轻小说与本地 EPUB</p>
            <h2 id="novel-title" data-assembly-group="novel-heading" data-build="lines">看漫画，<br />也读字里行间。</h2>
          </div>
          <div class="novel-aside">
            <p data-assembly-group="novel-description" data-build="lines">想换个阅读节奏，就翻开一本轻小说或本地 EPUB。<br />纸色、对白高亮与专注遮罩，直接试读体验。</p>
            <div class="novel-tags" data-assembly-group="novel-tags" data-build="slots"><span>本地 EPUB</span><span>滚动 / 分页</span><span>离线阅读</span></div>
            <a class="text-link novel-cta" href="#download">把两种喜欢，都装进口袋 <ArrowUpRight :size="18" aria-hidden="true" /></a>
          </div>
        </div>
        <div class="novel-layout">
          <NovelPlayground class="novel-playground-box" />
          <div ref="novelRoot" class="novel-spread">
            <figure>
              <button class="phone-shot novel-phone" data-assembly-group="novel-library" data-build="frame" :aria-label="`放大查看：${novels.label}`" @click="selectedShot = novels"><ScreenshotImage :shot="novels" data-build="image" loading="lazy" /></button>
              <ScreenshotTag as="figcaption" :shot="novels" :icon="Bookmark" assembly-group="novel-library-caption" :floating="canFloatTag(novelFloating, 'novel-library')" />
            </figure>
            <figure>
              <button class="phone-shot novel-phone novel-page" data-assembly-group="novel-reader" data-build="frame" :aria-label="`放大查看：${novelReader.label}`" @click="selectedShot = novelReader"><ScreenshotImage :shot="novelReader" data-build="image" loading="lazy" /></button>
              <ScreenshotTag as="figcaption" :shot="novelReader" assembly-group="novel-reader-caption" :floating="canFloatTag(novelFloating, 'novel-reader')" offset />
            </figure>
          </div>
        </div>
      </div>
    </section>

    <section id="download" class="download-section container section-space" aria-labelledby="download-title">
      <div class="download-copy">
        <p class="eyebrow" data-assembly-group="download-kicker" data-build="lines">下一页，从这里开始</p>
        <h2 id="download-title" data-assembly-group="download-heading" data-build="lines">你的下一部喜欢，<br />正在等你。</h2>
        <p data-assembly-group="download-intro" data-build="lines">免费开源。选好设备，就可以出发了。</p>
        <a :href="site.repoUrl" class="text-link" target="_blank" rel="noopener noreferrer"><Github :size="18" aria-hidden="true" /> 在 GitHub 认识 Kira <ArrowUpRight :size="16" aria-hidden="true" /></a>
      </div>
      <div class="download-panel" data-assembly-group="download-frame" data-build="frame">
        <fieldset class="platform-picker" @change.capture="finishGroup('download-description')">
          <legend>选择你的设备</legend>
          <label :class="{ selected: platform === 'android' }"><input v-model="platform" type="radio" name="platform" value="android" /><Android :size="20" aria-hidden="true" /> Android</label>
          <label :class="{ selected: platform === 'ios' }"><input v-model="platform" type="radio" name="platform" value="ios" /><Apple :size="20" aria-hidden="true" /> iOS</label>
          <label :class="{ selected: platform === 'windows' }"><input v-model="platform" type="radio" name="platform" value="windows" /><Windows :size="18" aria-hidden="true" /> Windows</label>
          <label :class="{ selected: platform === 'linux' }"><input v-model="platform" type="radio" name="platform" value="linux" /><Linux :size="20" aria-hidden="true" /> Linux</label>
        </fieldset>
        <div class="platform-description" aria-live="polite" data-assembly-group="download-description"><h3 data-build="lines">{{ platformDescription.title }}</h3><p data-build="lines" data-build-delay="180">{{ platformDescription.text }}</p></div>
        <div v-if="platform === 'ios'" class="release-downloads" :aria-busy="releaseStatus === 'loading'">
          <div class="release-heading">
            <p class="release-status" role="status">
              <template v-if="releaseStatus === 'loading'">正在读取最新版本…</template>
              <template v-else-if="iosAsset">最新版本 {{ release.tag }}</template>
              <template v-else>最新版本暂无 iOS 安装包，可前往发布页下载。</template>
            </p>
            <button v-if="iosAsset" class="download-source-toggle" :class="{ 'is-mirror': useMirror }" type="button" @click="useMirror = !useMirror">{{ useMirror ? '使用原链接' : '使用镜像' }}</button>
          </div>
          <button v-if="releaseStatus === 'error'" class="release-retry text-link" type="button" @click="reloadRelease">重新读取 <ArrowRight :size="16" aria-hidden="true" /></button>
          <div v-if="iosAsset" class="release-assets">
            <a class="button download-cta" :href="(useMirror ? site.downloadMirrorPrefix : '') + iosAsset.url" :title="iosAsset.name" target="_blank" rel="noopener noreferrer">
              <Download :size="18" aria-hidden="true" />
              <span class="download-asset-copy"><span>{{ useMirror ? '镜像下载' : '下载' }} IPA · {{ iosAsset.label }}</span><small>{{ formatAssetSize(iosAsset.size) }} · {{ useMirror ? mirrorHost : 'GitHub' }}</small></span>
              <ArrowUpRight :size="18" aria-hidden="true" />
            </a>
          </div>
          <a v-else-if="releaseStatus !== 'loading'" class="button download-cta" :href="site.iosReleasesUrl" target="_blank" rel="noopener noreferrer">
            <Download :size="18" aria-hidden="true" />
            <span class="download-asset-copy"><span>前往 GitHub 下载 iOS 安装包</span><small>IPA · GitHub</small></span>
            <ArrowUpRight :size="18" aria-hidden="true" />
          </a>
        </div>
        <div v-else class="release-downloads" :aria-busy="releaseStatus === 'loading'">
          <div class="release-heading">
            <p class="release-status" role="status">
              <template v-if="releaseStatus === 'loading'">正在读取最新版本…</template>
              <template v-else-if="releaseStatus === 'error'">暂时无法读取安装包信息。</template>
              <template v-else>最新版本 {{ release.tag }}<span v-if="!releaseAssets.length"> · 暂无此平台安装包</span></template>
            </p>
            <button v-if="selectedAsset" class="download-source-toggle" :class="{ 'is-mirror': useMirror }" type="button" @click="useMirror = !useMirror">{{ useMirror ? '使用原链接' : '使用镜像' }}</button>
          </div>
          <button v-if="releaseStatus === 'error'" class="release-retry text-link" type="button" @click="reloadRelease">重新读取 <ArrowRight :size="16" aria-hidden="true" /></button>
          <div v-if="selectedAsset" class="release-assets">
            <ArchitecturePicker v-if="platform === 'android'" :model-value="selectedAsset.arch" :options="releaseAssets" @update:model-value="androidArch = $event" />
            <a class="button download-cta" :href="(useMirror ? site.downloadMirrorPrefix : '') + selectedAsset.url" :title="selectedAsset.name" target="_blank" rel="noopener noreferrer">
              <Download :size="18" aria-hidden="true" />
              <span class="download-asset-copy"><span>{{ useMirror ? '镜像下载' : '下载' }} {{ platform === 'android' ? 'APK · ' : platform === 'linux' ? 'TAR.GZ · ' : '' }}{{ selectedAsset.label }}</span><small>{{ formatAssetSize(selectedAsset.size) }} · {{ useMirror ? mirrorHost : 'GitHub' }}</small></span>
              <ArrowUpRight :size="18" aria-hidden="true" />
            </a>
          </div>
        </div>
        <div class="download-help"><a href="#docs/getting-started">安装说明 <ArrowUpRight :size="14" aria-hidden="true" /></a></div>
      </div>
    </section>

    <section class="faq-section container" aria-labelledby="faq-title">
      <div><p class="eyebrow" data-assembly-group="faq-kicker" data-build="lines">翻开之前</p><h2 id="faq-title" data-assembly-group="faq-heading" data-build="lines">你可能想知道。</h2><a href="#docs/getting-started" class="text-link">更多使用说明 <ArrowUpRight :size="16" aria-hidden="true" /></a></div>
      <div class="faq-list"><details v-for="(faq, index) in site.faqs" :key="faq.question" :data-assembly-group="`faq-0${index + 1}`" data-build="rule"><summary><span class="faq-number" data-build="lines">0{{ index + 1 }}</span><span data-build="lines" data-build-delay="140">{{ faq.question }}</span><Plus :size="20" aria-hidden="true" /></summary><p>{{ faq.answer }}</p></details></div>
    </section>
    <ImagePreview :shot="selectedShot" @close="selectedShot = null" />
  </div>
</template>
