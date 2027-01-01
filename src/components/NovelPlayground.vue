<script setup>
import { computed, ref, watch } from 'vue'
import { BatteryFull, Minus, Plus, Quote, ScanLine, Wifi } from '@/icons'
import { useColorScheme } from '@/composables/useColorScheme'

// 纸张色板取自 Kira App 真实主题定义（lib/theme/novel_reader_theme.dart）
const themes = [
  { id: 'paper', name: '羊皮纸', bg: '#f3eedc', fg: '#38352d', muted: '#756e5c', rule: '#dcd4be', dialogueBg: 'rgba(56, 53, 45, 0.1)', dialogueFg: '#38352d', statusBg: 'rgba(38, 36, 30, 0.84)', statusFg: '#f4f0e4' },
  { id: 'green', name: '护眼绿', bg: '#e0ead7', fg: '#2f3a30', muted: '#5d6b5e', rule: '#c5d4b9', dialogueBg: 'rgba(47, 58, 48, 0.1)', dialogueFg: '#244d38', statusBg: 'rgba(34, 48, 37, 0.84)', statusFg: '#eaf2e4' },
  { id: 'white', name: '纯白', bg: '#ffffff', fg: '#212121', muted: '#6b6b6b', rule: '#e5e5e5', dialogueBg: 'rgba(33, 33, 33, 0.08)', dialogueFg: '#212121', statusBg: 'rgba(30, 30, 30, 0.82)', statusFg: '#f5f5f5' },
  { id: 'gray', name: '柔灰', bg: '#222222', fg: '#c8c8c8', muted: '#8e8e8e', rule: '#363636', dialogueBg: 'rgba(255, 255, 255, 0.1)', dialogueFg: '#e2e6e1', statusBg: 'rgba(0, 0, 0, 0.72)', statusFg: '#d6d8d2' },
  { id: 'dark', name: '夜间', bg: '#0e0f0e', fg: '#d4d6d0', muted: '#858a82', rule: '#242724', dialogueBg: 'rgba(255, 255, 255, 0.11)', dialogueFg: '#e8ebe6', statusBg: 'rgba(36, 40, 36, 0.86)', statusFg: '#cfd4cd' },
]

// 还原 ReaderStatusOverlay 的角落停靠位置，点击状态胶囊可切换位置
const statusPositions = [
  { id: 'top-right', label: '右上' },
  { id: 'bottom-right', label: '右下' },
  { id: 'bottom-left', label: '左下' },
  { id: 'top-left', label: '左上' },
]

const chapterTitle = '第一章　傍晚的电车'

const paragraphs = [
  [{ text: '「咦？啊，没有啊。」', dialogue: true }],
  [{ text: '……不妙，刚才我萌生了有点失礼的念头。' }],
  [{ text: '大概是注意到我的惊慌吧，她自然而然地拉近距离，用只有我能听见的声音低语：' }],
  [{ text: '「你刚才是不是想把这一话加进书签？」', dialogue: true }],
  [{ text: '「我想说，电车还有三站就到了，先把位置留下来比较安心吧。」', dialogue: true }],
  [{ text: '傍晚的橘色斜阳穿过车窗，把字行映得安静而柔软，连报站声也退远了些许。' }],
  [{ text: '车厢轻轻晃动着驶过高架桥，远处的楼宇在余晖里连成一片温暖的剪影。' }],
  [{ text: '点亮专注遮罩之后，屏幕上下两端的余光轻轻收拢，视线刚好停在正中这几行文字里。' }],
  [{ text: '「这样在夜里看书，眼睛会舒服很多呢。」', dialogue: true }],
  [{ text: '无论是追更中的在线轻小说，还是导入书架的本地 EPUB，都沿用同一套顺手的纸色与字距。' }],
  [{ text: '「连对白也能单独加一层底色，一眼就能分清是谁在说话。」', dialogue: true }],
  [{ text: '电车缓缓穿过隧道，角落里的时间、电量与阅读进度静静待着，不打扰故事本身。' }],
  [{ text: '「下一站就要换乘了哦。」', dialogue: true }],
  [{ text: '走出隧道的一瞬间，暮色重新落回掌心，屏幕上的字迹依然清晰柔和。' }],
  [{ text: '合上手机前，不必特意去记自己读到第几页、哪一段。' }],
  [{ text: '「明天午休的时候，再接着读吧。」', dialogue: true }],
  [{ text: '书签会替你留住刚才停留的那一段，回来点开时还会轻轻亮一下提示位置。' }],
  [{ text: '「好故事就是这样啊，哪怕每天只有十分钟，也能陪你走很远。」', dialogue: true }],
  [{ text: '走出站口时晚风正好吹过，路灯一盏接一盏亮起，回家的路上脚步也不自觉地慢了下来。' }],
  [{ text: '「那就约定好了，今晚只再看一章就好。」', dialogue: true }],
  [{ text: '口袋里的故事还温热地等着下一页被翻开。' }],
]

