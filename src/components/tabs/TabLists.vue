<script setup>
import { t } from '../../i18n'
import { computed, ref, watch } from 'vue'
import { useLabelStore } from '../../composables/useLabelStore'

const { state, setLayers, saveLists } = useLabelStore()

const selectedId = ref(state.savedLists[0]?.id || '')
const newItem = ref('')

const currentList = computed(
  () =>
    state.savedLists.find((l) => l.id === selectedId.value) ||
    state.savedLists[0]
)

function addItem() {
  const text = newItem.value.trim()
  if (!text || !currentList.value) return
  currentList.value.items.push(text)
  newItem.value = ''
  saveLists()
}

function removeItem(idx) {
  if (!currentList.value) return
  currentList.value.items.splice(idx, 1)
  saveLists()
}

function createNewList() {
  const id = `list-${Date.now()}`
  state.savedLists.unshift({
    id,
    title: t('lists.numbered', { n: state.savedLists.length + 1 }),
    items: [t('lists.item')],
  })
  selectedId.value = id
  saveLists()
}

function syncDraft() {
  if (!currentList.value) return
  const items = currentList.value.items
  const height = Math.max(220, 72 + items.length * 40)

  setLayers(
    [
      {
        type: 'checklist',
        title: currentList.value.title,
        items: [...items],
        x: 0,
        y: 8,
        width: 384,
        height,
      },
    ],
    'lists'
  )
}

watch(currentList, syncDraft, { deep: true, immediate: true })
</script>

<template>
  <section class="tab-panel" v-if="currentList">
    <div class="head-row">
      <h2>{{ t('lists.title') }}</h2>
      <button type="button" class="btn" @click="createNewList"><span class="ico" aria-hidden="true">➕</span> {{ t('lists.new') }}</button>
    </div>

    <div class="field">
      <label for="list-title">{{ t('lists.name') }}</label>
      <input
        id="list-title"
        v-model="currentList.title"
        type="text"
        maxlength="32"
        @change="saveLists"
      />
    </div>

    <div class="add-row">
      <input
        v-model="newItem"
        type="text"
        maxlength="36"
        :placeholder="t('lists.addHint')"
        @keydown.enter="addItem"
      />
      <button type="button" class="btn btn-secondary" @click="addItem">
        <span class="ico" aria-hidden="true">➕</span> {{ t('lists.add') }}
      </button>
    </div>

    <ul class="checklist">
      <li v-for="(item, idx) in currentList.items" :key="`${idx}-${item}`">
        <span class="box" aria-hidden="true"></span>
        <span class="item-text">{{ item }}</span>
        <button
          type="button"
          class="btn remove-btn"
          :aria-label="t('lists.remove')"
          @click="removeItem(idx)"
        >
          <span class="ico" aria-hidden="true">🗑️</span>
        </button>
      </li>
    </ul>

  </section>
</template>

<style scoped>
.tab-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.checklist {
  flex: 1;
  min-height: 80px;
  overflow: auto;
}

.head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-weight: 700;
}

.field input,
.add-row input {
  min-height: 48px;
  padding: 10px 14px;
  border: 2px solid var(--line);
  border-radius: 12px;
  font-size: 1rem;
  background: var(--surface);
}

.add-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.add-row input {
  flex: 1;
  min-width: 180px;
}

.checklist {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.checklist li {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 48px;
  padding: 8px 12px;
  background: var(--surface);
  border: 2px solid var(--line);
  border-radius: 12px;
}

.box {
  width: 24px;
  height: 24px;
  border: 3px solid var(--line);
  border-radius: 4px;
  flex-shrink: 0;
}

.item-text {
  flex: 1;
  font-weight: 700;
}

.remove-btn {
  min-width: 68px;
  padding: 4px 10px;
}

@media (max-height: 700px) {
  .field label,
  .tab-panel h2 {
    display: none;
  }

  .checklist li {
    min-height: 48px;
    padding: 4px 10px;
  }

  .remove-btn {
    min-height: 44px;
  }
}

@media (orientation: landscape) and (max-height: 500px) {
  .tab-panel {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: auto auto auto 1fr;
    column-gap: 10px;
  }

  .tab-panel > * {
    grid-column: 1;
  }

  .checklist {
    grid-column: 2;
    grid-row: 1 / -1;
  }
}
</style>