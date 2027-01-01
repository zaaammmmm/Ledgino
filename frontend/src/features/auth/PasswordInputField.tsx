import { Eye, EyeOff, Lock } from 'lucide-react'

interface PasswordInputFieldProps {
  id: string
  name: string
  label: string
  value: string
  onChange: (value: string) => void
  placeholder: string
  autoComplete: string
  enterKeyHint: 'next' | 'done'
  visible: boolean
  onToggleVisible: () => void
  showLabel: string
  hideLabel: string
  hasError?: boolean
}

export function PasswordInputField({
  id,
  name,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  enterKeyHint,
  visible,
  onToggleVisible,
  showLabel,
  hideLabel,
  hasError = false,
}: PasswordInputFieldProps) {
  return (
    <>
      <label htmlFor={id} className="block text-xs font-semibold text-ink">
        {label}
      </label>
      <div className="relative flex items-center">
        <Lock
          className="pointer-events-none absolute left-3.5 size-4 text-ink-muted"
          strokeWidth={1.8}
          aria-hidden="true"
        />
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          enterKeyHint={enterKeyHint}
          required
          aria-invalid={hasError || undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full min-h-12 rounded-[14px] border bg-canvas/55 pr-12 pl-10 text-base sm:text-sm text-ink placeholder:text-ink-muted/75 transition-colors focus:bg-surface ${
            hasError
              ? 'border-risk focus:border-risk'
              : 'border-input-border focus:border-accent'
          }`}
        />
        <button
          type="button"
          onClick={onToggleVisible}
          aria-pressed={visible}
          aria-label={visible ? hideLabel : showLabel}
          className="absolute right-0.5 inline-flex size-11 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
        >
          {visible ? (
            <EyeOff className="size-4" strokeWidth={1.8} aria-hidden="true" />
          ) : (
            <Eye className="size-4" strokeWidth={1.8} aria-hidden="true" />
          )}
        </button>
      </div>
    </>
  )
}
