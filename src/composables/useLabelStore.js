import { reactive, watch } from 'vue'
import { t } from '../i18n'
import {
  createDebouncedWriter,
  readLocalJson,
  writeLocalJson,
} from '../utils/storage'

const KEYS = {
  draft: 'eps_draft_v1',
  templates: 'eps_templates_v1',
  lists: 'eps_lists_v1',
  drawing: 'eps_drawing_v1',
}

function makeDefaultDraft() {
  return {
    id: `draft-${Date.now()}`,
    sourceTab: 'qr',
    widthPx: 384,
    layers: [],
    printProfile: {
      threshold: 180,
      mode: 'threshold', // 'threshold' | 'dither' | 'lineart'
      feedLines: 4,
    },
  }
}

const state = reactive({
  activeTab: 'canvas',
  drawing: readLocalJson(KEYS.drawing, { paint: [], stickers: [] }),
  history: [], // estados anteriores del dibujo (no se guarda)
  bleStatus: 'disconnected', // 'disconnected' | 'connecting' | 'connected'
  deviceName: '',
  queue: [],
  lastError: '',
  draft: readLocalJson(KEYS.draft, makeDefaultDraft()),
  savedTemplates: readLocalJson(KEYS.templates, []),
  savedLists: readLocalJson(KEYS.lists, [
    {
      id: 'list-default',
      title: t('lists.defaultTitle'),
      items: [t('lists.stickers'), t('lists.colors'), t('lists.snack')],
    },
  ]),
})

const saveDraftDebounced = createDebouncedWriter(350)

watch(
  () => state.draft,
  (val) => saveDraftDebounced(KEYS.draft, val),
  { deep: true }
)

const saveDrawingDebounced = createDebouncedWriter(350)

watch(
  () => state.drawing,
  (val) => saveDrawingDebounced(KEYS.drawing, val),
  { deep: true }
)

export function useLabelStore() {
  function snapshotDrawing() {
    state.history.push(JSON.stringify(state.drawing))
    if (state.history.length > 25) state.history.shift()
  }

  function undoDrawing() {
    const previous = state.history.pop()
    if (previous) state.drawing = JSON.parse(previous)
  }

  function setTab(tab) {
    state.activeTab = tab
    state.draft.sourceTab = tab
  }

  function setLayers(layers, sourceTab = state.activeTab, heightPx) {
    state.draft.sourceTab = sourceTab
    state.draft.heightPx = heightPx // sin valor: altura según las capas
    state.draft.layers = layers
  }

  function addLayer(layer) {
    state.draft.layers.push({
      x: 0,
      y: 0,
      scale: 1,
      rotation: 0,
      opacity: 1,
      ...layer,
    })
  }

  function clearDraft() {
    state.draft = makeDefaultDraft()
    state.draft.sourceTab = state.activeTab
  }

  function setPrintProfile(patch) {
    Object.assign(state.draft.printProfile, patch)
  }

  function enqueuePrintJob(job) {
    state.queue.push({
      id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      attempts: 0,
      status: 'pending',
      ...job,
    })
  }

  function saveCurrentAsTemplate(title) {
    state.savedTemplates.unshift({
      id: `tpl-${Date.now()}`,
      title: title || 'Mi etiqueta',
      draft: JSON.parse(JSON.stringify(state.draft)),
    })
    writeLocalJson(KEYS.templates, state.savedTemplates)
  }

  function saveLists() {
    writeLocalJson(KEYS.lists, state.savedLists)
  }

  return {
    state,
    snapshotDrawing,
    undoDrawing,
    setTab,
    setLayers,
    addLayer,
    clearDraft,
    setPrintProfile,
    enqueuePrintJob,
    saveCurrentAsTemplate,
    saveLists,
  }
}