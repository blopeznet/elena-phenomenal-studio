<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { t } from '../../i18n'
import ColorPalette from '../ColorPalette.vue'
import TextStyleButtons from '../TextStyleButtons.vue'
import { useLabelStore } from '../../composables/useLabelStore'

const WIDTH = 384
const HEIGHT = 480
const TOOLS = [
  { id: 'brush', icon: '🖌️' },
  { id: 'eraser', icon: '🧽' },
  { id: 'rect', icon: '🟪' },
  { id: 'circle', icon: '🟣' },
]
const EMOJIS = ['⭐', '❤️', '🌈', '🦄', '🐱', '🦋', '🌸', '👑', '🎀', '✨', '🍭', '🎉']

const { state, setLayers, setPrintProfile, snapshotDrawing, undoDrawing } =
  useLabelStore()

const canvasRef = ref(null)
const stageRef = ref(null)
const tool = ref('brush')
const color = ref('#111827')
const brushSize = ref(10)
const stampText = ref('')
const textStyle = ref({ bold: true, italic: false, underline: false })
const menu = ref('') // '' | 'tools' | 'colors' | 'stickers'
const selectedId = ref('')

const toolIcon = computed(() => TOOLS.find((item) => item.id === tool.value).icon)

let drawing = false
let ready = false
let startX = 0
let startY = 0
let snapshotBeforeShape = null
let paintedSrc = null // última imagen generada aquí: no hace falta repintarla
let drag = null

const getCtx = () => canvasRef.value?.getContext('2d') || null

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

// Vuelve a pintar el lienzo desde el dibujo guardado (al abrir o al deshacer)
async function paint() {
  const layers = state.drawing.paint
  if (ready && layers.length === 1 && layers[0].src === paintedSrc) return
  ready = false
  const images = await Promise.all(layers.map((l) => loadImage(l.src).catch(() => null)))
  const ctx = getCtx()
  if (!ctx || layers !== state.drawing.paint) return
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  images.forEach((img, i) => {
    const l = layers[i]
    if (img) ctx.drawImage(img, l.x, l.y, l.width, l.height)
  })
  paintedSrc = layers[0]?.src ?? null
  ready = true
}

function savePaint() {
  paintedSrc = canvasRef.value.toDataURL('image/png')
  state.drawing.paint = [
    { type: 'drawing', src: paintedSrc, x: 0, y: 0, width: WIDTH, height: HEIGHT },
  ]
}

// Lo que se ve es lo que se imprime
function syncDraft() {
  setPrintProfile({ mode: 'threshold' })
  setLayers(
    [
      ...state.drawing.paint,
      ...state.drawing.stickers.map((s) => ({
        type: s.kind || 'emoji',
        text: s.text,
        color: '#000000',
        fontSize: s.size,
        bold: s.bold,
        italic: s.italic,
        underline: s.underline,
        x: s.x - s.size / 2,
        y: s.y - s.size / 2,
        width: s.size,
        height: s.size,
      })),
    ],
    'canvas',
    HEIGHT
  )
}

function pointerPos(event) {
  const canvas = canvasRef.value
  const rect = canvas.getBoundingClientRect()
  return {
    x: ((event.clientX - rect.left) * WIDTH) / rect.width,
    y: ((event.clientY - rect.top) * HEIGHT) / rect.height,
  }
}

function onPointerDown(event) {
  const ctx = getCtx()
  if (menu.value || selectedId.value) {
    // El primer toque solo cierra el menú o suelta la pegatina
    menu.value = ''
    selectedId.value = ''
    return
  }
  if (!ctx || !ready) return

  canvasRef.value.setPointerCapture(event.pointerId)
  snapshotDrawing()
  drawing = true

  const pos = pointerPos(event)
  startX = pos.x
  startY = pos.y
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  if (tool.value === 'brush' || tool.value === 'eraser') {
    ctx.lineWidth = brushSize.value
    ctx.strokeStyle = tool.value === 'eraser' ? '#ffffff' : color.value
    ctx.beginPath()
    ctx.moveTo(pos.x, pos.y)
    ctx.lineTo(pos.x + 0.1, pos.y)
    ctx.stroke()
  } else {
    snapshotBeforeShape = ctx.getImageData(0, 0, WIDTH, HEIGHT)
  }
}

function onPointerMove(event) {
  const ctx = getCtx()
  if (!drawing || !ctx) return
  const pos = pointerPos(event)

  if (tool.value === 'brush' || tool.value === 'eraser') {
    ctx.lineTo(pos.x, pos.y)
    ctx.stroke()
    return
  }

  ctx.putImageData(snapshotBeforeShape, 0, 0)
  ctx.lineWidth = Math.max(3, brushSize.value / 2)
  ctx.strokeStyle = color.value
  ctx.beginPath()
  if (tool.value === 'rect') {
    ctx.rect(startX, startY, pos.x - startX, pos.y - startY)
  } else {
    ctx.ellipse(
      (startX + pos.x) / 2,
      (startY + pos.y) / 2,
      Math.abs(pos.x - startX) / 2,
      Math.abs(pos.y - startY) / 2,
      0,
      0,
      Math.PI * 2
    )
  }
  ctx.stroke()
}

