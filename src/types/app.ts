export type SceneId =
  | 'intro'
  | 'loading'
  | 'world'
  | 'envelope'
  | 'editor'
  | 'lantern'
  | 'countdown'
  | 'finale'

export const SCENE_ORDER: SceneId[] = [
  'intro',
  'loading',
  'world',
  'envelope',
  'editor',
  'lantern',
  'countdown',
  'finale',
]

export type HandwritingFont = 'Caveat' | 'Dancing Script' | 'Cormorant Garamond'

export type StickerCategory = 'hearts' | 'stars' | 'flowers' | 'doodles'

export interface ScrapbookItem {
  id: string
  kind: 'photo' | 'sticker'
  x: number
  y: number
  scale: number
  rotation: number
  zIndex: number
  src?: string
  caption?: string
  stickerId?: string
  category?: StickerCategory
}

export interface LetterDraft {
  message: string
  font: HandwritingFont
  signature: string
  signatureDrawing?: string
  date: string
  quote: string
  items: ScrapbookItem[]
  updatedAt: number
}
