export function SectionBadge({
  label,
  id,
}: {
  label: string
  id?: string
}) {
  return (
    <p
      id={id}
      className="inline-flex items-center bg-ink px-2.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-white"
    >
      {label}
    </p>
  )
}
