<script setup>
import { t } from '../i18n'

const COLORS = [
  '#111827', '#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#2563eb',
  '#8b5cf6', '#ec4899', '#f9a8d4', '#92400e', '#9ca3af', '#ffffff',
]

const SIZES = [
  { id: 'fine', label: 'brush.fine', value: 4 },
  { id: 'medium', label: 'brush.medium', value: 10 },
  { id: 'thick', label: 'brush.thick', value: 22 },
]

defineProps({
  section: { type: String, required: true }, // 'colors' | 'sizes'
  modelColor: { type: String, default: '#111827' },
  modelSize: { type: Number, default: 10 },
})

const emit = defineEmits(['update:modelColor', 'update:modelSize'])
</script>

<template>
  <div
    v-if="section === 'colors'"
    class="swatches"
    role="group"
    :aria-label="t('palette.colors')"
  >
    <button
      v-for="color in COLORS"
      :key="color"
      type="button"
      class="swatch"
      :class="{ active: modelColor.toLowerCase() === color }"
      :style="{ backgroundColor: color }"
      :aria-label="t('palette.color', { c: color })"
      @click="emit('update:modelColor', color)"
    />
    <label class="swatch extra-color" :title="t('palette.more')">
      <span>🌈</span>
      <input
        type="color"
        :value="modelColor"
        @input="emit('update:modelColor', $event.target.value)"
      />
    </label>
  </div>

  <template v-else>
    <button
      v-for="size in SIZES"
      :key="size.id"
      type="button"
      class="btn tile"
      :class="{ 'btn-secondary': modelSize === size.value }"
      @click="emit('update:modelSize', size.value)"
    >
      <span
        class="dot"
        aria-hidden="true"
        :style="{ width: `${size.value + 6}px`, height: `${size.value + 6}px` }"
      />
      {{ t(size.label) }}
    </button>
  </template>
</template>

<style scoped>
.swatches {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 64px));
  justify-content: center;
  gap: 8px;
}

.swatch {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 3px solid var(--line);
  cursor: pointer;
}

.swatch.active {
  outline: 4px solid var(--accent);
  outline-offset: 2px;
}

.extra-color {
  position: relative;
  display: grid;
  place-items: center;
  font-size: 1.6rem;
  background: var(--surface);
}

.extra-color input {
  position: absolute;
  inset: 0;
  width: 100%;
  opacity: 0;
  cursor: pointer;
}

.dot {
  display: block;
  border-radius: 50%;
  background: currentColor;
}
</style>
