import { create } from 'zustand'
import { APP_CONFIG } from '../config'
import { audioManager } from '../audio/audioManager'
import {
  SCENE_ORDER,
  type HandwritingFont,
  type LetterDraft,
  type SceneId,
  type ScrapbookItem,
} from '../types/app'

const createDefaultDraft = (): LetterDraft => ({
  message: APP_CONFIG.editor.defaultMessage,
  font: 'Caveat',
  signature: APP_CONFIG.senderName,
  signatureDrawing: '',
  date: APP_CONFIG.editor.defaultDate,
  quote: APP_CONFIG.editor.defaultQuote,
  items: [],
  updatedAt: Date.now(),
})

const parseSceneFromQuery = (): SceneId => {
  if (typeof window === 'undefined') return 'loading'
  const param = new URLSearchParams(window.location.search).get('scene')
  if (param && SCENE_ORDER.includes(param as SceneId)) {
    return param as SceneId
  }
  return 'loading'
}

const getInitialReducedMotion = (): boolean => {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const getInitialQuality = (): 'high' | 'low' => {
  if (typeof window === 'undefined') return 'high'
  const mobile = window.innerWidth < 768
  const cores = navigator.hardwareConcurrency || 4
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory || 8
  if (mobile || cores <= 4 || mem <= 4) return 'low'
  return 'high'
}

interface AppState {
  scene: SceneId
  audioUnlocked: boolean
  muted: boolean
  volume: number
  quality: 'high' | 'low'
  reducedMotion: boolean
  tabHidden: boolean
  draft: LetterDraft
  history: LetterDraft[]
  draftHydrated: boolean
  setScene: (scene: SceneId) => void
  unlockAudio: () => Promise<void>
  toggleMute: () => void
  setVolume: (volume: number) => void
  setQuality: (quality: 'high' | 'low') => void
  setReducedMotion: (reduced: boolean) => void
  setTabHidden: (hidden: boolean) => void
  hydrateDraft: (draft: LetterDraft) => void
  markDraftHydrated: () => void
  updateDraftField: (
    patch: Partial<
      Pick<
        LetterDraft,
        'message' | 'font' | 'signature' | 'signatureDrawing' | 'date' | 'quote'
      >
    >,
    recordHistory?: boolean
  ) => void
  setFont: (font: HandwritingFont) => void
  addItem: (item: ScrapbookItem) => void
  updateItem: (id: string, patch: Partial<ScrapbookItem>, recordHistory?: boolean) => void
  commitSnapshot: () => void
  removeItem: (id: string) => void
  reorderItem: (id: string, direction: 'up' | 'down' | 'top' | 'bottom') => void
  undo: () => void
  resetDraft: () => void
}

const cloneDraft = (draft: LetterDraft): LetterDraft => ({
  ...draft,
  items: draft.items.map((item) => ({ ...item })),
})

const pushHistory = (history: LetterDraft[], current: LetterDraft): LetterDraft[] => {
  const next = [...history, cloneDraft(current)]
  return next.slice(-25)
}

export const useAppStore = create<AppState>((set, get) => ({
  scene: parseSceneFromQuery(),
  audioUnlocked: false,
  muted: false,
  volume: 0.72,
  quality: getInitialQuality(),
  reducedMotion: getInitialReducedMotion(),
  tabHidden: typeof document !== 'undefined' ? document.hidden : false,
  draft: createDefaultDraft(),
  history: [],
  draftHydrated: false,

  setScene: (scene) => {
    audioManager.setSceneMix(scene)
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      url.searchParams.set('scene', scene)
      window.history.replaceState(null, '', url.toString())
      window.scrollTo(0, 0)
    }
    set({ scene })
  },

  unlockAudio: async () => {
    await audioManager.unlock()
    audioManager.setSceneMix(get().scene)
    set({ audioUnlocked: true })
  },

  toggleMute: () => {
    const nextMuted = !get().muted
    audioManager.setMuted(nextMuted)
    set({ muted: nextMuted })
  },

  setVolume: (volume) => {
    const clamped = Math.max(0, Math.min(1, volume))
    audioManager.setVolume(clamped)
    if (clamped > 0 && get().muted) {
      audioManager.setMuted(false)
      set({ volume: clamped, muted: false })
      return
    }
    set({ volume: clamped })
  },

  setQuality: (quality) => set({ quality }),

  setReducedMotion: (reducedMotion) => set({ reducedMotion }),

  setTabHidden: (tabHidden) => {
    audioManager.setTabHidden(tabHidden)
    set({ tabHidden })
  },

  hydrateDraft: (draft) =>
    set({
      draft: cloneDraft(draft),
      history: [],
      draftHydrated: true,
    }),

  markDraftHydrated: () => set({ draftHydrated: true }),

  updateDraftField: (patch, recordHistory = false) =>
    set((state) => ({
      history: recordHistory ? pushHistory(state.history, state.draft) : state.history,
      draft: {
        ...state.draft,
        ...patch,
        updatedAt: Date.now(),
      },
    })),

  setFont: (font) =>
    set((state) => ({
      history: pushHistory(state.history, state.draft),
      draft: {
        ...state.draft,
        font,
        updatedAt: Date.now(),
      },
    })),

  addItem: (item) =>
    set((state) => ({
      history: pushHistory(state.history, state.draft),
      draft: {
        ...state.draft,
        items: [...state.draft.items, item],
        updatedAt: Date.now(),
      },
    })),

  updateItem: (id, patch, recordHistory = false) =>
    set((state) => ({
      history: recordHistory ? pushHistory(state.history, state.draft) : state.history,
      draft: {
        ...state.draft,
        items: state.draft.items.map((item) =>
          item.id === id ? { ...item, ...patch } : item
        ),
        updatedAt: Date.now(),
      },
    })),

  commitSnapshot: () =>
    set((state) => ({
      history: pushHistory(state.history, state.draft),
    })),

  removeItem: (id) =>
    set((state) => ({
      history: pushHistory(state.history, state.draft),
      draft: {
        ...state.draft,
        items: state.draft.items.filter((item) => item.id !== id),
        updatedAt: Date.now(),
      },
    })),

  reorderItem: (id, direction) =>
    set((state) => {
      const sorted = [...state.draft.items].sort((a, b) => a.zIndex - b.zIndex)
      const index = sorted.findIndex((item) => item.id === id)
      if (index === -1) return state
      const targetIndex =
        direction === 'up'
          ? Math.min(sorted.length - 1, index + 1)
          : direction === 'down'
          ? Math.max(0, index - 1)
          : direction === 'top'
          ? sorted.length - 1
          : 0
      if (targetIndex === index) return state
      const [moved] = sorted.splice(index, 1)
      sorted.splice(targetIndex, 0, moved)
      const normalized = sorted.map((item, idx) => ({ ...item, zIndex: idx + 1 }))
      return {
        history: pushHistory(state.history, state.draft),
        draft: {
          ...state.draft,
          items: normalized,
          updatedAt: Date.now(),
        },
      }
    }),

  undo: () =>
    set((state) => {
      if (state.history.length === 0) return state
      const previous = state.history[state.history.length - 1]
      return {
        draft: { ...cloneDraft(previous), updatedAt: Date.now() },
        history: state.history.slice(0, -1),
      }
    }),

  resetDraft: () =>
    set((state) => ({
      history: pushHistory(state.history, state.draft),
      draft: createDefaultDraft(),
    })),
}))
