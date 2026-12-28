interface BrandMarkProps {
  tone?: 'light' | 'dark'
  size?: 'sm' | 'md'
}

export function BrandMark({ tone = 'light', size = 'md' }: BrandMarkProps) {
  const starSize = size === 'sm' ? 'size-3.5' : 'size-4'
  const textClass =
    size === 'sm'
      ? 'font-display text-lg font-bold tracking-[-0.03em]'
      : 'font-display text-xl font-bold tracking-[-0.03em]'

  return (
    <span className="inline-flex items-center gap-2">
      <span
        aria-hidden="true"
        className={`wayfarer-star ${starSize} ${
          tone === 'dark' ? 'bg-focus-dark' : 'bg-accent'
        }`}
      />
      <span
        className={`${textClass} ${
          tone === 'dark' ? 'text-on-night' : 'text-ink'
        }`}
      >
        Ledgino
      </span>
    </span>
  )
}
