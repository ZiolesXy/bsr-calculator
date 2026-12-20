import { ArrowLeft, Settings2 } from 'lucide-react'
import type { ThemeDefinition } from '../../types'
import { FactionIcon } from './FactionIcon'

type AppHeaderProps = {
  backLabel?: string
  context?: string
  factionThemes?: ThemeDefinition[]
  onBack?: () => void
  onOpenSettings: () => void
  onThemeChange?: (themeId: string) => void
  settingsActive: boolean
  theme: ThemeDefinition
  title: string
}

export function AppHeader({
  backLabel,
  context,
  factionThemes,
  onBack,
  onOpenSettings,
  onThemeChange,
  settingsActive,
  theme,
  title,
}: AppHeaderProps) {
  return (
    <header className="app-header">
      <div className="app-header__lead">
        {onBack && (
          <button type="button" className="icon-button" onClick={onBack} aria-label={backLabel ?? 'Go back'}>
            <ArrowLeft aria-hidden="true" />
          </button>
        )}
        <div className="app-header__titles">
          <h1>{title}</h1>
          {context && <span className="app-header__context">{context}</span>}
        </div>
      </div>

      <div className="app-header__actions">
        {factionThemes && factionThemes.length > 0 && onThemeChange && (
          <div className="faction-switcher" role="group" aria-label="Quick faction theme switcher">
            {factionThemes.map((item) => {
              const active = item.id === theme.id

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`faction-switcher__btn ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => onThemeChange(item.id)}
                >
                  <FactionIcon faction={item.faction} themeId={item.id} size={13} />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>
        )}

        <button
          type="button"
          className="theme-chip"
          onClick={onOpenSettings}
          aria-label={`Theme: ${theme.label}. Open settings`}
        >
          <span className="theme-chip__emblem" aria-hidden="true">
            <FactionIcon themeId={theme.id} size={14} />
          </span>
          <span className="theme-chip__label">{theme.label}</span>
        </button>

        <button
          type="button"
          className="icon-button app-header__settings"
          onClick={onOpenSettings}
          aria-current={settingsActive ? 'page' : undefined}
          aria-label="Settings"
        >
          <Settings2 aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}
