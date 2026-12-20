import type { TabDefinition, TabId } from '../../types'
import { navIcons } from './navIcons'

const mobileLabels: Partial<Record<TabId, string>> = {
  character: 'CHAR',
  weapon: 'WPN',
  skill: 'SKILL',
  stamp: 'STAMP',
  extra: 'EXTRA',
}

type BottomNavProps = {
  activeTab: TabId
  onChange: (tabId: TabId) => void
  tabs: Array<TabDefinition<TabId>>
}

export function BottomNav({ activeTab, onChange, tabs }: BottomNavProps) {
  const primaryTabs = tabs.filter((tab) => tab.id !== 'settings')

  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {primaryTabs.map((tab) => {
        const Icon = navIcons[tab.id]
        const label = mobileLabels[tab.id] ?? tab.label

        return (
          <button
            key={tab.id}
            type="button"
            className="bottom-nav__item"
            aria-current={tab.id === activeTab ? 'page' : undefined}
            aria-label={tab.label}
            onClick={() => onChange(tab.id)}
          >
            <Icon aria-hidden="true" />
            <span>{label}</span>
          </button>
        )
      })}
    </nav>
  )
}
