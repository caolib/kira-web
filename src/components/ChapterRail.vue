<script setup>
import { onMounted, onUnmounted, ref } from 'vue'

const chapters = [
  { id: 'hero-top', label: '封面' },
  { id: 'experience', label: '阅读' },
  { id: 'reading-flow', label: '讨论' },
  { id: 'wide-spread', label: '跨页' },
  { id: 'novel-corner', label: '小说' },
  { id: 'download', label: '下载' },
]

const activeId = ref('hero-top')
const progress = ref(0)

function syncScroll() {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
  progress.value = Math.min(1, Math.max(0, window.scrollY / maxScroll))
  const probeY = window.scrollY + window.innerHeight * 0.34
  let current = chapters[0].id
  for (const chapter of chapters) {
    const el = document.getElementById(chapter.id)
    if (el && el.offsetTop <= probeY) current = chapter.id
  }
  activeId.value = current
}

function jumpTo(id) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (id === 'hero-top') {
    window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })
    return
  }
  document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' })
}

onMounted(() => {
  syncScroll()
  window.addEventListener('scroll', syncScroll, { passive: true })
  window.addEventListener('resize', syncScroll)
})

onUnmounted(() => {
  window.removeEventListener('scroll', syncScroll)
  window.removeEventListener('resize', syncScroll)
})
</script>

<template>
  <aside class="chapter-rail" aria-label="页面章节书签">
    <div class="rail-track" aria-hidden="true">
      <div class="rail-fill" :style="{ transform: `scaleY(${progress})` }" />
    </div>
    <nav class="rail-list">
      <button
        v-for="chapter in chapters"
        :key="chapter.id"
        type="button"
        class="rail-item"
        :class="{ active: activeId === chapter.id }"
        :aria-current="activeId === chapter.id ? 'location' : undefined"
        @click="jumpTo(chapter.id)"
      >
        <span class="rail-pip" aria-hidden="true" />
        <span class="rail-label">{{ chapter.label }}</span>
      </button>
    </nav>
  </aside>
</template>

<style scoped>
.chapter-rail {
  position: fixed;
  right: 18px;
  top: 50%;
  transform: translateY(-50%);
  z-index: 12;
  display: none;
  align-items: stretch;
  gap: 10px;
}

@media (min-width: 1420px) {
  .chapter-rail {
    display: flex;
  }
}

.rail-track {
  position: relative;
  width: 2px;
  border-radius: 99px;
  background: var(--rule);
  overflow: hidden;
  margin-block: 10px;
}

.rail-fill {
  position: absolute;
  inset: 0;
  background: var(--accent);
  transform-origin: top center;
}

.rail-list {
  display: grid;
  gap: 2px;
}

.rail-item {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 28px;
  padding: 2px 6px;
  border-radius: 3px;
  background: transparent;
  color: var(--muted);
  font-size: 0.6875rem;
  letter-spacing: 0.08em;
  opacity: 0.72;
  transition: opacity 160ms ease, color 160ms ease, transform 160ms ease;
}

.rail-item:hover,
.rail-item:focus-visible {
  opacity: 1;
  color: var(--accent);
}

.rail-item.active {
  opacity: 1;
  color: var(--accent);
  font-weight: 700;
}

.rail-pip {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  border: 1px solid currentColor;
  background: transparent;
  transition: background-color 160ms ease, transform 160ms ease;
}

.rail-item.active .rail-pip {
  background: var(--accent);
  transform: scale(1.25);
}
</style>
