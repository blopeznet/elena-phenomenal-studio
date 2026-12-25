<script setup>
import { locale, t } from '../../i18n'
import { computed, onMounted, ref } from 'vue'
import { useLabelStore } from '../../composables/useLabelStore'

const emit = defineEmits(['open-preview'])

const { state, setLayers, setPrintProfile, setTab, snapshotDrawing } = useLabelStore()

const presets = ref([])
const activeCategory = ref('all')
const errorMsg = ref('')

const categories = [
  { id: 'all', icon: '🌟', label: 'cat.all' },
  { id: 'animals', icon: '🐱', label: 'cat.animals' },
  { id: 'frames', icon: '🖼️', label: 'cat.frames' },
  { id: 'stamps', icon: '💖', label: 'cat.stamps' },
]

const filteredPresets = computed(() => {
  if (activeCategory.value === 'all') return presets.value
  return presets.value.filter((p) => p.category === activeCategory.value)
})

onMounted(async () => {
  try {
    const base = import.meta.env.BASE_URL || '/'
    const res = await fetch(`${base}presets/presets.json`)
    if (!res.ok) throw new Error('presets.json')
    presets.value = await res.json()
  } catch {
    errorMsg.value = 'presets.loadError'
  }
})

function presetLayer(preset) {
  return { type: 'image', src: preset.src, x: 32, y: 16, width: 320, height: 320 }
}

function printPreset(preset) {
  setPrintProfile({ mode: preset.defaultMode || 'threshold' })
  setLayers([presetLayer(preset)], 'presets')
  emit('open-preview')
}

function colorPreset(preset) {
  snapshotDrawing()
  state.drawing = { paint: [presetLayer(preset)], stickers: [] }
  setTab('canvas')
}
</script>

<template>
  <section class="tab-panel">
    <h2>{{ t('presets.title') }}</h2>

    <div class="categories" role="group" :aria-label="t('presets.categories')">
      <button
        v-for="cat in categories"
        :key="cat.id"
        type="button"
        class="btn tile"
        :class="{ 'btn-secondary': activeCategory === cat.id }"
        @click="activeCategory = cat.id"
      >
        <span class="ico" aria-hidden="true">{{ cat.icon }}</span> {{ t(cat.label) }}
      </button>
    </div>

    <p v-if="errorMsg" class="notice">{{ t(errorMsg) }}</p>

    <div class="grid">
      <article
        v-for="preset in filteredPresets"
        :key="preset.id"
        class="preset-card"
      >
        <img :src="preset.src" :alt="preset.title[locale]" class="preset-img" />
        <h3>{{ preset.title[locale] }}</h3>
        <div class="card-actions">
          <button
            type="button"
            class="btn btn-primary"
            @click="printPreset(preset)"
          >
            <span class="ico" aria-hidden="true">🖨️</span> {{ t('presets.print') }}
          </button>
          <button
            type="button"
            class="btn"
            @click="colorPreset(preset)"
          >
            <span class="ico" aria-hidden="true">🖍️</span> {{ t('presets.color') }}
          </button>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.categories {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.categories .btn.tile {
  min-width: 0;
  min-height: 76px;
  padding: 4px;
  font-size: 0.95rem;
}

.grid {
  flex: 1;
  min-height: 0;
  overflow: auto;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  grid-auto-rows: max-content;
  gap: 10px;
}

@media (min-width: 700px) {
  .grid {
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  }
}

.preset-card {
  background: var(--surface);
  border: 3px solid var(--line);
  border-radius: 24px;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  text-align: center;
}

.preset-img {
  width: 100%;
  height: clamp(90px, 18vh, 180px);
  object-fit: contain;
}

.preset-card h3 {
  margin: 0;
  font-size: 1rem;
}

.card-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.card-actions .btn {
  flex-direction: column;
  gap: 0;
  padding: 4px;
  min-width: 0;
  font-size: 0.85rem;
  border-radius: 18px;
}
</style>