<script setup>
import { computed, ref } from 'vue'
import { t } from './i18n'
import SplashScreen from './components/SplashScreen.vue'
import PrintPreviewModal from './components/PrintPreviewModal.vue'
import TabQr from './components/tabs/TabQr.vue'
import TabPhoto from './components/tabs/TabPhoto.vue'
import TabCanvas from './components/tabs/TabCanvas.vue'
import TabPresets from './components/tabs/TabPresets.vue'
import TabLists from './components/tabs/TabLists.vue'
import TabSettings from './components/tabs/TabSettings.vue'
import { useLabelStore } from './composables/useLabelStore'

const TABS = [
  { id: 'canvas', icon: '🎨', label: 'tab.canvas', component: TabCanvas },
  { id: 'presets', icon: '🦄', label: 'tab.presets', component: TabPresets },
  { id: 'photo', icon: '📸', label: 'tab.photo', component: TabPhoto },
  { id: 'qr', icon: '🏷️', label: 'tab.qr', component: TabQr },
  { id: 'lists', icon: '📝', label: 'tab.lists', component: TabLists },
]

const { state, setTab } = useLabelStore()
const previewOpen = ref(false)

const activeComponent = computed(() => {
  if (state.activeTab === 'settings') return TabSettings
  return TABS.find((tab) => tab.id === state.activeTab)?.component || TabCanvas
})

// Ajustes no produce etiqueta, así que no cambia el origen del borrador
function openSettings() {
  state.activeTab = 'settings'
}
</script>

<template>
  <SplashScreen />

  <div class="app-shell">
    <header class="top-bar">
      <button
        type="button"
        class="round-btn settings-btn"
        :aria-label="t('tab.settings')"
        :aria-pressed="state.activeTab === 'settings'"
        @click="openSettings"
      >
        ⚙️
        <span v-if="state.bleStatus === 'connected'" class="connected-dot" />
      </button>
      <div id="top-actions" class="top-actions" />
      <button type="button" class="print-btn" @click="previewOpen = true">
        <span aria-hidden="true">🖨️</span> {{ t('status.preview') }}
      </button>
    </header>

    <main class="main-area">
      <component :is="activeComponent" @open-preview="previewOpen = true" />
    </main>

    <nav class="nav-bar" :aria-label="t('tabs')">
      <button
        v-for="tab in TABS"
        :key="tab.id"
        type="button"
        class="nav-item"
        :aria-current="state.activeTab === tab.id ? 'page' : undefined"
        @click="setTab(tab.id)"
      >
        <span class="nav-icon" aria-hidden="true">{{ tab.icon }}</span>
        {{ t(tab.label) }}
      </button>
    </nav>

    <PrintPreviewModal :open="previewOpen" @close="previewOpen = false" />
  </div>
</template>

<style scoped>
.app-shell {
  height: 100vh;
  height: 100dvh;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  grid-template-columns: minmax(0, 1fr);
}

.top-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: max(8px, env(safe-area-inset-top)) 12px 8px;
}

.top-actions {
  flex: 1;
  display: flex;
  justify-content: center;
  gap: 16px;
}

.settings-btn {
  position: relative;
}

.connected-dot {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #22c55e;
}

.print-btn {
  min-height: 56px;
  padding: 0 20px;
  border: 0;
  border-radius: 999px;
  background: #ffd93d;
  box-shadow: 0 4px 0 #f59e0b;
  font-size: 1.15rem;
  font-weight: 700;
  cursor: pointer;
}

.main-area {
  width: min(1100px, 100%);
  height: 100%;
  min-height: 0;
  margin: 0 auto;
  padding: 4px 12px 10px;
}

.nav-bar {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 2px;
  padding: 6px 6px max(6px, env(safe-area-inset-bottom));
  background: var(--ink);
  border-radius: 28px 28px 0 0;
}

.nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 68px;
  padding: 2px;
  border: 0;
  border-radius: 22px;
  background: transparent;
  color: #ffffff;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}

.nav-item[aria-current='page'] {
  background: #ffffff;
  color: var(--ink);
}

.nav-icon {
  font-size: 2rem;
  line-height: 1.2;
}

@media (min-width: 700px) and (min-height: 700px) {
  .nav-item {
    min-height: 92px;
    font-size: 1.05rem;
  }

  .nav-icon {
    font-size: 2.8rem;
  }
}

/* Apaisado: navegación como columna lateral */
@media (orientation: landscape) and (min-width: 640px) {
  .app-shell {
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
  }

  .nav-bar {
    grid-column: 1;
    grid-row: 1 / -1;
    grid-template-columns: clamp(84px, 10vw, 120px);
    grid-auto-rows: minmax(0, 1fr);
    border-radius: 0 28px 28px 0;
    padding: 6px;
  }

  .nav-item {
    min-height: 0;
  }

  .top-bar {
    grid-column: 2;
    grid-row: 1;
  }

  .main-area {
    grid-column: 2;
    grid-row: 2;
  }
}

@media (max-height: 500px) {
  .top-bar {
    padding: 4px 10px;
  }

  .print-btn {
    min-height: 44px;
  }

  .nav-icon {
    font-size: 1.5rem;
  }

  .nav-item {
    font-size: 0.7rem;
  }
}
</style>
