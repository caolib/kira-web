<script setup>
import { onUnmounted, ref, watch } from 'vue'
import { Check } from '@/icons'

const open = defineModel('open', { type: Boolean })
const emit = defineEmits(['show'])
const picker = ref(null)
const trigger = ref(null)
const theme = window.kiraTheme
const colors = theme.accents
const selected = ref(theme.accent)
const unsubscribe = theme.subscribe(() => { selected.value = theme.accent })
onUnmounted(unsubscribe)

function dismiss() {
  open.value = false
  trigger.value?.focus({ preventScroll: true })
}

watch(open, (visible, _, onCleanup) => {
  if (!visible) return
  emit('show')
  const outside = event => {
    if (!picker.value?.contains(event.target)) open.value = false
  }
  document.addEventListener('pointerdown', outside)
  document.addEventListener('focusin', outside)
  onCleanup(() => {
    document.removeEventListener('pointerdown', outside)
    document.removeEventListener('focusin', outside)
  })
})
</script>

<template>
  <div ref="picker" class="accent-picker" @keydown.esc.stop.prevent="dismiss">
    <button ref="trigger" type="button" class="accent-trigger" :aria-expanded="open" aria-controls="accent-panel"
      :aria-label="`主题色设置，当前${colors.find(color => color.id === selected).name}`" title="主题色设置" @click="open = !open">
      <span class="accent-chip" aria-hidden="true"></span>
    </button>
    <section v-show="open" id="accent-panel" class="accent-panel" aria-label="主题色设置">
      <div class="accent-title">
        <strong>主题色</strong>
        <button type="button" @click="theme.setAccent(colors[0].id)">恢复默认</button>
      </div>
      <div class="swatches">
        <button v-for="color in colors" :key="color.id" type="button" :aria-pressed="color.id === selected"
          :data-accent="color.id" @click="theme.setAccent(color.id)">
          <span aria-hidden="true"><Check v-if="color.id === selected" :size="17" :stroke-width="3" /></span>
          {{ color.name }}
        </button>
      </div>
    </section>
  </div>
</template>

<style>
.nav-actions:has(.accent-picker) { position: relative; }
.accent-picker button {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  min-height: 44px;
  padding: 0;
  border: 0;
  background: transparent;
  font-size: .875rem;
}
.accent-picker .accent-trigger { min-width: 44px; }
.accent-chip {
  width: 22px;
  height: 22px;
  border: 2px solid var(--ink);
  border-radius: 50%;
  background: var(--spot);
  box-shadow: inset 0 0 0 2px var(--paper), 2px 2px var(--ink);
}
.accent-trigger:is(:hover, [aria-expanded='true']) .accent-chip { box-shadow: 0 0 0 3px var(--sage-strong); }
.accent-panel {
  position: absolute;
  z-index: 10;
  right: 0;
  top: calc(100% + 8px);
  width: min(312px, 100vw - 36px);
  max-height: calc(100dvh - var(--header-height) - 20px);
  overflow: auto;
  padding: 0 12px 12px;
  background: var(--surface);
  border: 2px solid var(--ink);
  box-shadow: var(--shadow-print);
}
.accent-title { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px dashed var(--rule); }
.accent-title button { color: var(--accent); }
.swatches { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 10px; }
.swatches button { flex-direction: column; gap: 4px; padding-block: 6px; border-radius: 6px; }
.swatches button:hover, .swatches button[aria-pressed='true'] { background: var(--sage); }
.swatches span {
  display: grid;
  place-items: center;
  width: 29px;
  height: 29px;
  border-radius: 50%;
  border: 1.5px solid var(--ink);
  background: var(--light-spot);
  color: var(--on-accent);
}
[data-theme='dark'] .swatches span { background: var(--dark-spot); }
.accent-panel button:focus-visible { outline-offset: 0; }
@media (max-width: 480px) {
  .nav-inner:has(.accent-picker) { width: calc(100% - 20px); gap: 4px; }
  .nav-inner:has(.accent-picker) .brand { gap: 5px; }
  .nav-inner:has(.accent-picker) .brand > span { font-size: 20px; }
}
@media (max-width: 359px) {
  .nav-inner:has(.accent-picker) { width: calc(100% - 12px); gap: 0; }
  .nav-inner:has(.accent-picker) .brand { gap: 3px; }
  .nav-inner:has(.accent-picker) .brand > span { font-size: 14px; }
  .accent-picker { margin-right: -8px; }
  .accent-panel { right: 6px; }
}
</style>
