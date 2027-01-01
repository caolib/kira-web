<script setup>
import { ref } from 'vue'
import { ChevronDown, Eye, EyeOff, Flame, Layers, Sparkles } from '@/icons'

const merged = ref(true)
const summaryOpen = ref(true)
const spoilerRevealed = ref(false)

const rawRepeats = [
  { user: 'bjt329', time: '1个月前', text: '会赢的' },
  { user: 'akari_07', time: '1个月前', text: '会赢的' },
  { user: 'mori_k', time: '1个月前', text: '会赢的' },
  { user: 'kuro_99', time: '1个月前', text: '会赢的' },
  { user: 'shiro_21', time: '1个月前', text: '会赢的' },
  { user: 'sora_k', time: '1个月前', text: '会赢的' },
  { user: 'rin_108', time: '1个月前', text: '会赢的' },
  { user: 'haru_m', time: '1个月前', text: '会赢的' },
]

const summaryPoints = [
  '本话高频玩梗「会赢的」已合并 164 条相同评论并按热度置顶。',
  '多数读者围绕五条悟登场状态与后续战局走向展开讨论。',
  'AI 已标记 1 条高度剧透嫌疑评论并默认遮挡，点击可自行决定是否查看。',
]
</script>

<template>
  <div class="comment-sheet" aria-label="章节评论交互试玩">
    <div class="sheet-handle" aria-hidden="true" />

    <div class="sheet-head">
      <div class="sheet-head-top">
        <strong>章节评论</strong>
        <div class="sheet-switch" role="group" aria-label="评论整理方式">
          <button
            type="button"
            class="switch-pill"
            :class="{ active: merged }"
            :aria-pressed="merged"
            @click="merged = true"
          >
            <Layers :size="13" aria-hidden="true" />
            <span>同文合并</span>
          </button>
          <button
            type="button"
            class="switch-pill"
            :class="{ active: !merged }"
            :aria-pressed="!merged"
            @click="merged = false"
          >
            <span>原始刷屏</span>
          </button>
        </div>
      </div>
      <div class="sheet-head-sub">
        <span>第221話</span>
        <span class="sheet-count">{{ merged ? '190/509' : '509/509' }}</span>
      </div>
    </div>

    <div class="summary-bar" :class="{ open: summaryOpen }">
      <button
        type="button"
        class="summary-trigger"
        :aria-expanded="summaryOpen"
        @click="summaryOpen = !summaryOpen"
      >
        <Sparkles :size="14" aria-hidden="true" />
        <span>AI 章节总结</span>
        <span class="summary-hint">{{ summaryOpen ? '收起' : '展开重点' }}</span>
        <ChevronDown class="summary-chevron" :size="16" aria-hidden="true" />
      </button>
      <div v-if="summaryOpen" class="summary-body">
        <ul>
          <li v-for="point in summaryPoints" :key="point">{{ point }}</li>
        </ul>
      </div>
    </div>

    <!-- 还原 Kira App 的紧凑同行排布（_buildCommentRows）：短评自动并排填满行宽 -->
    <div v-if="merged" class="compact-rows">
      <div class="compact-row row-split-even">
        <article class="c-card is-hot">
          <div class="c-meta">
            <span class="c-user">bjt329</span>
            <span class="hot-pill" aria-label="164 人发送相同评论">
              <Flame :size="12" aria-hidden="true" />
              <span>164</span>
            </span>
          </div>
          <p class="c-body is-hot-text">会赢的</p>
        </article>

        <article class="c-card is-spoiler" :class="{ revealed: spoilerRevealed }">
          <button
            v-if="!spoilerRevealed"
            type="button"
            class="spoiler-cover"
            aria-label="点击查看疑似剧透评论"
            @click="spoilerRevealed = true"
          >
            <EyeOff :size="15" aria-hidden="true" />
            <span>这是一条高度剧透嫌疑的评论</span>
          </button>
          <div v-else class="spoiler-opened">
            <div class="c-meta">
              <span class="c-user">midnight</span>
              <button type="button" class="rehide-btn" @click="spoilerRevealed = false">
                <Eye :size="12" aria-hidden="true" />
                <span>遮挡</span>
              </button>
            </div>
            <p class="c-body">下话开场就是机场回忆杀，先做好心理准备…</p>
          </div>
        </article>
      </div>

      <div class="compact-row">
        <article class="c-card">
          <div class="c-meta">
            <span class="c-user">飞行血盟弗绒王</span>
            <span class="c-time">1个月前</span>
          </div>
          <p class="c-body">看到这谁又不希望牢师赢呢</p>
        </article>
      </div>

      <div class="compact-row row-split-62">
        <article class="c-card">
          <div class="c-meta">
            <span class="c-user">伍陆</span>
            <span class="c-time">1个月前</span>
          </div>
          <p class="c-body">会赢的，这太搞了</p>
        </article>

        <article class="c-card">
          <div class="c-meta">
            <span class="c-user">luochenyi</span>
            <span class="c-time">1个月前</span>
          </div>
          <p class="c-body">一半的</p>
        </article>
      </div>

      <div class="compact-row">
        <article class="c-card">
          <div class="c-meta">
            <span class="c-user">waibai</span>
            <span class="c-time">1个月前</span>
          </div>
          <p class="c-body">贾维斯帮我启动超级绷住模式</p>
        </article>
      </div>

      <div class="compact-row row-split-46">
        <article class="c-card">
          <div class="c-meta">
            <span class="c-user">yume_42</span>
            <span class="c-time">1个月前</span>
          </div>
          <p class="c-body">追更到这直接绷不住了</p>
        </article>

        <article class="c-card">
          <div class="c-meta">
            <span class="c-user">kaze</span>
            <span class="c-time">1个月前</span>
          </div>
          <p class="c-body">名场面打卡，评论区比正片还乐</p>
        </article>
      </div>
    </div>

    <div v-else class="compact-rows">
      <div class="compact-row row-split-even">
        <article v-for="item in rawRepeats.slice(0, 2)" :key="item.user" class="c-card">
          <div class="c-meta">
            <span class="c-user">{{ item.user }}</span>
            <span class="c-time">{{ item.time }}</span>
          </div>
          <p class="c-body">{{ item.text }}</p>
        </article>
      </div>
      <div class="compact-row row-split-even">
        <article v-for="item in rawRepeats.slice(2, 4)" :key="item.user" class="c-card">
          <div class="c-meta">
            <span class="c-user">{{ item.user }}</span>
            <span class="c-time">{{ item.time }}</span>
          </div>
          <p class="c-body">{{ item.text }}</p>
        </article>
      </div>
      <div class="compact-row row-split-even">
        <article v-for="item in rawRepeats.slice(4, 6)" :key="item.user" class="c-card">
          <div class="c-meta">
            <span class="c-user">{{ item.user }}</span>
            <span class="c-time">{{ item.time }}</span>
          </div>
          <p class="c-body">{{ item.text }}</p>
        </article>
      </div>
      <div class="compact-row row-split-even">
        <article v-for="item in rawRepeats.slice(6, 8)" :key="item.user" class="c-card">
          <div class="c-meta">
            <span class="c-user">{{ item.user }}</span>
            <span class="c-time">{{ item.time }}</span>
          </div>
          <p class="c-body">{{ item.text }}</p>
        </article>
      </div>
      <p class="raw-ellipsis">… 还有 156 条重复的「会赢的」刷屏 …</p>
    </div>

    <div class="sheet-foot">
      <span>{{ merged ? '按同文热度排列 · 点击总结或剧透卡片可交互' : '未合并重复内容 · 刷屏会淹没正常讨论' }}</span>
    </div>
  </div>
