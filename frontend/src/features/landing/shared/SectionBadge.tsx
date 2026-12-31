export function SectionBadge({
  label,
  id,
  tone = 'light',
}: {
  label: string
  id?: string
  tone?: 'light' | 'dark'
}) {
  return (
    <p
      id={id}
      className={
        tone === 'dark'
          ? 'text-xs font-semibold tracking-[0.04em] text-ink/75'
          : 'text-xs font-semibold tracking-[0.04em] text-ink-muted'
      }
    >
      {label}
    </p>
  )
}
