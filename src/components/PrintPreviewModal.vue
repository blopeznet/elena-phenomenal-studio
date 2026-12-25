<script setup>
import { t } from '../i18n'
import { onBeforeUnmount, ref, watch } from 'vue'
import { useLabelStore } from '../composables/useLabelStore'
import { useCanvasPrint } from '../composables/useCanvasPrint'
import { usePhomemo } from '../composables/usePhomemo'

const props = defineProps({
  open: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])

const { state, setPrintProfile } = useLabelStore()
const { renderThermalBuffer, exportPdf } = useCanvasPrint()
const { printRasterBuffer, connect, isWebBluetoothSupported } = usePhomemo()
const bleSupported = isWebBluetoothSupported()

const previewUrl = ref('')
const lastBuffer = ref(null)
const isRendering = ref(false)
const isPrinting = ref(false)
const confirmed = ref(false)
const cooldownLeft = ref(0)
const feedback = ref('')

let cooldownTimer = null

async function refreshPreview() {
  if (!props.open) return
  isRendering.value = true
  feedback.value = ''
  try {
    const buf = await renderThermalBuffer(state.draft)
    lastBuffer.value = buf
    previewUrl.value = buf.pngDataUrl
  } finally {
    isRendering.value = false
  }
}

watch(
  () => [
    props.open,
    state.draft.layers,
    state.draft.printProfile.threshold,
    state.draft.printProfile.mode,
  ],
  refreshPreview,
  { deep: true, immediate: true }
)

function startCooldown(seconds = 4) {
  clearInterval(cooldownTimer)
  cooldownLeft.value = seconds
  cooldownTimer = setInterval(() => {
    cooldownLeft.value -= 1
    if (cooldownLeft.value <= 0) {
      clearInterval(cooldownTimer)
      cooldownLeft.value = 0
    }
  }, 1000)
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

function savePng() {
  if (!previewUrl.value) return
  const a = document.createElement('a')
  a.href = previewUrl.value
  a.download = 'etiqueta-phomemo.png'
  a.click()
  feedback.value = 'msg.png'
}

async function savePdf(layout) {
  const blob = await exportPdf(state.draft, { layout })
  downloadBlob(
    blob,
    layout === 'a4' ? 'etiqueta-a4.pdf' : 'etiqueta-58mm.pdf'
  )
  feedback.value =
    layout === 'a4' ? 'msg.a4' : 'msg.ticket'
}

async function handlePrint() {
  if (!confirmed.value || cooldownLeft.value > 0 || isPrinting.value) return
  if (!lastBuffer.value) {
    await refreshPreview()
  }
  if (!lastBuffer.value) return

  isPrinting.value = true
  feedback.value = ''
  const ok = await printRasterBuffer(
    lastBuffer.value,
    state.draft.printProfile.feedLines ?? 4
  )
  isPrinting.value = false

  if (ok) {
    confirmed.value = false
    feedback.value = 'msg.printed'
    startCooldown(4)
  } else {
    feedback.value = state.lastError || 'msg.printFail'
  }
}

onBeforeUnmount(() => {
  clearInterval(cooldownTimer)
})
</script>

<template>
  <div v-if="open" class="backdrop" role="dialog" aria-modal="true">
    <div class="modal">
      <div class="modal-head">
        <h2>{{ t('modal.title') }}</h2>
        <button type="button" class="btn" @click="emit('close')"><span class="ico" aria-hidden="true">❌</span> {{ t('close') }}</button>
      </div>

      <div class="controls">
        <label class="control-group">
          <span>{{ t('modal.style') }}</span>
          <select
            :value="state.draft.printProfile.mode"
            @change="setPrintProfile({ mode: $event.target.value })"
          >
            <option value="threshold">{{ t('style.normal') }}</option>
            <option value="lineart">{{ t('style.lineart') }}</option>
            <option value="dither">{{ t('style.dither') }}</option>
          </select>
        </label>

        <label class="control-group">
          <span>{{ t('modal.threshold') }} ({{ state.draft.printProfile.threshold }})</span>
          <input
            type="range"
            min="80"
            max="230"
            step="5"
            :value="state.draft.printProfile.threshold"
            @input="setPrintProfile({ threshold: Number($event.target.value) })"
          />
        </label>
      </div>

      <div class="preview-frame">
        <p v-if="isRendering">{{ t('modal.rendering') }}</p>
        <img
          v-else-if="previewUrl"
          :src="previewUrl"
          :alt="t('modal.alt')"
          class="preview-img"
        />
      </div>

      <label class="confirm-row">
        <input v-model="confirmed" type="checkbox" />
        <span>{{ t('modal.confirm') }}</span>
      </label>

      <div class="actions">
        <button
          v-if="bleSupported && state.bleStatus !== 'connected'"
          type="button"
          class="btn btn-secondary"
          :disabled="state.bleStatus === 'connecting'"
          @click="connect"
        >
          <span class="ico" aria-hidden="true">🔌</span> {{ t('status.connect') }}
        </button>
        <button
          type="button"
          class="btn btn-primary"
          :disabled="
            state.bleStatus !== 'connected' ||
            !confirmed ||
            cooldownLeft > 0 ||
            isPrinting
          "
          @click="handlePrint"
        >
          <template v-if="isPrinting">{{ t('modal.sending') }}</template>
          <template v-else-if="cooldownLeft > 0">
            {{ t('modal.wait', { s: cooldownLeft }) }}
          </template>
          <template v-else><span class="ico" aria-hidden="true">🖨️</span> {{ t('modal.print') }}</template>
        </button>

        <button type="button" class="btn" @click="savePng"><span class="ico" aria-hidden="true">💾</span> {{ t('modal.png') }}</button>
        <button type="button" class="btn" @click="savePdf('ticket')">
          <span class="ico" aria-hidden="true">🧾</span> {{ t('modal.ticket') }}
        </button>
        <button type="button" class="btn" @click="savePdf('a4')">
          <span class="ico" aria-hidden="true">📄</span> {{ t('modal.a4') }}
        </button>
      </div>

      <p v-if="feedback || state.lastError" class="notice">{{ t(feedback || state.lastError) }}</p>
    </div>
  </div>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  background: rgba(59, 29, 96, 0.55);
  display: grid;
  place-items: center;
  padding: 8px;
  z-index: 50;
}

