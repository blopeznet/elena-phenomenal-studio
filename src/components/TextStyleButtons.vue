<script setup>
import { t } from '../i18n'

// Interruptores de estilo de texto: cada uno se activa por separado
const model = defineModel({ type: Object, required: true })
const STYLES = ['bold', 'italic', 'underline']

function toggle(key) {
  model.value = { ...model.value, [key]: !model.value[key] }
}
</script>

<template>
  <div class="text-styles">
    <button
      v-for="key in STYLES"
      :key="key"
      type="button"
      class="btn"
      :class="{ 'btn-secondary': model[key] }"
      :aria-pressed="model[key]"
      @click="toggle(key)"
    >
      <span :class="key">{{ t(`textStyle.${key}`) }}</span>
    </button>
  </div>
</template>

<style scoped>
.text-styles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.text-styles .btn {
  min-width: 0;
  min-height: 68px;
  padding: 4px;
  font-weight: 400;
  font-size: 0.95rem;
}

.bold {
  font-weight: 700;
}

.italic {
  font-style: italic;
}

.underline {
  text-decoration: underline;
}
</style>
