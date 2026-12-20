import { ChevronUp } from 'lucide-react'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { useCountUp } from '../../hooks/useCountUp'
import { useResponsive } from '../../hooks/useResponsive'
import type { ResourceColor } from '../../types'
import { formatNumber } from '../../utils/formatter'
import { EditorialWatermark } from '../ui/EditorialWatermark'
import { MaterialIcon, type MaterialRarity, type MaterialType } from '../ui/MaterialIcon'

const rarityLabels: Record<ResourceColor, string> = {
  green: 'Green',
  blue: 'Blue',
  purple: 'Purple',
  yellow: 'Yellow',
}

export type ResultHeroData = {
  label: string
  value: number
  hint?: string
  /** Fraction of the requirement already covered, 0-1. */
  progress?: number
}

type ResultPanelProps = {
  eyebrow?: string
  hero?: ResultHeroData
  children: ReactNode
  note?: string
  watermark?: string
}

export function ResultPanel({ eyebrow = 'Output', hero, children, note, watermark }: ResultPanelProps) {
  const { isMobile } = useResponsive()
  const [expanded, setExpanded] = useState(false)
  const open = !isMobile || expanded
  const displayValue = useCountUp(hero?.value ?? 0)
  const covered =
    hero?.progress === undefined ? undefined : Math.max(0, Math.min(1, hero.progress))

  return (
    <>
      {isMobile && expanded && (
        <div
          className="result-panel__scrim"
          aria-hidden="true"
          onClick={() => setExpanded(false)}
        />
      )}

      <section
        className="panel result-panel editorial-grain"
        data-expanded={open}
        aria-label="Calculation results"
      >
        {watermark && <EditorialWatermark glyph={watermark} />}

        {isMobile && !expanded && hero ? (
          <div className="result-ribbon">
            <div className="result-ribbon__copy">
              <span className="result-ribbon__label">
                {hero.label}
                {covered !== undefined ? ` · ${Math.round(covered * 100)}% covered` : ''}
              </span>
              <div className="result-ribbon__metrics">
                <strong className="result-ribbon__value num">{formatNumber(displayValue)}</strong>
                {hero.hint && <span className="result-ribbon__hint">{hero.hint}</span>}
              </div>
            </div>
            <button
              type="button"
              className="result-panel__toggle"
              aria-expanded={false}
              onClick={() => setExpanded(true)}
            >
              Details
              <ChevronUp aria-hidden="true" />
            </button>
          </div>
        ) : (
          <>
            <header className="result-panel__head">
              <span className="result-panel__eyebrow">{eyebrow}</span>
              {isMobile ? (
                <button
                  type="button"
                  className="result-panel__toggle"
                  aria-expanded={expanded}
                  onClick={() => setExpanded(false)}
                >
                  Hide
                  <ChevronUp aria-hidden="true" className="is-open" />
                </button>
              ) : (
                <span className="result-panel__badge">Live spec</span>
              )}
            </header>

            {hero && <ResultHero {...hero} />}

            <div className="result-panel__body">
              {children}
              {note && <p className="result-panel__note">{note}</p>}
            </div>
          </>
        )}

        {isMobile && !expanded && (
          <span className="reiatsu-line result-ribbon__progress" aria-hidden="true">
            <span style={{ width: covered === undefined ? '100%' : `${covered * 100}%` }} />
          </span>
        )}
      </section>
    </>
  )
}

export function ResultHero({ label, value, hint, progress }: ResultHeroData) {
  const display = useCountUp(value)
  const covered = progress === undefined ? undefined : Math.max(0, Math.min(1, progress))

  return (
    <div className="result-hero">
      <span className="result-hero__label">{label}</span>
      <strong className="result-hero__value num">{formatNumber(display)}</strong>
      {hint && <span className="result-hero__hint">{hint}</span>}

      <span className="reiatsu-line" key={value} aria-hidden="true">
        <span style={{ width: covered === undefined ? '100%' : `${covered * 100}%` }} />
      </span>

      {covered !== undefined && (
        <span className="result-hero__progress num">{Math.round(covered * 100)}% covered</span>
      )}
    </div>
  )
}

type ResultGroupProps = {
  title: string
  action?: ReactNode
  children: ReactNode
}

export function ResultGroup({ title, action, children }: ResultGroupProps) {
  return (
    <section className="result-group">
      <header className="result-group__header">
        <h3>{title}</h3>
        {action}
      </header>
      <div className="result-group__rows">{children}</div>
    </section>
  )
}

type ResultRowProps = {
  label: string
  value: number | string
  hint?: string
  tone?: 'muted' | 'accent' | 'danger'
  material?: MaterialType
  rarity?: MaterialRarity
}

export function ResultRow({ label, value, hint, tone, material, rarity = 'neutral' }: ResultRowProps) {
  return (
    <div className="result-row" data-tone={tone}>
      <span className={`result-row__label${material ? ' result-row__label--with-icon' : ''}`}>
        {material && <MaterialIcon type={material} rarity={rarity} size="xs" />}
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <strong className="result-row__value num">
        {typeof value === 'number' ? formatNumber(value) : value}
      </strong>
    </div>
  )
}

type RarityChipItem = {
  color: ResourceColor
  value: number
  percent?: number
}

type RarityChipsProps = {
  items: RarityChipItem[]
  material?: MaterialType
  emptyLabel?: string
}

export function RarityChips({ items, material, emptyLabel = 'Nothing needed' }: RarityChipsProps) {
  const active = items.filter((item) => item.value > 0)

  if (active.length === 0) return <p className="result-empty">{emptyLabel}</p>

  return (
    <div className="rarity-chips">
      {active.map((item) => (
        <span key={item.color} className={`rarity-chip rarity-chip--${item.color}`}>
          {material ? (
            <MaterialIcon type={material} rarity={item.color} size="xs" framed={false} />
          ) : (
            <span className="rarity-chip__dot" aria-hidden="true" />
          )}
          <span className="rarity-chip__label">{rarityLabels[item.color]}</span>
          <strong className="num">{formatNumber(item.value)}</strong>
          {item.percent !== undefined && <small className="num">{item.percent.toFixed(0)}%</small>}
        </span>
      ))}
    </div>
  )
}
