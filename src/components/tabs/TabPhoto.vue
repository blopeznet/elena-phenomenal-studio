<script setup>
import { ref } from 'vue'
import { t } from '../../i18n'
import TabCamera from './TabCamera.vue'
import TabImport from './TabImport.vue'

const MODES = [
  { id: 'camera', icon: '📸', label: 'tab.camera', component: TabCamera },
  { id: 'import', icon: '🖼️', label: 'tab.import', component: TabImport },
]

const mode = ref(MODES[0])
</script>

<template>
  <div class="photo">
    <div class="segmented" role="group">
      <button
        v-for="item in MODES"
        :key="item.id"
        type="button"
        :aria-pressed="mode.id === item.id"
        @click="mode = item"
      >
        <span aria-hidden="true">{{ item.icon }}</span> {{ t(item.label) }}
      </button>
    </div>
    <component :is="mode.component" class="photo-body" />
  </div>
</template>

<style scoped>
.photo {
  display: flex;
  flex-direction: column;
  gap: 8px;
  height: 100%;
  min-height: 0;
}

.segmented {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.6);
}

.segmented button {
  min-height: 52px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  font-size: 1.1rem;
  font-weight: 600;
  cursor: pointer;
}

.segmented button[aria-pressed='true'] {
  background: #ffffff;
  box-shadow: 0 2px 8px rgba(59, 29, 96, 0.25);
}

.photo-body {
  flex: 1;
  height: auto;
}
</style>
