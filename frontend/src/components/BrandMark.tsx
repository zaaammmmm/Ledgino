interface BrandMarkProps {
  tone?: 'light' | 'dark'
  size?: 'sm' | 'md'
  showWordmark?: boolean
}

export function LedginoIcon({ className = 'size-6' }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      fill="currentColor"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d="M 55.17 127.29 L 103.25 175.38 A 35 35 0 0 0 152.75 175.38 L 205.07 123.05 A 15 15 0 0 1 226.29 144.26 L 173.96 196.59 A 65 65 0 0 1 82.04 196.59 L 33.95 148.51 A 15 15 0 0 1 55.17 127.29 Z" />
      <path d="M 176.79 104.67 L 141.44 69.31 A 19 19 0 0 0 114.56 69.31 L 99.01 84.87 A 19 19 0 0 0 99.01 111.74 L 108.91 121.64 A 19 19 0 0 0 135.78 121.64 L 142.85 114.56 A 15 15 0 0 1 164.06 135.78 L 156.99 142.85 A 49 49 0 0 1 87.69 142.85 L 77.80 132.95 A 49 49 0 0 1 77.80 63.65 L 93.35 48.10 A 49 49 0 0 1 162.65 48.10 L 198.00 83.45 A 15 15 0 0 1 176.79 104.67 Z" />
    </svg>
  )
}

export function BrandMark({
  tone = 'light',
  size = 'md',
  showWordmark = true,
}: BrandMarkProps) {
  const iconSize = size === 'sm' ? 'size-6' : 'size-7'
  const textClass =
    size === 'sm'
      ? 'font-display text-lg font-bold tracking-[-0.03em]'
      : 'font-display text-xl font-bold tracking-[-0.03em]'
  const colorClass = tone === 'dark' ? 'text-on-night' : 'text-ink'

  return (
    <span className={`inline-flex items-center gap-2 ${colorClass}`}>
      <LedginoIcon className={iconSize} />
      {showWordmark && <span className={textClass}>Ledgino</span>}
    </span>
  )
}
