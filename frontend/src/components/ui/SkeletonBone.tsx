export function SkeletonBone({
  className = '',
  dark = false,
}: {
  className?: string
  dark?: boolean
}) {
  return (
    <span
      aria-hidden="true"
      className={`block ${dark ? 't-skeleton-dark' : 't-skeleton'} ${className}`}
    />
  )
}
