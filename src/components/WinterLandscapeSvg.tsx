import type { CSSProperties } from 'react'

export interface LandscapeRevealState {
  mountains: number
  snowPeaks: number
  pines: number
  lake: number
  cabin: number
  dock: number
  lanternsLit: number
  pineSpread: number
  zoom: number
  landscapeSink?: number
  skyDarken?: number
  showCouple?: boolean
  showVillageLights?: boolean
}

export function WinterLandscapeSvg({
  state,
  isMobile,
}: {
  state: LandscapeRevealState
  isMobile: boolean
}) {
  const sink = state.landscapeSink ?? 0
  const darken = state.skyDarken ?? 0
  const zoom = state.zoom
  const spread = state.pineSpread

  const worldTransform: CSSProperties = {
    transform: `scale(${zoom}) translateY(${sink * 22}%)`,
    transformOrigin: isMobile ? '50% 68%' : '62% 66%',
    transition: 'opacity 0.2s linear',
  }

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        background: `linear-gradient(180deg, rgba(5, 6, 10, ${0.86 + darken * 0.14}) 0%, rgba(11, 16, 38, ${Math.max(0.08, 1 - darken)}) 58%, rgba(5, 6, 10, 1) 100%)`,
      }}
    >
      <svg
        viewBox={isMobile ? '0 0 600 1000' : '0 0 1440 900'}
        preserveAspectRatio="xMidYMid slice"
        width="100%"
        height="100%"
        style={worldTransform}
      >
        <defs>
          <linearGradient id="sky-night" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#05060A" />
            <stop offset="52%" stopColor="#0B1026" />
            <stop offset="100%" stopColor="#141C3A" />
          </linearGradient>
          <linearGradient id="lake-surface" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0C132E" />
            <stop offset="45%" stopColor="#080D20" />
            <stop offset="100%" stopColor="#05060A" />
          </linearGradient>
          <radialGradient id="moon-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F5E9D3" stopOpacity="0.45" />
            <stop offset="45%" stopColor="#E8C98A" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#0B1026" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="cabin-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F2A65A" stopOpacity="0.65" />
            <stop offset="55%" stopColor="#E8C98A" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0B1026" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="lantern-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF0C9" stopOpacity="0.92" />
            <stop offset="35%" stopColor="#F2A65A" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#F2A65A" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="snow-facet" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F5E9D3" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#8996B8" stopOpacity="0.28" />
          </linearGradient>
        </defs>

        <rect
          width={isMobile ? 600 : 1440}
          height={isMobile ? 1000 : 900}
          fill="url(#sky-night)"
          opacity={Math.max(0.15, 1 - darken * 0.85)}
        />

        <g opacity={Math.max(0, 1 - darken * 0.9)}>
          <circle
            cx={isMobile ? 470 : 1120}
            cy={isMobile ? 210 : 170}
            r={isMobile ? 110 : 165}
            fill="url(#moon-halo)"
          />
          <circle
            cx={isMobile ? 470 : 1120}
            cy={isMobile ? 210 : 170}
            r={isMobile ? 18 : 24}
            fill="#F5E9D3"
            opacity="0.88"
          />
          <circle
            cx={isMobile ? 477 : 1130}
            cy={isMobile ? 205 : 164}
            r={isMobile ? 16 : 21}
            fill="#090E22"
          />
        </g>

        <g
          transform={isMobile ? 'translate(-148, 255) scale(0.62, 0.74)' : 'translate(0, 0)'}
          style={{ transition: 'opacity 0.6s ease' }}
        >
          <g opacity={state.mountains}>
            <path
              d="M0 540 L190 420 L340 485 L520 355 L700 445 L870 330 L1050 435 L1230 345 L1440 455 L1440 620 L0 620 Z"
              fill="#111938"
            />
            <path
              d="M0 555 L140 475 L290 520 L460 410 L620 490 L790 385 L970 485 L1145 400 L1320 475 L1440 440 L1440 620 L0 620 Z"
              fill="#0D142E"
            />
          </g>

          <g opacity={state.snowPeaks}>
            <path d="M520 355 L562 405 L535 415 L515 395 L485 410 Z" fill="url(#snow-facet)" />
            <path d="M870 330 L922 392 L888 405 L865 378 L828 398 Z" fill="url(#snow-facet)" />
            <path d="M1230 345 L1278 395 L1245 408 L1220 388 L1190 404 Z" fill="url(#snow-facet)" />
            <path d="M790 385 L828 430 L802 436 L782 418 L754 434 Z" fill="url(#snow-facet)" opacity="0.72" />
          </g>

          {state.showVillageLights && (
            <g opacity={state.mountains * 0.95}>
              {[612, 628, 646, 680, 702, 738, 760, 795, 818].map((vx, i) => (
                <g key={vx}>
                  <circle cx={vx} cy={534 + (i % 3) * 4} r="2.2" fill="#F2A65A" />
                  <circle cx={vx} cy={534 + (i % 3) * 4} r="6.5" fill="#E8C98A" opacity="0.22" />
                </g>
              ))}
            </g>
          )}

          <g opacity={state.pines}>
            <path
              d="M0 565 L40 495 L72 565 L105 480 L145 565 L185 492 L225 565 L270 505 L312 565 L350 515 L395 565 L455 545 L515 565 L590 540 L670 555 L745 535 L820 555 L905 510 L965 555 L1020 485 L1070 555 L1120 475 L1175 555 L1230 490 L1285 555 L1340 468 L1395 555 L1440 485 L1440 600 L0 600 Z"
              fill="#070B1A"
            />
            <path
              d="M840 560 L885 470 L922 560 L968 455 L1012 560 L1060 465 L1102 560 Z"
              fill="#050814"
            />
          </g>

          <g opacity={state.lake}>
            <rect x="0" y="548" width="1440" height="420" fill="url(#lake-surface)" />
            <path d="M0 552 Q360 546 720 552 T1440 552" stroke="rgba(232,201,138,0.16)" strokeWidth="1.5" fill="none" />
            <ellipse cx="1095" cy="596" rx="78" ry="11" fill="#F2A65A" opacity={0.14 * state.cabin} />
            <ellipse cx="1095" cy="624" rx="52" ry="7" fill="#E8C98A" opacity={0.12 * state.cabin} />
          </g>

          <g opacity={state.cabin} transform="translate(1035, 494)">
            <circle cx="62" cy="42" r="95" fill="url(#cabin-glow)" className="cabin-window-flicker" />
            <path d="M12 48 L62 12 L116 48 Z" fill="#1C1414" />
            <path d="M10 48 L62 10 L118 48" stroke="#F5E9D3" strokeWidth="3.5" fill="none" opacity="0.85" />
            <rect x="24" y="46" width="76" height="46" fill="#2B1C14" />
            <rect x="82" y="16" width="12" height="22" fill="#1A151B" />
            <circle cx="88" cy="8" r="5" fill="#F5E9D3" opacity="0.16" />
            <circle cx="94" cy="-3" r="7" fill="#F5E9D3" opacity="0.1" />
            <rect x="38" y="58" width="18" height="18" rx="1" fill="#F2A65A" className="cabin-window-flicker" />
            <rect x="68" y="58" width="18" height="18" rx="1" fill="#E8C98A" className="cabin-window-flicker" />
            <line x1="47" y1="58" x2="47" y2="76" stroke="#2B1C14" strokeWidth="2" />
            <line x1="38" y1="67" x2="56" y2="67" stroke="#2B1C14" strokeWidth="2" />
            <line x1="77" y1="58" x2="77" y2="76" stroke="#2B1C14" strokeWidth="2" />
            <line x1="68" y1="67" x2="86" y2="67" stroke="#2B1C14" strokeWidth="2" />
          </g>

          <g
            opacity={state.dock}
            transform={`translate(0, ${(1 - state.dock) * 190})`}
          >
            <polygon points="560,900 885,900 785,612 668,612" fill="#261912" />
            <polygon points="582,900 864,900 778,618 674,618" fill="#3B261B" />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((plank) => {
              const t = plank / 8
              const y = 626 + t * 246
              const halfW = 54 + t * 92
              return (
                <line
                  key={plank}
                  x1={724 - halfW}
                  y1={y}
                  x2={724 + halfW}
                  y2={y}
                  stroke="#1C110C"
                  strokeWidth={2 + t * 2}
                />
              )
            })}
            <rect x="646" y="592" width="11" height="44" rx="2" fill="#4C3223" />
            <rect x="786" y="592" width="11" height="44" rx="2" fill="#4C3223" />
            <rect x="602" y="692" width="14" height="62" rx="2" fill="#4C3223" />
            <rect x="826" y="692" width="14" height="62" rx="2" fill="#4C3223" />

            {[
              { x: 651, y: 582, threshold: 0.25 },
              { x: 791, y: 582, threshold: 0.5 },
              { x: 609, y: 680, threshold: 0.75 },
              { x: 833, y: 680, threshold: 0.95 },
            ].map((lantern, idx) => {
              const isLit = state.lanternsLit >= lantern.threshold
              return (
                <g key={idx}>
                  {isLit && (
                    <circle cx={lantern.x} cy={lantern.y} r="36" fill="url(#lantern-halo)" />
                  )}
                  <rect
                    x={lantern.x - 6}
                    y={lantern.y - 10}
                    width="12"
                    height="18"
                    rx="2"
                    fill={isLit ? '#F2A65A' : '#1E1A24'}
                    stroke="#6B4A35"
                    strokeWidth="1.5"
                  />
                  <path
                    d={`M${lantern.x - 8} ${lantern.y - 10} L${lantern.x} ${lantern.y - 17} L${lantern.x + 8} ${lantern.y - 10} Z`}
                    fill="#261912"
                  />
                </g>
              )
            })}
          </g>

          {state.showCouple && (
            <g transform="translate(696, 560)">
              <path
                d="M-6 78 L-10 34 C-10 18 14 18 14 34 L10 78 Z"
                fill="#070914"
                stroke="#E8C98A"
                strokeOpacity="0.34"
                strokeWidth="1"
              />
              <circle cx="2" cy="12" r="10" fill="#070914" stroke="#E8C98A" strokeOpacity="0.3" strokeWidth="1" />
              <path
                d="M20 78 L16 36 C16 22 39 22 39 36 L34 78 Z"
                fill="#070914"
                stroke="#F2A65A"
                strokeOpacity="0.35"
                strokeWidth="1"
              />
              <circle cx="27" cy="15" r="9.2" fill="#070914" stroke="#F2A65A" strokeOpacity="0.32" strokeWidth="1" />
              <path d="M12 42 Q18 46 21 38" stroke="#E8C98A" strokeOpacity="0.35" strokeWidth="2" fill="none" />
            </g>
          )}

        </g>

        <g opacity={state.pines * Math.max(0, 1 - spread * 1.1)}>
          <g transform={`translate(${-spread * (isMobile ? 220 : 360)}, 0)`}>
            <path
              d={
                isMobile
                  ? 'M-20 1000 L-20 430 L42 610 L12 610 L68 780 L24 780 L95 1000 Z'
                  : 'M-40 900 L-40 310 L55 520 L15 520 L85 690 L30 690 L125 900 Z'
              }
              fill="#04050B"
            />
          </g>
          <g transform={`translate(${spread * (isMobile ? 220 : 360)}, 0)`}>
            <path
              d={
                isMobile
                  ? 'M620 1000 L620 420 L558 605 L588 605 L532 785 L576 785 L505 1000 Z'
                  : 'M1480 900 L1480 280 L1375 505 L1420 505 L1340 695 L1395 695 L1305 900 Z'
              }
              fill="#04050B"
            />
          </g>
        </g>
      </svg>
    </div>
  )
}
