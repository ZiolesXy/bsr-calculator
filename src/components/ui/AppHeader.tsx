import { ArrowLeft, Settings2 } from 'lucide-react'
import type { TabDefinition, TabId, ThemeDefinition } from '../../types'
import { BrandMark } from './BrandMark'
import { FactionIcon } from './FactionIcon'

const mobileLabels: Partial<Record<TabId, string>> = {
  character: 'CHAR',
  weapon: 'WPN',
  skill: 'SKILL',
  stamp: 'STAMP',
  extra: 'EXTRA',
}

type AppHeaderProps = {
  activeTab: TabId
  backLabel?: string
  factionThemes?: ThemeDefinition[]
  isMobile: boolean
  onBack?: () => void
  onChangeTab: (tabId: TabId) => void
  onOpenSettings: () => void
  onThemeChange?: (themeId: string) => void
  settingsActive: boolean
  tabs: Array<TabDefinition<TabId>>
  theme: ThemeDefinition
  title: string
}

export function AppHeader({
  activeTab,
  backLabel,
  factionThemes,
  isMobile,
  onBack,
  onChangeTab,
  onOpenSettings,
  onThemeChange,
  settingsActive,
  tabs,
  theme,
  title,
}: AppHeaderProps) {
  const primaryTabs = tabs.filter((tab) => tab.id !== 'settings')

  return (
    <div className="app-header-wrap">
      <header className="app-header">
        <div className="app-header__lead">
          {onBack ? (
            <button type="button" className="icon-button" onClick={onBack} aria-label={backLabel ?? 'Go back'}>
              <ArrowLeft aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              className="app-header__brand"
              onClick={() => onChangeTab('character')}
              aria-label="BSR Planner — go to Character"
            >
              <span className="app-header__logo" aria-hidden="true">
                <BrandMark />
              </span>
              <span className="app-header__brand-name">
                {isMobile ? title : 'BSR PLANNER'}
              </span>
            </button>
          )}
          {onBack && isMobile && <h1 className="app-header__mobile-title">{title}</h1>}
        </div>

        {!isMobile && (
          <nav className="index-strip" aria-label="Main navigation">
            {primaryTabs.map((tab, index) => {
              const isActive = tab.id === activeTab
              const num = String(index + 1).padStart(2, '0')

              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`index-strip__btn ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onChangeTab(tab.id)}
                >
                  <span className="index-strip__num num">{num}</span>
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </nav>
        )}

        <div className="app-header__actions">
          {!isMobile && factionThemes && factionThemes.length > 0 && onThemeChange && (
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
            className={`icon-button app-header__settings${settingsActive ? ' is-active' : ''}`}
            onClick={onOpenSettings}
            aria-current={settingsActive ? 'page' : undefined}
            aria-label="Settings and themes"
            title="Settings & Themes"
          >
            <Settings2 aria-hidden="true" />
          </button>
        </div>
      </header>

      {isMobile && (
        <nav className="mobile-tab-strip" aria-label="Main navigation">
          {primaryTabs.map((tab) => {
            const isActive = tab.id === activeTab
            const label = mobileLabels[tab.id] ?? tab.label

            return (
              <button
                key={tab.id}
                type="button"
                className={`mobile-tab-strip__btn ${isActive ? 'is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                aria-label={tab.label}
                onClick={() => onChangeTab(tab.id)}
              >
                {label}
              </button>
            )
          })}
        </nav>
      )}
    </div>
  )
}
