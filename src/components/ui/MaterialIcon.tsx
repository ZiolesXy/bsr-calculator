import { memo, useMemo, useState } from 'react'
import type { ResourceColor } from '../../types'

export type MaterialType =
  | 'book'
  | 'essence'
  | 'tamahagane'
  | 'hammer'
  | 'art'
  | 'omamori'
  | 'card'
  | 'ectoplasm'
  | 'nexus'
  | 'kans'
  | 'gold'

export type MaterialRarity = ResourceColor | 'neutral'

export type MaterialIconSize = 'xs' | 'sm' | 'md' | 'lg'

export type MaterialIconProps = {
  type: MaterialType
  rarity?: MaterialRarity
  size?: MaterialIconSize
  framed?: boolean
  label?: string
  className?: string
}

/**
 * Remember missing local .webp paths at runtime so switching tabs
 * never re-triggers 404 image requests in PWA / Capacitor WebView.
 */
const missingAssetPaths = new Set<string>()

function buildCandidatePaths(type: MaterialType, rarity: MaterialRarity): string[] {
  const base = `${import.meta.env.BASE_URL}assets/items/`
  const paths: string[] = []

  if (rarity !== 'neutral') {
    paths.push(`${base}${type}-${rarity}.webp`)
  }
  paths.push(`${base}${type}.webp`)

  return paths
}

function MaterialGlyph({ type }: { type: MaterialType }) {
  const common = {
    viewBox: '0 0 20 20',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'square' as const,
    strokeLinejoin: 'miter' as const,
    'aria-hidden': true as const,
  }

  switch (type) {
    case 'book':
      return (
        <svg {...common}>
          <path d="M4 3h11v14H4z" />
          <path d="M7 3v14" />
          <path d="M9.5 7h3M9.5 10h3" />
        </svg>
      )
    case 'essence':
      return (
        <svg {...common}>
          <path d="M10 2.5 15.5 10 10 17.5 4.5 10z" />
          <path d="M10 6.5 12.5 10 10 13.5 7.5 10z" />
        </svg>
      )
    case 'tamahagane':
      return (
        <svg {...common}>
          <path d="M4 14.5 7.5 5.5h5L16 14.5z" />
          <path d="M6.5 10.5h7" />
        </svg>
      )
    case 'hammer':
      return (
        <svg {...common}>
          <path d="M5 4h10v4H5z" />
          <path d="M10 8v9" />
          <path d="M8.5 17h3" />
        </svg>
      )
    case 'art':
      return (
        <svg {...common}>
          <path d="M4 4h12v12H4z" />
          <path d="M4 16 16 4" />
          <path d="M7 7h3v3" />
        </svg>
      )
    case 'omamori':
      return (
        <svg {...common}>
          <path d="M6.5 3h7l1.5 3.5V17H5V6.5z" />
          <path d="M7.5 7.5h5" />
          <path d="M10 7.5v6.5" />
        </svg>
      )
    case 'card':
      return (
        <svg {...common}>
          <path d="M4.5 2.5h11v15h-11z" />
          <path d="M10 6.5 12.8 10 10 13.5 7.2 10z" />
        </svg>
      )
    case 'ectoplasm':
      return (
        <svg {...common}>
          <path d="M10 3 15 8v6l-5 3-5-3V8z" />
          <path d="M10 7v6M7.5 10h5" />
        </svg>
      )
    case 'nexus':
      return (
        <svg {...common}>
          <path d="M10 2.5 17.5 10 10 17.5 2.5 10z" />
          <path d="M10 2.5v15M2.5 10h15" />
        </svg>
      )
    case 'kans':
      return (
        <svg {...common}>
          <path d="M3.5 6.5 10 3l6.5 3.5v7L10 17l-6.5-3.5z" />
          <path d="M7.5 7.5h5v5h-5z" />
        </svg>
      )
    case 'gold':
      return (
        <svg {...common}>
          <path d="M3 14.5 5.5 7h9L17 14.5z" />
          <path d="M7 7 8.5 14.5M13 7l-1.5 7.5" />
        </svg>
      )
  }
}

export const MaterialIcon = memo(function MaterialIcon({
  type,
  rarity = 'neutral',
  size = 'sm',
  framed = true,
  label,
  className = '',
}: MaterialIconProps) {
  const candidates = useMemo(() => buildCandidatePaths(type, rarity), [type, rarity])
  const [failedVersion, setFailedVersion] = useState(0)

  const activeSrc = useMemo(() => {
    void failedVersion
    return candidates.find((path) => !missingAssetPaths.has(path))
  }, [candidates, failedVersion])

  const classes = [
    'material-icon',
    `material-icon--${size}`,
    `material-icon--${rarity}`,
    framed ? 'material-icon--framed' : 'material-icon--bare',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span
      className={classes}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-material={type}
      data-rarity={rarity}
    >
      {activeSrc ? (
        <img
          src={activeSrc}
          alt=""
          className="material-icon__img"
          decoding="async"
          loading="lazy"
          onError={() => {
            missingAssetPaths.add(activeSrc)
            setFailedVersion((v) => v + 1)
          }}
        />
      ) : (
        <span className="material-icon__glyph">
          <MaterialGlyph type={type} />
        </span>
      )}
    </span>
  )
})
