import type { LetterDraft } from '../types/app'

const DB_NAME = 'new-year-2027-db'
const DB_VERSION = 1
const STORE_NAME = 'drafts'
const DRAFT_KEY = 'active-letter-draft'

const openDatabase = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'))
      return
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'))
  })

export const loadDraftFromDb = async (): Promise<LetterDraft | null> => {
  try {
    const db = await openDatabase()
    return await new Promise<LetterDraft | null>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const store = tx.objectStore(STORE_NAME)
      const req = store.get(DRAFT_KEY)
      req.onsuccess = () => {
        const result = req.result as LetterDraft | undefined
        resolve(result && typeof result.message === 'string' ? result : null)
      }
      req.onerror = () => resolve(null)
    })
  } catch {
    return null
  }
}

export const saveDraftToDb = async (draft: LetterDraft): Promise<void> => {
  try {
    const db = await openDatabase()
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      const store = tx.objectStore(STORE_NAME)
      store.put(draft, DRAFT_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    })
  } catch {
    return
  }
}
