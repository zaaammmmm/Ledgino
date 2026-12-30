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
          ? 'inline-flex items-center rounded-full bg-night px-3.5 py-1 text-[11px] font-semibold tracking-[0.04em] text-white'
          : 'inline-flex items-center rounded-full border border-hairline bg-surface px-3.5 py-1 text-[11px] font-semibold tracking-[0.04em] text-ink-muted'
      }
    >
      {label}
    </p>
  )
}
