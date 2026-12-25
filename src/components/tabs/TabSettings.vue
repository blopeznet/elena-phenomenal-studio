<script setup>
import { locale, t } from '../../i18n'
import { useLabelStore } from '../../composables/useLabelStore'
import { usePhomemo } from '../../composables/usePhomemo'

const { state } = useLabelStore()
const { isWebBluetoothSupported, connect, disconnect } = usePhomemo()

const version = __APP_VERSION__
const bleSupported = isWebBluetoothSupported()
const logoSrc = `${import.meta.env.BASE_URL}logo.svg`
const LANGS = [
  { id: 'es', flag: '🇪🇸', label: 'Español' },
  { id: 'en', flag: '🇬🇧', label: 'English' },
]
</script>

<template>
  <section class="tab-panel">
    <h2>{{ t('tab.settings') }}</h2>

    <header class="brand">
      <img :src="logoSrc" alt="" class="logo" />
      <p class="name">Elena Phenomenal Studio</p>
      <p class="about">{{ t('settings.about') }}</p>
      <p class="about">{{ t('settings.version', { v: version }) }}</p>
    </header>

    <div class="card">
      <h3>{{ t('settings.language') }}</h3>
      <div class="row">
        <button
          v-for="lang in LANGS"
          :key="lang.id"
          type="button"
          class="btn tile"
          :class="{ 'btn-secondary': locale === lang.id }"
          :aria-pressed="locale === lang.id"
          @click="locale = lang.id"
        >
          <span class="ico" aria-hidden="true">{{ lang.flag }}</span>
          {{ lang.label }}
        </button>
      </div>
    </div>

    <div class="card">
      <h3>{{ t('settings.printer') }}</h3>
      <p class="status">
        {{
          state.bleStatus === 'connected'
            ? t('status.connected', { name: state.deviceName || 'Phomemo' })
            : t(state.bleStatus === 'connecting' ? 'status.connecting' : 'status.none')
        }}
      </p>
      <div v-if="bleSupported" class="row">
        <button
          v-if="state.bleStatus !== 'connected'"
          type="button"
          class="btn btn-primary tile"
          :disabled="state.bleStatus === 'connecting'"
          @click="connect"
        >
          <span class="ico" aria-hidden="true">🔌</span> {{ t('status.connect') }}
        </button>
        <button v-else type="button" class="btn tile" @click="disconnect">
          <span class="ico" aria-hidden="true">✖️</span> {{ t('status.disconnect') }}
        </button>
      </div>
      <p v-else class="notice">{{ t('status.noBle') }}</p>
      <p v-if="state.lastError" class="notice">{{ t(state.lastError) }}</p>
    </div>
  </section>
</template>

<style scoped>
.brand {
  flex-shrink: 0;
  text-align: center;
}

.logo {
  width: clamp(72px, 18vh, 180px);
  height: auto;
}

.name {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--accent-2);
}

.about {
  margin: 0;
  font-size: 0.9rem;
}

.card {
  background: var(--surface);
  border: 3px solid var(--line);
  border-radius: 28px;
  padding: 14px;
  text-align: center;
}

h3,
.status {
  margin: 0 0 10px;
}

.row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}

@media (max-height: 500px) {
  .tab-panel {
    flex-direction: row;
  }

  .brand,
  .card {
    flex: 1;
  }
}

/* Móviles pequeños: logo junto al nombre */
@media (max-height: 700px) and (orientation: portrait) {
  .brand {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: center;
    column-gap: 10px;
    text-align: left;
  }

  .logo {
    grid-row: span 3;
    width: 72px;
  }

  .name {
    font-size: 1.15rem;
  }

  .about {
    font-size: 0.75rem;
  }

  .card {
    padding: 8px;
  }
}
</style>
