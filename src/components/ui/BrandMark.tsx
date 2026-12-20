type BrandMarkProps = {
  className?: string
}

export function BrandMark({ className = '' }: BrandMarkProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <path d="M12 2.5 21.5 12 12 21.5 2.5 12z" strokeWidth="1.6" />
      <path d="M12 7 17 12 12 17 7 12z" strokeWidth="1.8" />
      <path d="M12 2.5V7M12 17v4.5M2.5 12H7M17 12h4.5" strokeWidth="1.2" opacity="0.65" />
    </svg>
  )
}
