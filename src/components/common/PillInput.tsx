import type { ResourceColor } from '../../types'
import { MaterialIcon, type MaterialType } from '../ui/MaterialIcon'

type PillInputProps = {
  label: string
  color: ResourceColor
  material?: MaterialType
  value: number
  onChange: (value: number) => void
}

export function PillInput({ label, color, material, value, onChange }: PillInputProps) {
  return (
    <label className={`ui-field pill-field pill-input--${color}`}>
      <span className="ui-field__label">
        {material ? (
          <MaterialIcon type={material} rarity={color} size="xs" />
        ) : (
          <span className="rarity-dot" aria-hidden="true" />
        )}
        {label}
      </span>
      <input
        className="ui-input pill-input"
        type="number"
        min="0"
        inputMode="numeric"
        value={value}
        onChange={(event) => onChange(Number(event.target.value) || 0)}
      />
    </label>
  )
}
