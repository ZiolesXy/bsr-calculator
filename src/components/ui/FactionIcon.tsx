import { memo } from 'react'

export type FactionId = 'shinigami' | 'quincy' | 'arrancar'

export type FactionIconProps = {
  faction?: FactionId
  themeId?: string
  size?: number
  className?: string
}

const QUINCY_THEME_IDS = new Set(['quincy'])
const ARRANCAR_THEME_IDS = new Set(['arrancar', 'ulquiorra', 'grimmjow', 'aizen'])

function resolveFactionFromThemeId(themeId: string): FactionId {
  const normalized = themeId.toLowerCase()
  if (QUINCY_THEME_IDS.has(normalized)) return 'quincy'
  if (ARRANCAR_THEME_IDS.has(normalized)) return 'arrancar'
  return 'shinigami'
}

export const FactionIcon = memo(function FactionIcon({
  faction,
  themeId,
  size = 16,
  className = '',
}: FactionIconProps) {
  const resolvedFaction = faction ?? (themeId ? resolveFactionFromThemeId(themeId) : 'shinigami')
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'square' as const,
    strokeLinejoin: 'miter' as const,
    className: `faction-icon faction-icon--${resolvedFaction} ${className}`.trim(),
    'aria-hidden': true as const,
  }

  switch (resolvedFaction) {
    case 'shinigami':
      // Sharp geometric Soul Reaper badge / tsuba cross-diamond
      return (
        <svg {...common}>
          <path d="M12 2.5 21.5 12 12 21.5 2.5 12z" />
          <path d="M12 7 17 12 12 17 7 12z" />
          <path d="M12 2.5V7M12 17v4.5M2.5 12H7M17 12h4.5" />
        </svg>
      )
    case 'quincy':
      // Sharp 5-point Quincy Kreuz star
      return (
        <svg {...common}>
          <path d="M12 2.5 14.4 9.2 21.5 9.2 15.8 13.5 17.9 20.5 12 16.3 6.1 20.5 8.2 13.5 2.5 9.2 9.6 9.2z" />
          <path d="M12 8.5v7M8.5 12h7" strokeWidth={1.3} />
        </svg>
      )
    case 'arrancar':
      // Sharp angular Hollow mask / Espada crest
      return (
        <svg {...common}>
          <path d="M4 5.5 12 3l8 2.5-1.5 10.5L12 21 5.5 16z" />
          <path d="M7.5 10.5 10.5 12 7.5 13.5z" fill="currentColor" stroke="none" />
          <path d="M16.5 10.5 13.5 12 16.5 13.5z" fill="currentColor" stroke="none" />
          <path d="M9 16.5h6" />
        </svg>
      )
  }
})