</template>

<style scoped>
.comment-sheet {
  display: flex;
  flex-direction: column;
  gap: 14px;
  height: 100%;
  padding: 16px 22px 20px;
  background: var(--surface);
  border: 2px solid var(--ink);
  border-radius: 3px;
  box-shadow: var(--shadow-print);
}

.sheet-handle {
  width: 36px;
  height: 4px;
  margin: 0 auto 2px;
  border-radius: 99px;
  background: var(--rule);
}

.sheet-head {
  display: grid;
  gap: 4px;
}

.sheet-head-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.sheet-head-top strong {
  font-size: 1.0625rem;
  font-weight: 700;
  color: var(--ink);
}

.sheet-head-sub {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.75rem;
  color: var(--muted);
}

.sheet-count {
  font-family: var(--font-mono);
}

.sheet-switch {
  display: inline-flex;
  padding: 3px;
  border: 1px solid var(--rule);
  border-radius: 8px;
  background: var(--paper);
  gap: 3px;
}

.switch-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 30px;
  padding: 3px 10px;
  border-radius: 6px;
  background: transparent;
  color: var(--muted);
  font-size: 0.75rem;
  font-weight: 600;
}

.switch-pill:hover {
  color: var(--ink);
}

.switch-pill.active {
  background: var(--accent);
  color: var(--on-accent);
}

