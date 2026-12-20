import { useLayoutEffect, useMemo, useState } from 'react'
import themes from '../data/themes.json'
import type { FactionId, ThemeDefinition } from '../types'
import {
  contrastRatio,
  isDarkColor,
  mixColors,
  pickOnColor,
  readableBrand,
} from '../utils/color'

const themeCatalog = themes as ThemeDefinition[]
const defaultThemeId =
  themeCatalog.find((theme) => theme.id === 'faction-shinigami')?.id ??
  themeCatalog[0]?.id ??
  'faction-shinigami'
const STORAGE_KEY = 'bsr-theme'

function resolveDataTheme(theme: ThemeDefinition): FactionId {
  if (theme.faction) return theme.faction
  const id = theme.id.toLowerCase()
  if (id === 'quincy') return 'quincy'
  if (id === 'arrancar' || id === 'ulquiorra' || id === 'grimmjow' || id === 'aizen') {
    return 'arrancar'
  }
  return 'shinigami'
}

export function useTheme() {
  const [themeId, setThemeId] = useState(() => localStorage.getItem(STORAGE_KEY) || defaultThemeId)

  const activeTheme = useMemo(
    () => themeCatalog.find((theme) => theme.id === themeId) ?? themeCatalog[0],
    [themeId],
  )

  const isDark = useMemo(
    () => isDarkColor(activeTheme.colors['--app-bg'] ?? '#09090B'),
    [activeTheme],
  )

  useLayoutEffect(() => {
    const root = document.documentElement
    const colors = activeTheme.colors
    const background = colors['--app-bg'] ?? '#09090B'
    const surface = colors['--surface-primary'] ?? '#141417'
    const textPrimary = colors['--text-primary'] ?? (isDark ? '#F8F8FA' : '#09090B')
    const textSecondary = colors['--text-secondary'] ?? (isDark ? '#B4B4BD' : '#3F3F46')
    const borderColor =
      colors['--border-color'] ?? (isDark ? 'rgba(248, 248, 250, 0.15)' : 'rgba(9, 9, 11, 0.16)')
    const brand = colors['--brand'] ?? '#FF5A00'
    const secondaryAccent = colors['--accent-secondary'] ?? (isDark ? '#E11D48' : '#0369A1')

    localStorage.setItem(STORAGE_KEY, activeTheme.id)
    Object.entries(colors).forEach(([token, value]) => {
      root.style.setProperty(token, value)
    })

    // Sync Design System v1.1 aliases so every theme uses one canonical token contract.
    root.dataset.theme = resolveDataTheme(activeTheme)
    root.dataset.themeMode = isDark ? 'dark' : 'light'
    root.style.colorScheme = isDark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)

    root.style.setProperty('--bg-primary', background)
    root.style.setProperty('--bg-surface', surface)
    root.style.setProperty('--text-primary', textPrimary)
    root.style.setProperty('--text-muted', textSecondary)
    root.style.setProperty('--border-subtle', borderColor)
    root.style.setProperty('--accent-primary', colors['--accent-primary'] ?? brand)
    root.style.setProperty('--accent-secondary', secondaryAccent)

    root.style.setProperty('--app-bg-2', background)
    root.style.setProperty('--brand-ink', readableBrand(brand, surface, 4.5))
    root.style.setProperty('--on-brand', pickOnColor(brand))
    root.style.setProperty('--brand-line', mixColors(brand, surface, 0.4))
    root.style.setProperty(
      '--surface-raised',
      isDark ? mixColors(surface, '#ffffff', 0.04) : mixColors(surface, background, 0.5),
    )
    root.style.setProperty('--shadow-color', 'none')
    root.style.setProperty('--shadow-float', 'none')
    root.style.setProperty('--brand-contrast', contrastRatio(brand, surface).toFixed(2))
  }, [activeTheme, isDark])

  return { themeCatalog, activeTheme, themeId, isDark, setThemeId }
}