function onPointerUp() {
  if (!drawing) return
  drawing = false
  snapshotBeforeShape = null
  savePaint()
}

function addSticker(text, size = 72, textColor = '#000000', kind = 'emoji', style = {}) {
  snapshotDrawing()
  const n = state.drawing.stickers.length % 5
  const id = `st-${Date.now()}`
  state.drawing.stickers.push({
    id,
    text,
    size,
    kind,
    ...style,
    color: textColor,
    x: WIDTH / 2 + (n - 2) * 36,
    y: HEIGHT / 2 + (n - 2) * 36,
  })
  selectedId.value = id
  menu.value = ''
}

function addText() {
  const clean = stampText.value.trim()
  if (!clean) return
  addSticker(clean, 40, color.value, 'text', textStyle.value)
  stampText.value = ''
}

function grabSticker(event, sticker) {
  menu.value = ''
  selectedId.value = sticker.id
  event.currentTarget.setPointerCapture(event.pointerId)
  const pos = pointerPos(event)
  drag = { sticker, dx: sticker.x - pos.x, dy: sticker.y - pos.y, moved: false }
}

function dragSticker(event) {
  if (!drag) return
  if (!drag.moved) snapshotDrawing()
  drag.moved = true
  const pos = pointerPos(event)
  drag.sticker.x = Math.min(WIDTH, Math.max(0, pos.x + drag.dx))
  drag.sticker.y = Math.min(HEIGHT, Math.max(0, pos.y + drag.dy))
}

function dropSticker() {
  drag = null
}

function resizeSticker(factor) {
  const sticker = state.drawing.stickers.find((s) => s.id === selectedId.value)
  if (!sticker) return
  snapshotDrawing()
  sticker.size = Math.round(Math.min(220, Math.max(28, sticker.size * factor)))
}

function removeSticker() {
  snapshotDrawing()
  state.drawing.stickers = state.drawing.stickers.filter((s) => s.id !== selectedId.value)
  selectedId.value = ''
}

function undo() {
  selectedId.value = ''
  undoDrawing()
}

function clearAll() {
  snapshotDrawing()
  state.drawing.paint = []
  state.drawing.stickers = []
  selectedId.value = ''
}

function toggleMenu(name) {
  selectedId.value = ''
  menu.value = menu.value === name ? '' : name
}

function pickTool(id) {
  tool.value = id
  menu.value = ''
}

function pickColor(value) {
  color.value = value
  if (tool.value === 'eraser') tool.value = 'brush'
  menu.value = ''
}

watch(() => state.drawing, syncDraft, { deep: true })
watch(() => state.drawing.paint, paint)

onMounted(() => {
  syncDraft()
  paint()
})
</script>