const scheme = useColorScheme()
const userPickedTheme = ref(false)
const themeId = ref(scheme.value === 'dark' ? 'gray' : 'paper')
watch(scheme, value => {
  if (!userPickedTheme.value) themeId.value = value === 'dark' ? 'gray' : 'paper'
})

const fontSize = ref(16)
const dialogueHighlight = ref(true)
const focusMode = ref(false)
const statusPosIndex = ref(0)
const scrollRatio = ref(0)

const activeTheme = computed(() => themes.find(item => item.id === themeId.value) || themes[0])
const statusPosition = computed(() => statusPositions[statusPosIndex.value])
const progressLabel = computed(() => `${(5.4 + scrollRatio.value * 94.6).toFixed(1)}%`)

function selectTheme(id) {
  userPickedTheme.value = true
  themeId.value = id
}

function stepFont(delta) {
  fontSize.value = Math.min(20, Math.max(14, fontSize.value + delta))
}

function cycleStatusPosition() {
  statusPosIndex.value = (statusPosIndex.value + 1) % statusPositions.length
}

function handleProseScroll(event) {
  const el = event.currentTarget
  const max = el.scrollHeight - el.clientHeight
  scrollRatio.value = max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0
}
</script>

<template>
  <div class="novel-lab" aria-label="轻小说排版试读台">
    <div class="novel-controls">
      <div class="control-block">
        <div class="control-label">
          <span>阅读纸色</span>
          <span class="control-value">{{ activeTheme.name }}</span>
        </div>
        <div class="swatch-group" role="group" aria-label="选择阅读纸色">
          <button
            v-for="item in themes"
            :key="item.id"
            type="button"
            class="swatch-btn"
            :class="{ selected: themeId === item.id }"
            :style="{ background: item.bg }"
            :aria-label="`纸色：${item.name}`"
            :aria-pressed="themeId === item.id"
            :title="item.name"
            @click="selectTheme(item.id)"
          />
        </div>
      </div>

      <div class="control-block">
        <div class="control-label">
          <span>字号</span>
          <span class="control-value">{{ fontSize }}px</span>
        </div>
        <div class="font-stepper" role="group" aria-label="字号调节">
          <button type="button" class="tool-btn" aria-label="减小字号" :disabled="fontSize <= 14" @click="stepFont(-2)">
            <Minus :size="14" aria-hidden="true" />
          </button>
          <span class="font-readout">{{ fontSize }}</span>
          <button type="button" class="tool-btn" aria-label="增大字号" :disabled="fontSize >= 20" @click="stepFont(2)">
            <Plus :size="14" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div class="control-block">
        <div class="control-label"><span>阅读辅助</span></div>
        <div class="toggle-stack">
          <button
            type="button"
            class="tool-chip"
            :class="{ active: dialogueHighlight }"
            :aria-pressed="dialogueHighlight"
            @click="dialogueHighlight = !dialogueHighlight"
          >
            <Quote :size="14" aria-hidden="true" />
            <span>对白高亮</span>
          </button>

          <button
            type="button"
            class="tool-chip"
            :class="{ active: focusMode }"
            :aria-pressed="focusMode"
            @click="focusMode = !focusMode"
          >
            <ScanLine :size="14" aria-hidden="true" />
            <span>专注遮罩</span>
          </button>
        </div>
      </div>

      <div class="control-block">
        <div class="control-label">
          <span>阅读进度</span>
          <span class="control-value">{{ progressLabel }}</span>
        </div>
        <p class="control-hint">上下滚动正文试读 · 点击状态栏可换角停靠</p>
      </div>
    </div>

    <div class="novel-phone-wrap">
      <div
        class="novel-sheet"
        :class="{ 'is-focus': focusMode }"
        :style="{
          '--sheet-bg': activeTheme.bg,
          '--sheet-fg': activeTheme.fg,
          '--sheet-muted': activeTheme.muted,
          '--sheet-rule': activeTheme.rule,
          '--sheet-dialogue-bg': activeTheme.dialogueBg,
          '--sheet-dialogue-fg': activeTheme.dialogueFg,
          '--status-bg': activeTheme.statusBg,
          '--status-fg': activeTheme.statusFg,
          '--sheet-size': `${fontSize}px`,
        }"
      >
        <!-- 还原 Kira App 的 ReaderStatusOverlay：网络 / 电量 / 时间 / 进度，支持角落停靠 -->
        <button
          type="button"
          class="reader-status-pill"
          :class="`pos-${statusPosition.id}`"
          :aria-label="`阅读状态组件（当前停靠${statusPosition.label}，点击切换角落）`"
          title="点击切换状态栏停靠角落"
          @click.stop="cycleStatusPosition"
        >
          <Wifi :size="11" aria-hidden="true" />
          <span class="status-battery"><BatteryFull :size="12" aria-hidden="true" /> 92%</span>
          <span>13:15</span>
          <span>{{ progressLabel }}</span>
        </button>

        <div class="sheet-prose" tabindex="0" aria-label="轻小说试读正文，可上下滚动" @scroll.passive="handleProseScroll">
          <h3 class="chapter-heading">{{ chapterTitle }}</h3>
          <p v-for="(para, pIndex) in paragraphs" :key="pIndex">
            <template v-for="(seg, sIndex) in para" :key="sIndex">
              <span v-if="seg.dialogue" class="dialogue-span" :class="{ highlighted: dialogueHighlight }">{{ seg.text }}</span>
              <template v-else>{{ seg.text }}</template>
            </template>
          </p>
        </div>

        <!-- 复刻 Kira App 的 NovelFocusMask（top 27% / bottom 36% 夹出正中聚焦阅读窗，滚动穿透） -->
        <div class="focus-shutter focus-shutter-top" aria-hidden="true" />
        <div class="focus-shutter focus-shutter-bottom" aria-hidden="true" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.novel-lab {
  display: grid;
  grid-template-columns: minmax(180px, 210px) minmax(0, 312px);
  align-items: center;
  gap: 24px;
}

