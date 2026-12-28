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
      className="inline-flex items-center gap-2 bg-ink px-2.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-white"
    >
      <span
        aria-hidden="true"
        className="inline-block size-1.5 shrink-0 bg-[#38bdf8]"
      />
      <span>{label}</span>
    </p>
  )
}
