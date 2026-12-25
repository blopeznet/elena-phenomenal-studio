<script setup>
import { t } from '../../i18n'
import { ref } from 'vue'
import { useLabelStore } from '../../composables/useLabelStore'
import { saveAssetBlob } from '../../utils/storage'

const { setLayers, setPrintProfile } = useLabelStore()

const urlInput = ref('')
const previewSrc = ref('')
const aspectRatio = ref(1)
const errorMsg = ref('')
const isLoading = ref(false)

function measureAndSetImage(src, mode = 'threshold') {
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.onload = () => {
    aspectRatio.value = img.height / (img.width || 1)
    previewSrc.value = src
    setPrintProfile({ mode })
    applyLayer()
    isLoading.value = false
  }
  img.onerror = () => {
    errorMsg.value = 'import.corsError'
    isLoading.value = false
  }
  img.src = src
}

function applyLayer() {
  if (!previewSrc.value) return
  const width = 384
  const height = Math.max(120, Math.min(900, Math.round(width * aspectRatio.value)))
  setLayers(
    [
      {
        type: 'image',
        src: previewSrc.value,
        x: 0,
        y: 0,
        width,
        height,
      },
    ],
    'import'
  )
}

async function handleFileChange(event) {
  const file = event.target.files?.[0]
  if (!file) return
  errorMsg.value = ''
  isLoading.value = true

  try {
    const assetId = `import-${Date.now()}`
    await saveAssetBlob(assetId, file)
    const reader = new FileReader()
    reader.onload = () => {
      measureAndSetImage(String(reader.result || ''), 'dither')
    }
    reader.readAsDataURL(file)
  } catch {
    errorMsg.value = 'import.readError'
    isLoading.value = false
  }
}

async function handleLoadUrl() {
  const cleanUrl = urlInput.value.trim()
  if (!cleanUrl) return
  errorMsg.value = ''
  isLoading.value = true

  try {
    const res = await fetch(cleanUrl, { mode: 'cors' })
    if (!res.ok) throw new Error('HTTP error')
    const blob = await res.blob()
    const reader = new FileReader()
    reader.onload = () => {
      measureAndSetImage(String(reader.result || ''), 'dither')
    }
    reader.readAsDataURL(blob)
  } catch {
    // Intento directo por si el servidor permite <img> sin fetch CORS
    measureAndSetImage(cleanUrl, 'dither')
  }
}

</script>

<template>
  <section class="tab-panel">
    <h2>{{ t('import.title') }}</h2>

    <label class="btn btn-primary tile file-tile">
      <span class="ico" aria-hidden="true">🖼️</span> {{ t('import.device') }}
      <input type="file" accept="image/*" class="file-input" @change="handleFileChange" />
    </label>

    <div class="url-row">
      <input
        v-model="urlInput"
        type="url"
        :placeholder="t('import.urlHint')"
      />
      <button
        type="button"
        class="btn btn-secondary"
        :disabled="isLoading"
        @click="handleLoadUrl"
      >
        <span class="ico" aria-hidden="true">🔗</span> {{ t('import.load') }}
      </button>
    </div>

    <p v-if="errorMsg" class="notice">{{ t(errorMsg) }}</p>

    <div v-if="previewSrc" class="preview-box">
      <img :src="previewSrc" :alt="t('import.alt')" class="imported-img" />
    </div>
  </section>
</template>

<style scoped>
.file-tile {
  position: relative;
  min-height: 120px;
}

.file-input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}

.url-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.url-row input {
  flex: 1;
  min-width: 180px;
}

.preview-box {
  flex: 1;
  min-height: 140px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.imported-img {
  flex: 1;
  min-height: 0;
  max-width: 100%;
  object-fit: contain;
  border-radius: 14px;
}
</style>