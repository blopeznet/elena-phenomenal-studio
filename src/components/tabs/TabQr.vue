<script setup>
import { t } from '../../i18n'
import { ref, watch } from 'vue'
import QRCode from 'qrcode'
import { useLabelStore } from '../../composables/useLabelStore'
import TextStyleButtons from '../TextStyleButtons.vue'

const { setLayers } = useLabelStore()

const labelText = ref('Elena')
const qrValue = ref('https://example.com/elena')
const fontSize = ref(42)
const textStyle = ref({ bold: true, italic: false, underline: false })
const qrDataUrl = ref('')
const statusMsg = ref('')

async function buildQrLayer() {
  const layers = []
  const cleanText = labelText.value.trim()
  const cleanQr = qrValue.value.trim()

  if (cleanText) {
    layers.push({
      type: 'text',
      text: cleanText,
      fontSize: fontSize.value,
      color: '#000000',
      ...textStyle.value,
      x: 0,
      y: 12,
      width: 384,
      height: fontSize.value + 36,
    })
  }

  if (cleanQr) {
    try {
      qrDataUrl.value = await QRCode.toDataURL(cleanQr, {
        width: 240,
        margin: 1,
        color: { dark: '#000000', light: '#ffffff' },
      })
      layers.push({
        type: 'image',
        src: qrDataUrl.value,
        x: 72,
        y: cleanText ? fontSize.value + 64 : 24,
        width: 240,
        height: 240,
      })
    } catch {
      statusMsg.value = 'qr.error'
    }
  }

  setLayers(layers, 'qr')
}

watch([labelText, qrValue, fontSize, textStyle], buildQrLayer, { immediate: true })
</script>

<template>
  <section class="tab-panel">
    <h2>{{ t('qr.title') }}</h2>

    <div class="field">
      <label for="qr-name">{{ t('qr.label') }}</label>
      <input
        id="qr-name"
        v-model="labelText"
        type="text"
        maxlength="40"
        :placeholder="t('qr.labelHint')"
      />
    </div>

    <div class="field">
      <label for="qr-data">{{ t('qr.data') }}</label>
      <input
        id="qr-data"
        v-model="qrValue"
        type="text"
        maxlength="180"
        :placeholder="t('qr.dataHint')"
      />
    </div>

    <div class="field">
      <label>{{ t('qr.size') }}</label>
      <div class="row">
        <button
          type="button"
          class="btn"
          :class="{ 'btn-secondary': fontSize === 30 }"
          @click="fontSize = 30"
        >
          {{ t('size.small') }}
        </button>
        <button
          type="button"
          class="btn"
          :class="{ 'btn-secondary': fontSize === 42 }"
          @click="fontSize = 42"
        >
          {{ t('size.medium') }}
        </button>
        <button
          type="button"
          class="btn"
          :class="{ 'btn-secondary': fontSize === 56 }"
          @click="fontSize = 56"
        >
          {{ t('size.big') }}
        </button>
      </div>
    </div>

    <TextStyleButtons v-model="textStyle" />

    <div class="card-preview">
      <p
        class="preview-title"
        :style="{
          fontWeight: textStyle.bold ? 900 : 400,
          fontStyle: textStyle.italic ? 'italic' : 'normal',
          textDecoration: textStyle.underline ? 'underline' : 'none',
        }"
      >{{ labelText || t('qr.empty') }}</p>
      <img v-if="qrDataUrl" :src="qrDataUrl" :alt="t('qr.alt')" class="qr-img" />
    </div>

    <p v-if="statusMsg" class="notice">{{ t(statusMsg) }}</p>

  </section>
</template>

<style scoped>
.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-weight: 700;
}

.row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.card-preview {
  flex: 1;
  min-height: 90px;
  background: var(--surface);
  border: 3px solid var(--line);
  border-radius: 24px;
  padding: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  overflow: hidden;
}

.preview-title {
  margin: 0;
  font-size: 1.4rem;
  font-weight: 900;
}

.qr-img {
  flex: 1;
  min-height: 0;
  max-width: 100%;
  object-fit: contain;
  image-rendering: pixelated;
}

@media (max-height: 700px) {
  .field {
    gap: 0;
    font-size: 0.9rem;
  }

  .row .btn {
    flex: 1;
    min-width: 0;
  }

  .preview-title {
    font-size: 1rem;
  }
}

@media (orientation: landscape) and (max-height: 500px) {
  .tab-panel {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: repeat(4, auto) 1fr;
    column-gap: 10px;
  }

  .tab-panel > .field,
  .tab-panel > .text-styles {
    grid-column: 1;
  }

  .card-preview {
    grid-column: 2;
    grid-row: 1 / -1;
    min-height: 0;
  }
}
</style>