.novel-controls {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 18px 16px;
  border: 2px solid var(--ink);
  border-radius: 3px;
  box-shadow: var(--shadow-print);
  background: var(--paper);
}

.control-block {
  display: grid;
  gap: 9px;
}

.control-block + .control-block {
  padding-top: 14px;
  border-top: 1px dashed var(--tag-rule);
}

.control-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--muted);
}

.control-value {
  font-family: var(--font-mono);
  font-weight: 500;
  color: var(--accent);
}

.swatch-group {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.swatch-btn {
  width: 26px;
  height: 26px;
  padding: 0;
  border-radius: 50%;
  border: 1.5px solid var(--rule);
  box-shadow: inset 0 1px 2px rgb(0 0 0 / 10%);
  transition: transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease;
}

.swatch-btn:hover {
  transform: scale(1.1);
}

.swatch-btn.selected {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px var(--paper), 0 0 0 4px var(--accent);
}

.font-stepper {
  display: grid;
  grid-template-columns: 36px 1fr 36px;
  align-items: center;
  border: 1px solid var(--rule);
  border-radius: 6px;
  background: var(--surface);
  overflow: hidden;
}

.tool-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 34px;
  padding: 0;
  background: transparent;
  color: var(--ink);
}

.tool-btn:hover:not(:disabled) {
  background: var(--sage);
  color: var(--accent);
}

.tool-btn:disabled {
  opacity: 0.35;
}

.font-readout {
  text-align: center;
  font-family: var(--font-mono);
  font-size: 0.8125rem;
  color: var(--ink);
}

.toggle-stack {
  display: grid;
  gap: 8px;
}

.tool-chip {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  width: 100%;
  min-height: 36px;
  padding: 6px 12px;
  border: 1px solid var(--rule);
  border-radius: 6px;
  background: var(--surface);
  color: var(--ink);
  font-size: 0.8125rem;
  font-weight: 600;
}

