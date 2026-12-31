import type { StickerCategory } from '../types/app'

export interface StickerDefinition {
  id: string
  category: StickerCategory
  label: string
}

export const STICKER_CATALOG: StickerDefinition[] = [
  { id: 'heart-wax', category: 'hearts', label: 'Wax Heart' },
  { id: 'heart-outline', category: 'hearts', label: 'Gold Heart' },
  { id: 'heart-pair', category: 'hearts', label: 'Twin Hearts' },
  { id: 'star-north', category: 'stars', label: 'North Star' },
  { id: 'star-cluster', category: 'stars', label: 'Star Cluster' },
  { id: 'star-crescent', category: 'stars', label: 'Moon & Star' },
  { id: 'flower-winter', category: 'flowers', label: 'White Blossom' },
  { id: 'flower-lavender', category: 'flowers', label: 'Winter Sprig' },
  { id: 'flower-pine', category: 'flowers', label: 'Pine Branch' },
  { id: 'doodle-swirl', category: 'doodles', label: 'Gold Flourish' },
  { id: 'doodle-sparkle', category: 'doodles', label: 'Sparkle Burst' },
  { id: 'doodle-2027', category: 'doodles', label: '2027 Stamp' },
]

export function StickerArt({
  stickerId,
  size = 64,
}: {
  stickerId: string
  size?: number
}) {
  switch (stickerId) {
    case 'heart-wax':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64">
          <path
            d="M32 54 C16 42 8 32 8 21 C8 13 14 8 21 8 C26 8 30 11 32 15 C34 11 38 8 43 8 C50 8 56 13 56 21 C56 32 48 42 32 54 Z"
            fill="#9E3B32"
            stroke="#6B4A35"
            strokeWidth="1.5"
          />
          <path
            d="M21 15 C17 15 14 18 14 22"
            stroke="#F5E9D3"
            strokeOpacity="0.45"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      )
    case 'heart-outline':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64">
          <path
            d="M32 52 C17 41 10 31 10 21 C10 14 15 9 22 9 C27 9 30 12 32 16 C34 12 37 9 42 9 C49 9 54 14 54 21 C54 31 47 41 32 52 Z"
            fill="rgba(232, 201, 138, 0.22)"
            stroke="#9E3B32"
            strokeWidth="2.4"
          />
        </svg>
      )
    case 'heart-pair':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64">
          <path
            d="M24 46 C14 38 9 31 9 24 C9 19 13 15 18 15 C21 15 23 17 24 20 C25 17 27 15 30 15 C35 15 39 19 39 24 C39 31 34 38 24 46 Z"
            fill="#9E3B32"
          />
          <path
            d="M42 52 C34 46 30 41 30 35 C30 31 33 28 37 28 C39 28 41 29 42 32 C43 29 45 28 47 28 C51 28 54 31 54 35 C54 41 50 46 42 52 Z"
            fill="#D48B5A"
            stroke="#6B4A35"
            strokeWidth="1.2"
          />
        </svg>
      )
    case 'star-north':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64">
          <path
            d="M32 4 L37 27 L60 32 L37 37 L32 60 L27 37 L4 32 L27 27 Z"
            fill="#E8C98A"
            stroke="#6B4A35"
            strokeWidth="1.4"
          />
          <circle cx="32" cy="32" r="4" fill="#F2A65A" />
        </svg>
      )
    case 'star-cluster':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64">
          <path
            d="M22 10 L25 22 L37 25 L25 28 L22 40 L19 28 L7 25 L19 22 Z"
            fill="#E8C98A"
            stroke="#6B4A35"
            strokeWidth="1.2"
          />
          <path
            d="M46 28 L48 36 L56 38 L48 40 L46 48 L44 40 L36 38 L44 36 Z"
            fill="#F2A65A"
            stroke="#6B4A35"
            strokeWidth="1.1"
          />
          <circle cx="38" cy="14" r="2.6" fill="#9E3B32" />
          <circle cx="16" cy="50" r="2.4" fill="#6B4A35" />
        </svg>
      )
    case 'star-crescent':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64">
          <path
            d="M36 10 C22 12 14 24 16 37 C18 49 30 56 44 53 C34 50 28 41 28 31 C28 21 32 14 36 10 Z"
            fill="#E8C98A"
            stroke="#6B4A35"
            strokeWidth="1.5"
          />
          <path
            d="M46 20 L48 26 L54 28 L48 30 L46 36 L44 30 L38 28 L44 26 Z"
            fill="#F2A65A"
          />
        </svg>
      )
    case 'flower-winter':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64">
          <path d="M32 34 Q30 48 24 58" stroke="#6B4A35" strokeWidth="2.2" fill="none" />
          <circle cx="32" cy="16" r="8" fill="#FFFDF8" stroke="#6B4A35" strokeWidth="1.1" />
          <circle cx="43" cy="24" r="8" fill="#FFFDF8" stroke="#6B4A35" strokeWidth="1.1" />
          <circle cx="39" cy="36" r="8" fill="#FFFDF8" stroke="#6B4A35" strokeWidth="1.1" />
          <circle cx="25" cy="36" r="8" fill="#FFFDF8" stroke="#6B4A35" strokeWidth="1.1" />
          <circle cx="21" cy="24" r="8" fill="#FFFDF8" stroke="#6B4A35" strokeWidth="1.1" />
          <circle cx="32" cy="27" r="6" fill="#E8C98A" stroke="#6B4A35" strokeWidth="1" />
        </svg>
      )
    case 'flower-lavender':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64">
          <path d="M16 56 Q32 36 48 10" stroke="#6B4A35" strokeWidth="2" fill="none" />
          <ellipse cx="44" cy="16" rx="4" ry="7" transform="rotate(24 44 16)" fill="#9F8AD9" />
          <ellipse cx="37" cy="23" rx="4" ry="7" transform="rotate(-18 37 23)" fill="#B39EE3" />
          <ellipse cx="35" cy="32" rx="4" ry="7" transform="rotate(28 35 32)" fill="#9F8AD9" />
          <ellipse cx="27" cy="39" rx="4" ry="7" transform="rotate(-14 27 39)" fill="#B39EE3" />
          <ellipse cx="25" cy="47" rx="3.5" ry="6" transform="rotate(20 25 47)" fill="#9F8AD9" />
        </svg>
      )
    case 'flower-pine':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64">
          <path d="M10 52 Q30 34 52 14" stroke="#6B4A35" strokeWidth="2.4" fill="none" />
          <path d="M22 42 L14 28 M28 36 L22 20 M36 28 L32 12 M44 20 L40 8" stroke="#2D4A3E" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M24 40 L38 44 M32 32 L46 36 M40 24 L52 28" stroke="#2D4A3E" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="28" cy="38" r="4" fill="#9E3B32" />
          <circle cx="35" cy="34" r="3.6" fill="#9E3B32" />
          <circle cx="32" cy="42" r="3.2" fill="#B5493E" />
        </svg>
      )
    case 'doodle-swirl':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64">
          <path
            d="M8 42 C18 20 34 16 34 28 C34 38 22 38 24 28 C26 18 46 14 56 30"
            stroke="#6B4A35"
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="56" cy="30" r="3" fill="#E8C98A" stroke="#6B4A35" strokeWidth="1" />
        </svg>
      )
    case 'doodle-sparkle':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64">
          <path
            d="M32 8 L32 56 M8 32 L56 32 M16 16 L48 48 M48 16 L16 48"
            stroke="#F2A65A"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="32" cy="32" r="5" fill="#9E3B32" />
        </svg>
      )
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 64 64">
          <rect
            x="6"
            y="16"
            width="52"
            height="32"
            rx="4"
            fill="rgba(232, 201, 138, 0.2)"
            stroke="#9E3B32"
            strokeWidth="2"
            strokeDasharray="4 2"
          />
          <text
            x="32"
            y="38"
            textAnchor="middle"
            fill="#6B4A35"
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontSize="18"
            fontWeight="700"
          >
            2027
          </text>
        </svg>
      )
  }
}
