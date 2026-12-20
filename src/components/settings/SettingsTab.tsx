import type { ThemeDefinition } from '../../types'
import { FactionIcon } from '../ui/FactionIcon'

type SettingsTabProps = {
  themes: ThemeDefinition[]
  activeTheme: ThemeDefinition
  onThemeChange: (themeId: string) => void
}

function ThemeCard({
  theme,
  active,
  onSelect,
}: {
  theme: ThemeDefinition
  active: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      className={`theme-card ${active ? 'is-active' : ''}`}
      aria-pressed={active}
      onClick={onSelect}
    >
      <div className="theme-card__head">
        <div className="theme-card__swatches">
          <span style={{ background: theme.colors['--app-bg'] }} />
          <span style={{ background: theme.colors['--brand'] }} />
          <span style={{ background: theme.colors['--accent-secondary'] ?? theme.colors['--surface-accent'] }} />
        </div>
        <FactionIcon
          faction={theme.faction}
          themeId={theme.id}
          size={15}
          className="theme-card__emblem"
        />
      </div>
      <strong>{theme.label}</strong>
      <p>{theme.description}</p>
    </button>
  )
}

export function SettingsTab({ themes, activeTheme, onThemeChange }: SettingsTabProps) {
  const factionThemes = themes.filter((theme) => theme.group === 'faction')
  const characterThemes = themes.filter((theme) => theme.group !== 'faction')

  return (
    <section className="panel settings-panel">
      <div className="panel__header">
        <div>
          <p className="section-tag">Settings</p>
          <h2>Themes</h2>
          <p className="ui-section__description">
            Select a default faction palette or any of the 16 character presets. All surfaces use 0px sharp geometry.
          </p>
        </div>

        <div className="settings-active">
          <span className="settings-active__emblem" aria-hidden="true">
            <FactionIcon faction={activeTheme.faction} themeId={activeTheme.id} size={14} />
          </span>
          <div>
            <span>Active theme</span>
            <strong>{activeTheme.label}</strong>
          </div>
        </div>
      </div>

      {factionThemes.length > 0 && (
        <div className="field-group">
          <div className="field-group__header">
            <div>
              <h3>Faction themes (Default)</h3>
              <p>Editorial palettes tuned for high contrast across dark and light modes.</p>
            </div>
          </div>
          <div className="theme-grid theme-grid--factions">
            {factionThemes.map((theme) => (
              <ThemeCard
                key={theme.id}
                theme={theme}
                active={theme.id === activeTheme.id}
                onSelect={() => onThemeChange(theme.id)}
              />
            ))}
          </div>
        </div>
      )}

      <div className="field-group">
        <div className="field-group__header">
          <div>
            <h3>Character presets ({characterThemes.length} legacy themes)</h3>
            <p>Preserved palettes adapted to the 0px sharp layout system.</p>
          </div>
        </div>
        <div className="theme-grid">
          {characterThemes.map((theme) => (
            <ThemeCard
              key={theme.id}
              theme={theme}
              active={theme.id === activeTheme.id}
              onSelect={() => onThemeChange(theme.id)}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
