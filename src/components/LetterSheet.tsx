import { useRef, type PointerEvent } from 'react'
import { APP_CONFIG } from '../config'
import type { HandwritingFont, LetterDraft, ScrapbookItem } from '../types/app'
import { StickerArt } from './StickerArt'

interface LetterSheetProps {
  draft: LetterDraft
  editable?: boolean
  selectedId?: string | null
  onSelectItem?: (id: string | null) => void
  onUpdateItem?: (id: string, patch: Partial<ScrapbookItem>) => void
  onStartTransform?: () => void
  sheetRef?: React.RefObject<HTMLDivElement | null>
}

const getFontFamily = (font: HandwritingFont): string => {
  if (font === 'Dancing Script') return 'var(--font-hand-dancing)'
  if (font === 'Cormorant Garamond') return 'var(--font-display)'
  return 'var(--font-hand-caveat)'
}

export function LetterSheet({
  draft,
  editable = false,
  selectedId = null,
  onSelectItem,
  onUpdateItem,
  onStartTransform,
  sheetRef,
}: LetterSheetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)

  const assignRef = (node: HTMLDivElement | null) => {
    containerRef.current = node
    if (sheetRef) {
      sheetRef.current = node
    }
  }

  const sortedItems = [...draft.items].sort((a, b) => a.zIndex - b.zIndex)

  const startDrag = (e: PointerEvent<HTMLDivElement>, item: ScrapbookItem) => {
    if (!editable || !onUpdateItem || !containerRef.current) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    onSelectItem?.(item.id)
    onStartTransform?.()

    const rect = containerRef.current.getBoundingClientRect()
    const startX = e.clientX
    const startY = e.clientY
    const originX = item.x
    const originY = item.y

    const handleMove = (ev: globalThis.PointerEvent) => {
      const dxPct = ((ev.clientX - startX) / rect.width) * 100
      const dyPct = ((ev.clientY - startY) / rect.height) * 100
      onUpdateItem(item.id, {
        x: Math.max(6, Math.min(94, originX + dxPct)),
        y: Math.max(6, Math.min(94, originY + dyPct)),
      })
    }

    const handleEnd = () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleEnd)
      window.removeEventListener('pointercancel', handleEnd)
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleEnd)
    window.addEventListener('pointercancel', handleEnd)
  }

  const startResize = (e: PointerEvent<HTMLButtonElement>, item: ScrapbookItem) => {
    if (!editable || !onUpdateItem) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    onStartTransform?.()

    const startX = e.clientX
    const startY = e.clientY
    const originScale = item.scale

    const handleMove = (ev: globalThis.PointerEvent) => {
      const delta = (ev.clientX - startX + (ev.clientY - startY)) * 0.0055
      onUpdateItem(item.id, {
        scale: Math.max(0.45, Math.min(2.1, Number((originScale + delta).toFixed(2)))),
      })
    }

    const handleEnd = () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleEnd)
      window.removeEventListener('pointercancel', handleEnd)
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleEnd)
    window.addEventListener('pointercancel', handleEnd)
  }

  const startRotate = (e: PointerEvent<HTMLButtonElement>, item: ScrapbookItem) => {
    if (!editable || !onUpdateItem || !containerRef.current) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    onStartTransform?.()

    const rect = containerRef.current.getBoundingClientRect()
    const centerX = rect.left + (item.x / 100) * rect.width
    const centerY = rect.top + (item.y / 100) * rect.height
    const startAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX)
    const originRot = item.rotation

    const handleMove = (ev: globalThis.PointerEvent) => {
      const nextAngle = Math.atan2(ev.clientY - centerY, ev.clientX - centerX)
      const degDelta = ((nextAngle - startAngle) * 180) / Math.PI
      onUpdateItem(item.id, {
        rotation: Math.round(originRot + degDelta),
      })
    }

    const handleEnd = () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleEnd)
      window.removeEventListener('pointercancel', handleEnd)
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleEnd)
    window.addEventListener('pointercancel', handleEnd)
  }

  const fontFamily = getFontFamily(draft.font)

  return (
    <div
      ref={assignRef}
      onClick={() => editable && onSelectItem?.(null)}
      style={{
        position: 'relative',
        width: 580,
        height: 740,
        backgroundColor: '#F5E9D3',
        backgroundImage:
          'radial-gradient(circle at 22% 18%, rgba(255, 252, 244, 0.55) 0%, transparent 55%), radial-gradient(circle at 82% 84%, rgba(107, 74, 53, 0.14) 0%, transparent 60%)',
        color: '#3A281E',
        boxShadow:
          '0 24px 60px rgba(5, 6, 10, 0.65), inset 0 0 42px rgba(107, 74, 53, 0.16)',
        border: '1px solid rgba(107, 74, 53, 0.28)',
        padding: '44px 42px 38px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden',
        userSelect: editable ? 'none' : 'text',
        touchAction: editable ? 'none' : 'auto',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: -8,
          left: 26,
          width: 78,
          height: 24,
          backgroundColor: 'rgba(232, 201, 138, 0.52)',
          border: '1px solid rgba(107, 74, 53, 0.14)',
          transform: 'rotate(-16deg)',
          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.12)',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: -6,
          right: 28,
          width: 78,
          height: 24,
          backgroundColor: 'rgba(232, 201, 138, 0.52)',
          border: '1px solid rgba(107, 74, 53, 0.14)',
          transform: 'rotate(14deg)',
          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.12)',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 14,
          border: '1px solid rgba(107, 74, 53, 0.2)',
          pointerEvents: 'none',
        }}
      />

      <div style={{ position: 'relative', zIndex: 2 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(107, 74, 53, 0.18)',
            paddingBottom: 10,
            marginBottom: 18,
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '0.92rem',
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: '#6B4A35',
            }}
          >
            {APP_CONFIG.recipientName}
          </span>
          <span
            style={{
              fontFamily,
              fontSize: '1.15rem',
              color: '#6B4A35',
            }}
          >
            {draft.date}
          </span>
        </div>

        <p
          style={{
            margin: 0,
            fontFamily,
            fontSize: draft.font === 'Cormorant Garamond' ? '1.36rem' : '1.68rem',
            lineHeight: 1.38,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            color: '#2F1F16',
            maxWidth: '94%',
          }}
        >
          {draft.message}
        </p>
      </div>

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          marginTop: 'auto',
          paddingTop: 18,
          borderTop: '1px solid rgba(107, 74, 53, 0.16)',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 18,
        }}
      >
        <p
          style={{
            margin: 0,
            maxWidth: '58%',
            fontFamily: 'var(--font-display)',
            fontStyle: 'italic',
            fontSize: '0.98rem',
            lineHeight: 1.35,
            color: '#6B4A35',
          }}
        >
          {draft.quote}
        </p>

        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          {draft.signatureDrawing && (
            <img
              src={draft.signatureDrawing}
              alt="Handwritten signature"
              style={{
                display: 'block',
                marginLeft: 'auto',
                width: 144,
                height: 48,
                objectFit: 'contain',
                marginBottom: 2,
              }}
            />
          )}
          <span
            style={{
              display: 'block',
              fontFamily,
              fontSize: '1.52rem',
              color: '#9E3B32',
            }}
          >
            {draft.signature}
          </span>
        </div>
      </div>

      {sortedItems.map((item) => {
        const isSelected = editable && selectedId === item.id
        return (
          <div
            key={item.id}
            onPointerDown={(e) => startDrag(e, item)}
            onClick={(e) => {
              if (!editable) return
              e.stopPropagation()
              onSelectItem?.(item.id)
            }}
            style={{
              position: 'absolute',
              left: `${item.x}%`,
              top: `${item.y}%`,
              zIndex: 10 + item.zIndex,
              transform: `translate(-50%, -50%) rotate(${item.rotation}deg) scale(${item.scale})`,
              cursor: editable ? 'grab' : 'default',
              touchAction: 'none',
              outline: isSelected ? '2px dashed #9E3B32' : 'none',
              outlineOffset: 6,
            }}
          >
            {item.kind === 'photo' && item.src ? (
              <div
                style={{
                  position: 'relative',
                  width: 144,
                  padding: '8px 8px 22px',
                  backgroundColor: '#FFFDF8',
                  boxShadow: '0 8px 20px rgba(47, 31, 22, 0.28)',
                  border: '1px solid rgba(107, 74, 53, 0.18)',
                }}
              >
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: -9,
                    left: '50%',
                    transform: 'translateX(-50%) rotate(-3deg)',
                    width: 44,
                    height: 15,
                    backgroundColor: 'rgba(232, 201, 138, 0.65)',
                    border: '1px solid rgba(107, 74, 53, 0.15)',
                  }}
                />
                <img
                  src={item.src}
                  alt={item.caption || 'Memory photo'}
                  draggable={false}
                  style={{
                    display: 'block',
                    width: '100%',
                    aspectRatio: '1 / 1',
                    objectFit: 'cover',
                    pointerEvents: 'none',
                  }}
                />
              </div>
            ) : (
              <div style={{ pointerEvents: 'none' }}>
                <StickerArt stickerId={item.stickerId || 'heart-wax'} size={64} />
              </div>
            )}

            {isSelected && (
              <>
                <button
                  type="button"
                  aria-label="Rotate item"
                  onPointerDown={(e) => startRotate(e, item)}
                  style={{
                    position: 'absolute',
                    top: -28,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    border: '1px solid #6B4A35',
                    backgroundColor: '#E8C98A',
                    color: '#05060A',
                    fontSize: 12,
                    display: 'grid',
                    placeItems: 'center',
                    touchAction: 'none',
                  }}
                >
                  ↻
                </button>
                <button
                  type="button"
                  aria-label="Resize item"
                  onPointerDown={(e) => startResize(e, item)}
                  style={{
                    position: 'absolute',
                    right: -14,
                    bottom: -14,
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    border: '1px solid #6B4A35',
                    backgroundColor: '#F5E9D3',
                    color: '#05060A',
                    fontSize: 12,
                    display: 'grid',
                    placeItems: 'center',
                    touchAction: 'none',
                  }}
                >
                  ⤢
                </button>
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}
