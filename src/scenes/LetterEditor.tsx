import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent } from 'react'
import { APP_CONFIG } from '../config'
import { useAppStore } from '../store/useAppStore'
import type { HandwritingFont, StickerCategory } from '../types/app'
import { processUploadedPhoto } from '../utils/imageProcessor'
import { LetterSheet } from '../components/LetterSheet'
import { STICKER_CATALOG, StickerArt } from '../components/StickerArt'

type EditorTab = 'text' | 'photos' | 'stickers' | 'sign' | 'layers'

const FONT_OPTIONS: HandwritingFont[] = ['Caveat', 'Dancing Script', 'Cormorant Garamond']
const STICKER_CATEGORIES: StickerCategory[] = ['hearts', 'stars', 'flowers', 'doodles']

export function LetterEditor() {
  const draft = useAppStore((s) => s.draft)
  const history = useAppStore((s) => s.history)
  const setScene = useAppStore((s) => s.setScene)
  const updateDraftField = useAppStore((s) => s.updateDraftField)
  const setFont = useAppStore((s) => s.setFont)
  const addItem = useAppStore((s) => s.addItem)
  const updateItem = useAppStore((s) => s.updateItem)
  const commitSnapshot = useAppStore((s) => s.commitSnapshot)
  const removeItem = useAppStore((s) => s.removeItem)
  const reorderItem = useAppStore((s) => s.reorderItem)
  const undo = useAppStore((s) => s.undo)

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 960 : false
  )
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440
  )
  const [viewportHeight, setViewportHeight] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight : 900
  )
  const [activeTab, setActiveTab] = useState<EditorTab>('text')
  const [stickerCat, setStickerCat] = useState<StickerCategory>('hearts')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [processingPhoto, setProcessingPhoto] = useState(false)

  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingSigRef = useRef(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    const onResize = () => {
      setViewportWidth(window.innerWidth)
      setViewportHeight(window.innerHeight)
      setIsMobile(window.innerWidth < 960)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA'
      if (!typing && selectedId && (e.key === 'Delete' || e.key === 'Backspace')) {
        e.preventDefault()
        removeItem(selectedId)
        setSelectedId(null)
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) {
        e.preventDefault()
        undo()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [removeItem, selectedId, undo])

  useEffect(() => {
    if (activeTab !== 'sign') return
    const canvas = sigCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (!draft.signatureDrawing) return
    const img = new Image()
    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    }
    img.src = draft.signatureDrawing
  }, [activeTab, draft.signatureDrawing])

  const maxSheetW = isMobile ? viewportWidth - 28 : Math.min(580, viewportWidth - 420)
  const maxSheetH = isMobile ? viewportHeight * 0.46 : viewportHeight - 108
  const sheetScale = Math.min(maxSheetW / 580, maxSheetH / 740, 1)

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploadError(null)
    setProcessingPhoto(true)
    try {
      const processed = await processUploadedPhoto(file)
      const nextZ = draft.items.reduce((acc, item) => Math.max(acc, item.zIndex), 0) + 1
      const id = `photo-${Date.now()}`
      addItem({
        id,
        kind: 'photo',
        x: 68 + ((draft.items.length * 7) % 14),
        y: 36 + ((draft.items.length * 9) % 24),
        scale: 0.9,
        rotation: draft.items.length % 2 === 0 ? -5 : 6,
        zIndex: nextZ,
        src: processed.dataUrl,
      })
      setSelectedId(id)
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload photo.')
    } finally {
      setProcessingPhoto(false)
    }
  }

  const handleAddSticker = (stickerId: string, category: StickerCategory) => {
    const nextZ = draft.items.reduce((acc, item) => Math.max(acc, item.zIndex), 0) + 1
    const id = `sticker-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    addItem({
      id,
      kind: 'sticker',
      x: 50 + ((draft.items.length * 9) % 26) - 13,
      y: 44 + ((draft.items.length * 11) % 24) - 12,
      scale: 0.95,
      rotation: ((draft.items.length * 11) % 24) - 12,
      zIndex: nextZ,
      stickerId,
      category,
    })
    setSelectedId(id)
  }

  const startSigStroke = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drawingSigRef.current = true
    const rect = canvas.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height
    ctx.strokeStyle = '#9E3B32'
    ctx.lineWidth = 2.6
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  const moveSigStroke = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingSigRef.current) return
    const canvas = sigCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height
    ctx.lineTo(x, y)
    ctx.stroke()
  }

  const endSigStroke = () => {
    if (!drawingSigRef.current) return
    drawingSigRef.current = false
    const canvas = sigCanvasRef.current
    if (!canvas) return
    updateDraftField({ signatureDrawing: canvas.toDataURL('image/png') }, true)
  }

  const clearSignatureDrawing = () => {
    const canvas = sigCanvasRef.current
    if (canvas) {
      const ctx = canvas.getContext('2d')
      ctx?.clearRect(0, 0, canvas.width, canvas.height)
    }
    updateDraftField({ signatureDrawing: '' }, true)
  }

  const selectedItem = draft.items.find((i) => i.id === selectedId) ?? null
  const orderedLayers = [...draft.items].sort((a, b) => b.zIndex - a.zIndex)

  return (
    <main
      className="scene-shell"
      data-scene="editor"
      style={{
        height: '100vh',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        background:
          'radial-gradient(circle at 50% 35%, rgba(11, 16, 38, 0.92) 0%, #05060a 80%)',
      }}
    >
      <section
        aria-label="Letter scrapbook canvas"
        style={{
          flex: isMobile ? '0 0 auto' : 1,
          display: 'grid',
          placeItems: 'center',
          padding: isMobile ? '48px 12px 10px' : '24px 32px',
          position: 'relative',
          touchAction: 'none',
        }}
      >
        <div
          style={{
            width: 580 * sheetScale,
            height: 740 * sheetScale,
            position: 'relative',
          }}
        >
          <div
            style={{
              width: 580,
              height: 740,
              transform: `scale(${sheetScale})`,
              transformOrigin: 'top left',
            }}
          >
            <LetterSheet
              draft={draft}
              editable
              selectedId={selectedId}
              onSelectItem={setSelectedId}
              onUpdateItem={(id, patch) => updateItem(id, patch, false)}
              onStartTransform={commitSnapshot}
            />
          </div>
        </div>

        {selectedItem && (
          <div
            role="toolbar"
            aria-label="Selected item actions"
            style={{
              position: 'absolute',
              bottom: isMobile ? 8 : 18,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 25,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 8px',
              backgroundColor: 'rgba(5, 6, 10, 0.92)',
              border: '1px solid var(--color-gold-hairline)',
              borderRadius: 'var(--radius-sm)',
            }}
          >
            <button
              type="button"
              className="hud-icon-btn"
              onClick={() => reorderItem(selectedItem.id, 'up')}
            >
              ↑ Layer
            </button>
            <button
              type="button"
              className="hud-icon-btn"
              onClick={() => reorderItem(selectedItem.id, 'down')}
            >
              ↓ Layer
            </button>
            <button
              type="button"
              className="hud-icon-btn"
              onClick={() => {
                removeItem(selectedItem.id)
                setSelectedId(null)
              }}
              style={{ color: '#F5E9D3', backgroundColor: 'var(--color-wax)' }}
            >
              Delete
            </button>
          </div>
        )}
      </section>

      <aside
        aria-label="Letter tools"
        style={{
          width: isMobile ? '100%' : 370,
          flex: isMobile ? '1 1 auto' : '0 0 370px',
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: 'rgba(11, 16, 38, 0.94)',
          borderLeft: isMobile ? 'none' : '1px solid var(--color-gold-soft)',
          borderTop: isMobile ? '1px solid var(--color-gold-soft)' : 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: isMobile ? '8px 12px' : '14px 18px',
            borderBottom: '1px solid var(--color-gold-soft)',
          }}
        >
          <h1
            style={{
              margin: 0,
              fontSize: isMobile ? '1.1rem' : '1.35rem',
              fontWeight: 500,
              color: 'var(--color-gold)',
            }}
          >
            {APP_CONFIG.editor.heading}
          </h1>
          <button
            type="button"
            onClick={undo}
            disabled={history.length === 0}
            className="hud-icon-btn"
            style={{
              border: '1px solid var(--color-gold-soft)',
              opacity: history.length === 0 ? 0.4 : 1,
            }}
          >
            Undo
          </button>
        </div>

        <nav
          aria-label="Editor sections"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            borderBottom: '1px solid var(--color-gold-soft)',
          }}
        >
          {(['text', 'photos', 'stickers', 'sign', 'layers'] as EditorTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '9px 4px',
                border: 'none',
                borderBottom:
                  activeTab === tab ? '2px solid var(--color-gold)' : '2px solid transparent',
                backgroundColor:
                  activeTab === tab ? 'rgba(232, 201, 138, 0.1)' : 'transparent',
                color: activeTab === tab ? 'var(--color-gold)' : 'var(--color-cream-muted)',
                fontFamily: 'var(--font-system)',
                fontSize: '0.74rem',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}
            >
              {tab}
            </button>
          ))}
        </nav>

        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            padding: isMobile ? '12px 14px' : '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {activeTab === 'text' && (
            <>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: '0.82rem', letterSpacing: '0.12em', color: 'var(--color-gold)' }}>
                  MESSAGE
                </span>
                <textarea
                  rows={5}
                  value={draft.message}
                  onFocus={commitSnapshot}
                  onChange={(e) => updateDraftField({ message: e.target.value })}
                  style={{
                    width: '100%',
                    padding: 10,
                    backgroundColor: 'rgba(5, 6, 10, 0.72)',
                    border: '1px solid var(--color-gold-soft)',
                    borderRadius: 'var(--radius-sm)',
                    fontFamily: 'var(--font-system)',
                    fontSize: '0.92rem',
                    lineHeight: 1.45,
                    resize: 'vertical',
                  }}
                />
              </label>

              <div>
                <p style={{ margin: '0 0 8px', fontSize: '0.82rem', letterSpacing: '0.12em', color: 'var(--color-gold)' }}>
                  HANDWRITING FONT
                </p>
                <div style={{ display: 'grid', gap: 6 }}>
                  {FONT_OPTIONS.map((font) => (
                    <button
                      key={font}
                      type="button"
                      onClick={() => setFont(font)}
                      style={{
                        padding: '8px 12px',
                        textAlign: 'left',
                        borderRadius: 'var(--radius-sm)',
                        border:
                          draft.font === font
                            ? '1px solid var(--color-gold)'
                            : '1px solid var(--color-gold-soft)',
                        backgroundColor:
                          draft.font === font ? 'rgba(232, 201, 138, 0.14)' : 'rgba(5, 6, 10, 0.5)',
                        fontFamily:
                          font === 'Dancing Script'
                            ? 'var(--font-hand-dancing)'
                            : font === 'Cormorant Garamond'
                            ? 'var(--font-display)'
                            : 'var(--font-hand-caveat)',
                        fontSize: '1.2rem',
                      }}
                    >
                      {font}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'photos' && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handlePhotoUpload(e)}
                className="sr-only"
              />
              <button
                type="button"
                className="btn-gold"
                disabled={processingPhoto}
                onClick={() => fileInputRef.current?.click()}
              >
                {processingPhoto ? 'Preparing Photo...' : 'Add Polaroid Photo'}
              </button>
              <p
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-system)',
                  fontSize: '0.8rem',
                  color: 'var(--color-cream-muted)',
                }}
              >
                Accepts JPG, PNG, or WebP up to 10 MB (auto-scaled to 1600px max).
              </p>
              {uploadError && (
                <p
                  role="alert"
                  style={{
                    margin: 0,
                    padding: '8px 10px',
                    backgroundColor: 'rgba(158, 59, 50, 0.25)',
                    border: '1px solid var(--color-wax)',
                    borderRadius: 'var(--radius-sm)',
                    fontFamily: 'var(--font-system)',
                    fontSize: '0.84rem',
                    color: 'var(--color-cream)',
                  }}
                >
                  {uploadError}
                </p>
              )}
            </>
          )}

          {activeTab === 'stickers' && (
            <>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {STICKER_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setStickerCat(cat)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 'var(--radius-sm)',
                      border:
                        stickerCat === cat
                          ? '1px solid var(--color-gold)'
                          : '1px solid var(--color-gold-soft)',
                      backgroundColor:
                        stickerCat === cat ? 'rgba(232, 201, 138, 0.14)' : 'transparent',
                      fontFamily: 'var(--font-system)',
                      fontSize: '0.76rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 8,
                }}
              >
                {STICKER_CATALOG.filter((s) => s.category === stickerCat).map((sticker) => (
                  <button
                    key={sticker.id}
                    type="button"
                    onClick={() => handleAddSticker(sticker.id, sticker.category)}
                    style={{
                      padding: '10px 6px',
                      backgroundColor: '#F5E9D3',
                      border: '1px solid rgba(107, 74, 53, 0.3)',
                      borderRadius: 'var(--radius-sm)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                      color: '#3A281E',
                    }}
                  >
                    <StickerArt stickerId={sticker.id} size={42} />
                    <span style={{ fontFamily: 'var(--font-system)', fontSize: '0.7rem' }}>
                      {sticker.label}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          {activeTab === 'sign' && (
            <>
              <label style={{ display: 'grid', gap: 5 }}>
                <span style={{ fontSize: '0.8rem', letterSpacing: '0.12em', color: 'var(--color-gold)' }}>
                  SIGNATURE NAME
                </span>
                <input
                  type="text"
                  value={draft.signature}
                  onFocus={commitSnapshot}
                  onChange={(e) => updateDraftField({ signature: e.target.value })}
                  style={{
                    padding: '8px 10px',
                    backgroundColor: 'rgba(5, 6, 10, 0.72)',
                    border: '1px solid var(--color-gold-soft)',
                    borderRadius: 'var(--radius-sm)',
                    fontFamily: 'var(--font-system)',
                    fontSize: '0.9rem',
                  }}
                />
              </label>

              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 6,
                  }}
                >
                  <span style={{ fontSize: '0.8rem', letterSpacing: '0.12em', color: 'var(--color-gold)' }}>
                    DRAW SIGNATURE
                  </span>
                  <button
                    type="button"
                    onClick={clearSignatureDrawing}
                    className="hud-icon-btn"
                    style={{ border: '1px solid var(--color-gold-soft)' }}
                  >
                    Clear Ink
                  </button>
                </div>
                <canvas
                  ref={sigCanvasRef}
                  width={320}
                  height={96}
                  onPointerDown={startSigStroke}
                  onPointerMove={moveSigStroke}
                  onPointerUp={endSigStroke}
                  onPointerCancel={endSigStroke}
                  style={{
                    width: '100%',
                    height: 92,
                    backgroundColor: '#F5E9D3',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid rgba(107, 74, 53, 0.4)',
                    touchAction: 'none',
                    cursor: 'crosshair',
                  }}
                />
              </div>

              <label style={{ display: 'grid', gap: 5 }}>
                <span style={{ fontSize: '0.8rem', letterSpacing: '0.12em', color: 'var(--color-gold)' }}>
                  DATE
                </span>
                <input
                  type="text"
                  value={draft.date}
                  onFocus={commitSnapshot}
                  onChange={(e) => updateDraftField({ date: e.target.value })}
                  style={{
                    padding: '8px 10px',
                    backgroundColor: 'rgba(5, 6, 10, 0.72)',
                    border: '1px solid var(--color-gold-soft)',
                    borderRadius: 'var(--radius-sm)',
                    fontFamily: 'var(--font-system)',
                    fontSize: '0.9rem',
                  }}
                />
              </label>

              <label style={{ display: 'grid', gap: 5 }}>
                <span style={{ fontSize: '0.8rem', letterSpacing: '0.12em', color: 'var(--color-gold)' }}>
                  QUOTE
                </span>
                <input
                  type="text"
                  value={draft.quote}
                  onFocus={commitSnapshot}
                  onChange={(e) => updateDraftField({ quote: e.target.value })}
                  style={{
                    padding: '8px 10px',
                    backgroundColor: 'rgba(5, 6, 10, 0.72)',
                    border: '1px solid var(--color-gold-soft)',
                    borderRadius: 'var(--radius-sm)',
                    fontFamily: 'var(--font-system)',
                    fontSize: '0.9rem',
                  }}
                />
              </label>
            </>
          )}

          {activeTab === 'layers' && (
            <>
              {selectedItem && (
                <div
                  style={{
                    padding: 10,
                    border: '1px solid var(--color-gold-hairline)',
                    borderRadius: 'var(--radius-sm)',
                    display: 'grid',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontFamily: 'var(--font-system)', fontSize: '0.78rem', color: 'var(--color-gold)' }}>
                      SELECTED ITEM
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        removeItem(selectedItem.id)
                        setSelectedId(null)
                      }}
                      style={{
                        padding: '4px 10px',
                        backgroundColor: 'var(--color-wax)',
                        border: 'none',
                        borderRadius: 'var(--radius-sm)',
                        fontFamily: 'var(--font-system)',
                        fontSize: '0.75rem',
                      }}
                    >
                      Delete
                    </button>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="hud-icon-btn"
                      style={{ border: '1px solid var(--color-gold-soft)' }}
                      onClick={() => reorderItem(selectedItem.id, 'up')}
                    >
                      Forward
                    </button>
                    <button
                      type="button"
                      className="hud-icon-btn"
                      style={{ border: '1px solid var(--color-gold-soft)' }}
                      onClick={() => reorderItem(selectedItem.id, 'down')}
                    >
                      Backward
                    </button>
                    <button
                      type="button"
                      className="hud-icon-btn"
                      style={{ border: '1px solid var(--color-gold-soft)' }}
                      onClick={() =>
                        updateItem(
                          selectedItem.id,
                          { scale: Math.min(2.1, Number((selectedItem.scale + 0.12).toFixed(2))) },
                          true
                        )
                      }
                    >
                      Size +
                    </button>
                    <button
                      type="button"
                      className="hud-icon-btn"
                      style={{ border: '1px solid var(--color-gold-soft)' }}
                      onClick={() =>
                        updateItem(
                          selectedItem.id,
                          { scale: Math.max(0.45, Number((selectedItem.scale - 0.12).toFixed(2))) },
                          true
                        )
                      }
                    >
                      Size -
                    </button>
                    <button
                      type="button"
                      className="hud-icon-btn"
                      style={{ border: '1px solid var(--color-gold-soft)' }}
                      onClick={() =>
                        updateItem(selectedItem.id, { rotation: selectedItem.rotation - 15 }, true)
                      }
                    >
                      ↺ 15°
                    </button>
                    <button
                      type="button"
                      className="hud-icon-btn"
                      style={{ border: '1px solid var(--color-gold-soft)' }}
                      onClick={() =>
                        updateItem(selectedItem.id, { rotation: selectedItem.rotation + 15 }, true)
                      }
                    >
                      ↻ 15°
                    </button>
                  </div>
                </div>
              )}

              {orderedLayers.length === 0 ? (
                <p
                  style={{
                    margin: 0,
                    fontFamily: 'var(--font-system)',
                    fontSize: '0.84rem',
                    color: 'var(--color-cream-muted)',
                  }}
                >
                  Add photos or stickers to reorder or transform layers.
                </p>
              ) : (
                <div style={{ display: 'grid', gap: 6 }}>
                  {orderedLayers.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: '7px 10px',
                        borderRadius: 'var(--radius-sm)',
                        border:
                          selectedId === item.id
                            ? '1px solid var(--color-gold)'
                            : '1px solid var(--color-gold-soft)',
                        backgroundColor: 'rgba(5, 6, 10, 0.55)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        style={{
                          flex: 1,
                          textAlign: 'left',
                          background: 'transparent',
                          border: 'none',
                          padding: 0,
                          fontFamily: 'var(--font-system)',
                          fontSize: '0.82rem',
                        }}
                      >
                        {item.kind === 'photo' ? 'Polaroid Photo' : item.stickerId || 'Sticker'}
                      </button>
                      <button
                        type="button"
                        onClick={() => reorderItem(item.id, 'up')}
                        className="hud-icon-btn"
                        aria-label="Bring layer forward"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => reorderItem(item.id, 'down')}
                        className="hud-icon-btn"
                        aria-label="Send layer backward"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          removeItem(item.id)
                          if (selectedId === item.id) setSelectedId(null)
                        }}
                        className="hud-icon-btn"
                        aria-label="Delete layer"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div
          style={{
            padding: isMobile ? '10px 14px' : '14px 18px',
            borderTop: '1px solid var(--color-gold-soft)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <button
            type="button"
            className="btn-gold btn-gold-primary"
            onClick={() => setScene('lantern')}
          >
            {APP_CONFIG.editor.nextLabel}
          </button>
        </div>
      </aside>
    </main>
  )
}
