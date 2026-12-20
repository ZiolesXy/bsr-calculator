import { ArrowRight } from 'lucide-react'
import type { TabId } from '../../types'

type NextStepStripProps = {
  label?: string
  description: string
  ctaLabel: string
  target: TabId
  onNavigate: (tabId: TabId) => void
}

export function NextStepStrip({
  label = 'Next step in build',
  description,
  ctaLabel,
  target,
  onNavigate,
}: NextStepStripProps) {
  return (
    <div className="next-step-strip">
      <div className="next-step-strip__copy">
        <span className="next-step-strip__label">{label}</span>
        <strong className="next-step-strip__desc">{description}</strong>
      </div>
      <button
        type="button"
        className="ui-button ui-button--solid next-step-strip__btn"
        onClick={() => onNavigate(target)}
      >
        <span>{ctaLabel}</span>
        <ArrowRight size={14} aria-hidden="true" />
      </button>
    </div>
  )
}