<template>
  <section class="tab-panel draw">
    <h2>{{ t('canvas.title') }}</h2>

    <Teleport defer to="#top-actions">
      <button
        type="button"
        class="round-btn"
        :aria-label="t('undo')"
        :disabled="!state.history.length"
        @click="undo"
      >
        ↩️
      </button>
      <button type="button" class="round-btn" :aria-label="t('tool.clear')" @click="clearAll">
        🗑️
      </button>
    </Teleport>

    <div class="canvas-wrap">
      <div ref="stageRef" class="stage">
        <canvas
          ref="canvasRef"
          :width="WIDTH"
          :height="HEIGHT"
          class="draw-canvas"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="onPointerUp"
        />
        <span
          v-for="s in state.drawing.stickers"
          :key="s.id"
          class="sticker"
          :class="{ selected: s.id === selectedId }"
          :style="{
            left: `${(s.x / WIDTH) * 100}%`,
            top: `${(s.y / HEIGHT) * 100}%`,
            fontSize: `${(s.size / WIDTH) * 100}cqw`,
            color: s.color,
            fontWeight: s.bold === false ? 400 : 700,
            fontStyle: s.italic ? 'italic' : 'normal',
            textDecoration: s.underline ? 'underline' : 'none',
          }"
          @pointerdown.stop="grabSticker($event, s)"
          @pointermove="dragSticker"
          @pointerup="dropSticker"
          @pointercancel="dropSticker"
          >{{ s.text }}</span
        >
      </div>
    </div>

    <div class="dock">
      <div v-if="selectedId" class="popover sticker-actions">
        <button type="button" class="btn tile" @click="resizeSticker(1.25)">
          <span class="ico" aria-hidden="true">➕</span> {{ t('size.big') }}
        </button>
        <button type="button" class="btn tile" @click="resizeSticker(0.8)">
          <span class="ico" aria-hidden="true">➖</span> {{ t('size.small') }}
        </button>
        <button type="button" class="btn tile" @click="removeSticker">
          <span class="ico" aria-hidden="true">🗑️</span> {{ t('sticker.remove') }}
        </button>
      </div>

      <div v-else-if="menu" class="popover">
        <div v-if="menu === 'tools'" class="tool-grid">
          <button
            v-for="item in TOOLS"
            :key="item.id"
            type="button"
            class="btn tile"
            :class="{ 'btn-secondary': tool === item.id }"
            @click="pickTool(item.id)"
          >
            <span class="ico" aria-hidden="true">{{ item.icon }}</span>
            {{ t(`tool.${item.id}`) }}
          </button>
          <ColorPalette v-model:modelSize="brushSize" section="sizes" />
        </div>

        <ColorPalette
          v-else-if="menu === 'colors'"
          :model-color="color"
          section="colors"
          @update:model-color="pickColor"
        />

        <template v-else>
          <div class="sticker-grid">
            <button
              v-for="emoji in EMOJIS"
              :key="emoji"
              type="button"
              class="btn emoji-btn"
              @click="addSticker(emoji)"
            >
              {{ emoji }}
            </button>
          </div>
          <div class="text-row">
            <input
              v-model="stampText"
              type="text"
              maxlength="24"
              :placeholder="t('canvas.textHint')"
              @keydown.enter="addText"
            />
            <button type="button" class="btn" :aria-label="t('canvas.addText')" @click="addText">
              🔤
            </button>
          </div>
          <TextStyleButtons v-model="textStyle" class="style-row" />
        </template>
      </div>

      <button
        type="button"
        class="dock-btn"
        :aria-expanded="menu === 'tools'"
        @click="toggleMenu('tools')"
      >
        <span aria-hidden="true">{{ toolIcon }}</span>
        {{ t('panel.tools') }} ▾
      </button>
      <button
        type="button"
        class="dock-btn"
        :aria-expanded="menu === 'colors'"
        @click="toggleMenu('colors')"
      >
        <span class="color-dot" :style="{ background: color }" aria-hidden="true" />
        {{ t('panel.colors') }} ▾
      </button>
      <button
        type="button"
        class="dock-btn"
        :aria-expanded="menu === 'stickers'"
        @click="toggleMenu('stickers')"
      >
        <span aria-hidden="true">⭐</span>
        {{ t('panel.stickers') }} ▾
      </button>
    </div>
  </section>
</template>

<style scoped>
.draw {
  overflow: hidden;
}

.canvas-wrap {
  flex: 1;
  min-height: 0;
  container-type: size;
  display: grid;
  place-items: center;
}

.stage {
  position: relative;
  width: min(100cqw - 8px, (100cqh - 8px) * 0.8);
  aspect-ratio: 4 / 5;
  container-type: inline-size;
  overflow: hidden;
  border-radius: 18px;
  box-shadow: 0 0 0 4px var(--line);
}

.draw-canvas {
  display: block;
  width: 100%;
  height: 100%;
  background: #ffffff;
  touch-action: none;
}

.sticker {
  position: absolute;
  transform: translate(-50%, -50%);
  font-family: system-ui, sans-serif;
  font-weight: 700;
  line-height: 1.1;
  white-space: nowrap;
  cursor: grab;
  user-select: none;
  touch-action: none;
}

.sticker.selected {
  outline: 3px dashed var(--accent);
  border-radius: 10px;
}

.dock {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.dock-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 72px;
  border: 0;
  border-radius: 24px;
  background: #ffffff;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
}

.dock-btn[aria-expanded='true'] {
  background: #f3e8ff;
  box-shadow: inset 0 0 0 4px var(--accent-2);
}

.dock-btn > span:first-child {
  font-size: 2rem;
  line-height: 1.2;
}

.dock-btn .color-dot {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 3px solid var(--line);
}

.popover {
  position: absolute;
  z-index: 5;
  left: 0;
  right: 0;
  bottom: calc(100% + 8px);
  max-height: 60vh;
  overflow: auto;
  padding: 12px;
  background: #ffffff;
  border: 4px solid var(--line);
  border-radius: 28px;
  box-shadow: 0 8px 30px rgba(59, 29, 96, 0.3);
}

.tool-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.sticker-actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.popover :deep(.btn.tile),
.popover .btn.tile {
  min-width: 0;
  min-height: 76px;
  padding: 4px;
  font-size: 0.8rem;
  border-radius: 22px;
}

.sticker-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 6px;
}

.emoji-btn {
  min-width: 0;
  padding: 0;
  font-size: 2rem;
}

.text-row {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.style-row {
  margin-top: 8px;
}

.text-row input {
  flex: 1;
  min-width: 0;
}

@media (orientation: landscape) and (min-width: 640px) {
  .draw {
    flex-direction: row;
  }

  .canvas-wrap {
    height: 100%;
  }

  .dock {
    grid-template-columns: 110px;
    align-content: center;
  }

  .popover {
    left: auto;
    right: calc(100% + 8px);
    bottom: 0;
    width: min(440px, 60vw);
    max-height: 100%;
  }
}
</style>
