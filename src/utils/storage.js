const DB_NAME = 'elena_phenomenal_db'
const DB_VERSION = 1
const ASSETS_STORE = 'assets'

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(ASSETS_STORE)) {
        db.createObjectStore(ASSETS_STORE, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function saveAssetBlob(id, blob) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ASSETS_STORE, 'readwrite')
    tx.objectStore(ASSETS_STORE).put({ id, blob, updatedAt: Date.now() })
    tx.oncomplete = () => resolve(id)
    tx.onerror = () => reject(tx.error)
  })
}

export async function getAssetBlob(id) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ASSETS_STORE, 'readonly')
    const req = tx.objectStore(ASSETS_STORE).get(id)
    req.onsuccess = () => resolve(req.result?.blob || null)
    req.onerror = () => reject(req.error)
  })
}

export function readLocalJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function writeLocalJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Evita romper la app si el almacenamiento está lleno
  }
}

export function createDebouncedWriter(delayMs = 350) {
  let timer = null
  return (key, value) => {
    clearTimeout(timer)
    timer = setTimeout(() => writeLocalJson(key, value), delayMs)
  }
}