.modal {
  width: min(720px, 100%);
  height: 100%;
  overflow: auto;
  background: var(--surface);
  border: 4px solid var(--line);
  border-radius: 28px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.modal-head h2 {
  margin: 0;
  font-size: 1.25rem;
}

.controls {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.control-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 0.95rem;
  font-weight: 700;
}

.control-group select {
  min-height: 52px;
}

.preview-frame {
  flex: 1;
  min-height: 120px;
  position: relative;
  background: #faf5ff;
  border: 3px solid var(--line);
  border-radius: 18px;
}

.preview-frame p {
  text-align: center;
}

.preview-img {
  position: absolute;
  inset: 8px;
  width: calc(100% - 16px);
  height: calc(100% - 16px);
  object-fit: contain;
  image-rendering: pixelated;
}

.confirm-row {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 1rem;
  font-weight: 700;
}

.confirm-row input {
  flex-shrink: 0;
  width: 44px;
  height: 44px;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.actions .btn {
  min-height: 60px;
  padding: 6px 14px;
  font-size: 1rem;
}

@media (max-height: 700px) {
  .modal {
    gap: 4px;
    padding: 8px;
  }

  .modal-head h2 {
    font-size: 1rem;
  }

  .preview-frame {
    min-height: 90px;
  }

  .actions .btn {
    min-height: 48px;
    padding: 4px 8px;
    font-size: 0.85rem;
  }

  .confirm-row {
    font-size: 0.85rem;
  }

  .confirm-row input {
    width: 36px;
    height: 36px;
  }
}

@media (orientation: landscape) and (max-height: 500px) {
  .modal {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: auto auto auto auto 1fr;
    column-gap: 10px;
  }

  .modal-head .btn,
  .actions .btn {
    min-height: 40px;
  }

  .modal > * {
    grid-column: 2;
  }

  .preview-frame {
    grid-column: 1;
    grid-row: 1 / -1;
  }
}
</style>