.summary-bar {
  border: 2px solid var(--accent);
  border-radius: 3px;
  background: var(--sage);
  overflow: hidden;
}

.summary-trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 44px;
  padding: 10px 14px;
  background: transparent;
  color: var(--accent);
  font-size: 0.875rem;
  font-weight: 600;
  text-align: left;
}

.summary-hint {
  margin-left: auto;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--muted);
}

.summary-chevron {
  transition: transform 180ms ease;
}

.summary-bar.open .summary-chevron {
  transform: rotate(180deg);
}

.summary-body {
  padding: 0 14px 12px;
  border-top: 1px dashed var(--tag-rule);
}

.summary-body ul {
  margin: 10px 0 0;
  padding-left: 18px;
  display: grid;
  gap: 5px;
  font-size: 0.8125rem;
  line-height: 1.65;
  color: var(--ink);
}

.compact-rows {
  display: grid;
  gap: 14px;
}

.compact-row {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
}

.row-split-even {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
}

.row-split-62 {
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
}

.row-split-46 {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr);
}

.c-card {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  padding: 11px 14px;
  border: 1.5px solid var(--ink);
  border-radius: 14px 14px 14px 4px;
  background: var(--paper);
}

.c-card:not(.is-spoiler)::after {
  content: "";
  position: absolute;
  left: 14px;
  bottom: -6px;
  width: 10px;
  height: 9px;
  border: inherit;
  border-width: 0 0 1.5px 1.5px;
  background: inherit;
  transform: skewX(-22deg) rotate(-40deg);
}

.c-card.is-hot {
  border-color: var(--accent);
  background: var(--sage);
}

.c-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 5px;
}

.c-user {
  font-size: 0.75rem;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.c-time {
  flex-shrink: 0;
  font-size: 0.6875rem;
  color: var(--muted);
}

.hot-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  flex-shrink: 0;
  padding: 2px 8px;
  border: 1px solid color-mix(in srgb, var(--hot-accent) 45%, transparent);
  border-radius: 99px;
  background: color-mix(in srgb, var(--hot-accent) 12%, transparent);
  color: var(--hot-accent);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
}

.c-body {
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--ink);
}

.c-body.is-hot-text {
  color: var(--accent);
  font-weight: 600;
}

.c-card.is-spoiler {
  padding: 0;
  overflow: hidden;
}

.spoiler-cover {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  width: 100%;
  height: 100%;
  min-height: 68px;
  padding: 10px 12px;
  background: repeating-linear-gradient(-45deg, transparent 0 5px, color-mix(in srgb, currentColor 9%, transparent) 5px 7px), var(--ink);
  color: var(--on-ink);
  font-size: 0.75rem;
  line-height: 1.4;
  text-align: center;
}

.spoiler-cover:hover, .spoiler-cover:focus-visible {
  background: var(--accent);
  color: var(--on-accent);
  outline-offset: -5px;
  outline-color: currentColor;
}

.spoiler-opened {
  padding: 10px 12px;
}

.rehide-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border: 1px solid var(--rule);
  border-radius: 4px;
  background: var(--surface);
  color: var(--muted);
  font-size: 0.6875rem;
}

.rehide-btn:hover {
  color: var(--accent);
  border-color: var(--accent);
}

.raw-ellipsis {
  padding-top: 4px;
  text-align: center;
  font-size: 0.75rem;
  color: var(--muted);
}

.sheet-foot {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px dashed var(--rule);
  font-size: 0.75rem;
  color: var(--muted);
}

@media (max-width: 520px) {
  .comment-sheet {
    padding: 12px 14px 16px;
  }

  .row-split-even,
  .row-split-62,
  .row-split-46 {
    grid-template-columns: 1fr;
  }
}
</style>
