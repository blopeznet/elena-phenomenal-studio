<script setup>
import { t } from '../../i18n'
import { onBeforeUnmount, ref } from 'vue'
import { useLabelStore } from '../../composables/useLabelStore'
import { saveAssetBlob } from '../../utils/storage'

const { setLayers, setPrintProfile } = useLabelStore()

const videoRef = ref(null)
const stream = ref(null)
const facingMode = ref('environment')
const torchSupported = ref(false)
const torchOn = ref(false)
const capturedDataUrl = ref('')
const filterMode = ref('lineart') // 'lineart' | 'threshold' | 'dither'
const errorMsg = ref('')

const FILTERS = [
  { id: 'lineart', icon: '🖍️', label: 'filter.lineart' },
  { id: 'threshold', icon: '💥', label: 'filter.threshold' },
  { id: 'dither', icon: '🫧', label: 'filter.dither' },
]

function stopCamera() {
  if (stream.value) {
    stream.value.getTracks().forEach((t) => t.stop())
    stream.value = null
  }
  torchSupported.value = false
  torchOn.value = false
}

async function startCamera() {
  errorMsg.value = ''
  stopCamera()

  if (!navigator.mediaDevices?.getUserMedia) {
    errorMsg.value = 'camera.unsupported'
    return
  }

  try {
    const mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: facingMode.value },
      audio: false,
    })
    stream.value = mediaStream
    if (videoRef.value) {
      videoRef.value.srcObject = mediaStream
      await videoRef.value.play()
    }

    const track = mediaStream.getVideoTracks()[0]
    const caps = track?.getCapabilities?.()
    torchSupported.value = Boolean(caps && 'torch' in caps)
  } catch {
    errorMsg.value = 'camera.denied'
  }
}

async function switchCamera() {
  facingMode.value = facingMode.value === 'environment' ? 'user' : 'environment'
  await startCamera()
}

async function toggleTorch() {
  const track = stream.value?.getVideoTracks()?.[0]
  if (!track || !torchSupported.value) return
  torchOn.value = !torchOn.value
  try {
    await track.applyConstraints({
      advanced: [{ torch: torchOn.value }],
    })
  } catch {
    torchOn.value = false
  }
}

function applyCaptureToDraft(dataUrl) {
  capturedDataUrl.value = dataUrl
  setPrintProfile({ mode: filterMode.value })
  setLayers(
    [
      {
        type: 'image',
        src: dataUrl,
        x: 0,
        y: 0,
        width: 384,
        height: 384,
      },
    ],
    'camera'
  )
}

async function takePhoto() {
  const video = videoRef.value
  if (!video || !video.videoWidth) return

  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 384
  const ctx = canvas.getContext('2d')

  const size = Math.min(video.videoWidth, video.videoHeight)
  const sx = (video.videoWidth - size) / 2
  const sy = (video.videoHeight - size) / 2
  ctx.drawImage(video, sx, sy, size, size, 0, 0, 384, 384)

  const dataUrl = canvas.toDataURL('image/png')
  applyCaptureToDraft(dataUrl)

  canvas.toBlob(async (blob) => {
    if (blob) {
      await saveAssetBlob(`camera-${Date.now()}`, blob)
    }
  })
}

function handleFallbackFile(event) {
  const file = event.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    applyCaptureToDraft(String(reader.result || ''))
  }
  reader.readAsDataURL(file)
}

function selectFilter(mode) {
  filterMode.value = mode
  setPrintProfile({ mode })
}

onBeforeUnmount(stopCamera)
</script>

<template>
  <section class="tab-panel">
    <h2>{{ t('camera.title') }}</h2>

    <p v-if="errorMsg" class="notice">{{ t(errorMsg) }}</p>

    <div class="stage">
      <video ref="videoRef" playsinline muted class="video-feed"></video>

      <div v-if="!stream" class="start">
        <button type="button" class="btn btn-secondary tile" @click="startCamera">
          <span class="ico" aria-hidden="true">📷</span> {{ t('camera.open') }}
        </button>
        <label class="btn tile fallback-btn">
          <span class="ico" aria-hidden="true">🤳</span> {{ t('camera.fallback') }}
          <input type="file" accept="image/*" capture="environment" @change="handleFallbackFile" />
        </label>
      </div>

      <div v-else class="overlay">
        <button type="button" class="round-btn" :aria-label="t('camera.switch')" @click="switchCamera">
          🔄
        </button>
        <button
          v-if="torchSupported"
          type="button"
          class="round-btn"
          :aria-label="t(torchOn ? 'camera.torchOff' : 'camera.torchOn')"
          @click="toggleTorch"
        >
          🔦
        </button>
        <button type="button" class="round-btn" :aria-label="t('camera.close')" @click="stopCamera">
          ✖️
        </button>
      </div>

      <img
        v-if="capturedDataUrl"
        :src="capturedDataUrl"
        :alt="t('camera.alt')"
        class="captured-img"
      />
    </div>

    <div class="filters">
      <button
        v-for="f in FILTERS"
        :key="f.id"
        type="button"
        class="btn tile"
        :class="{ 'btn-secondary': filterMode === f.id }"
        @click="selectFilter(f.id)"
      >
        <span class="ico" aria-hidden="true">{{ f.icon }}</span> {{ t(f.label) }}
      </button>
      <button type="button" class="btn btn-primary tile" :disabled="!stream" @click="takePhoto">
        <span class="ico" aria-hidden="true">📸</span> {{ t('camera.shoot') }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.fallback-btn {
  position: relative;
  overflow: hidden;
}

.fallback-btn input {
  position: absolute;
  inset: 0;
  width: 100%;
  opacity: 0;
  cursor: pointer;
}

.stage {
  position: relative;
  flex: 1;
  min-height: 120px;
  background: #18181b;
  border: 3px solid var(--line);
  border-radius: 24px;
  overflow: hidden;
}

.video-feed {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.start,
.overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 12px;
}

.overlay {
  bottom: auto;
  justify-content: flex-end;
  padding: 8px;
}

.captured-img {
  position: absolute;
  left: 8px;
  bottom: 8px;
  width: 100px;
  height: 100px;
  background: #fff;
  border: 3px solid #fff;
  border-radius: 14px;
}

.filters {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.filters .btn.tile {
  min-width: 0;
  min-height: 80px;
  padding: 4px;
  font-size: 0.95rem;
}

@media (max-height: 700px) {
  .stage {
    min-height: 80px;
  }

  .filters .btn.tile {
    min-height: 60px;
    font-size: 0.8rem;
  }
}
</style>