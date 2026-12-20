import { memo } from 'react'

type EditorialWatermarkProps = {
  glyph: string
  className?: string
}

/**
 * Lightweight, pointer-events-none editorial background watermark
 * with subtle diagonal slash lines for Sticky Output panels.
 */
export const EditorialWatermark = memo(function EditorialWatermark({
  glyph,
  className = '',
}: EditorialWatermarkProps) {
  return (
    <div className={`editorial-watermark ${className}`.trim()} aria-hidden="true">
      <svg
        className="editorial-watermark__lines"
        viewBox="0 0 180 120"
        fill="none"
        preserveAspectRatio="none"
      >
        <path d="M24 120 144 0M56 120 176 0" stroke="currentColor" strokeWidth="1" />
      </svg>
      <span className="editorial-watermark__glyph">{glyph}</span>
    </div>
  )
})