.tool-chip:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.tool-chip.active {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--on-accent);
}

.control-hint {
  font-size: 0.6875rem;
  line-height: 1.6;
  color: var(--muted);
}

.novel-phone-wrap {
  display: flex;
  justify-content: center;
}

/* 贴近真实手机竖屏比例（9 : 18），铺满正文后专注遮罩效果直观 */
.novel-sheet {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(100%, 306px);
  aspect-ratio: 9 / 18;
  border: 5px solid var(--surface);
  border-radius: 20px;
  background: var(--sheet-bg);
  color: var(--sheet-fg);
  box-shadow: var(--shadow-print), 0 0 0 1px var(--sheet-rule);
  overflow: hidden;
  transition: background-color 220ms ease, color 220ms ease;
}

/* 状态组件位于专注遮罩之上（对应 Kira 的 focusKeepStatusVisible），随时可读 */
.reader-status-pill {
  position: absolute;
  z-index: 4;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 9px;
  background: var(--status-bg);
  color: var(--status-fg);
  font-family: var(--font-mono);
  font-size: 0.625rem;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  letter-spacing: 0.02em;
  transition: opacity 160ms ease;
}

.reader-status-pill:hover {
  opacity: 0.92;
}

.reader-status-pill.pos-top-right {
  top: 0;
  right: 0;
  border-bottom-left-radius: 9px;
}

.reader-status-pill.pos-top-left {
  top: 0;
  left: 0;
  border-bottom-right-radius: 9px;
}

.reader-status-pill.pos-bottom-right {
  bottom: 0;
  right: 0;
  border-top-left-radius: 9px;
}

.reader-status-pill.pos-bottom-left {
  bottom: 0;
  left: 0;
  border-top-right-radius: 9px;
}

.status-battery {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.sheet-prose {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: thin;
  scrollbar-color: var(--sheet-rule) transparent;
  padding: 36px 18px 64px;
  font-family: var(--font-serif);
  font-size: var(--sheet-size);
  line-height: 1.82;
}

.sheet-prose:focus-visible {
  outline: none;
}

/* 专注遮罩下保留底部留白，最后几行也能滚进聚焦窗口 */
.novel-sheet.is-focus .sheet-prose {
  padding-bottom: 200px;
}

.chapter-heading {
  margin-bottom: 1em;
  font-size: 1.05em;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--sheet-fg);
}

.sheet-prose p {
  text-indent: 2em;
  line-height: 1.82;
}

.sheet-prose p + p {
  margin-top: 0.72em;
}

.dialogue-span {
  border-radius: 4px;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
  transition: background-color 180ms ease, color 180ms ease, padding 180ms ease;
}

.dialogue-span.highlighted {
  background: var(--sheet-dialogue-bg);
  color: var(--sheet-dialogue-fg);
  padding: 1px 4px;
}

/* 复刻 NovelFocusMask：上下遮罩实打实压住上下段落，只透出中间聚焦行 */
.focus-shutter {
  position: absolute;
  left: 0;
  right: 0;
  background: rgb(0 0 0 / 58%);
  pointer-events: none;
  transform: scaleY(0);
  transition: transform 260ms cubic-bezier(.22, 1, .36, 1);
  z-index: 2;
}

.focus-shutter-top {
  top: 0;
  height: 27%;
  transform-origin: top center;
  border-bottom: 1px solid rgb(255 255 255 / 16%);
}

.focus-shutter-bottom {
  bottom: 0;
  height: 36%;
  transform-origin: bottom center;
  border-top: 1px solid rgb(255 255 255 / 16%);
}

.novel-sheet.is-focus .focus-shutter {
  transform: scaleY(1);
}

@media (max-width: 1100px) {
  .novel-lab {
    justify-content: center;
  }
}

@media (max-width: 640px) {
  .novel-lab {
    grid-template-columns: 1fr;
    gap: 18px;
  }

  .novel-controls {
    padding: 14px;
    gap: 14px;
  }

  .toggle-stack {
    grid-template-columns: 1fr 1fr;
  }

  .novel-sheet {
    width: min(100%, 296px);
    aspect-ratio: 9 / 17;
  }
}

@media (prefers-reduced-motion: reduce) {
  .focus-shutter {
    transition: none;
  }
}
</style>
