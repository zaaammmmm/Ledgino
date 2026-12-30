export interface PasswordStrength {
  level: 1 | 2 | 3
  label: 'Lemah' | 'Medium' | 'Kuat'
  barClass: string
  textClass: string
  hint: string
}

function getPasswordStrength(value: string): PasswordStrength {
  const hasLower = /[a-z]/.test(value)
  const hasUpper = /[A-Z]/.test(value)
  const hasDigit = /\d/.test(value)
  const hasSymbol = /[^A-Za-z0-9]/.test(value)
  const variety = [hasLower && hasUpper, hasDigit, hasSymbol].filter(Boolean).length

  if (value.length >= 10 && variety >= 2) {
    return {
      level: 3,
      label: 'Kuat',
      barClass: 'bg-safe',
      textClass: 'text-safe',
      hint: 'Kombinasi karakter sudah kuat.',
    }
  }
  if (value.length >= 8 && variety === 3) {
    return {
      level: 3,
      label: 'Kuat',
      barClass: 'bg-safe',
      textClass: 'text-safe',
      hint: 'Kombinasi karakter sudah kuat.',
    }
  }
  if (value.length >= 8 && variety >= 1) {
    return {
      level: 2,
      label: 'Medium',
      barClass: 'bg-[#d97706]',
      textClass: 'text-wait',
      hint: 'Tambahkan huruf besar, angka, atau simbol agar kuat.',
    }
  }
  return {
    level: 1,
    label: 'Lemah',
    barClass: 'bg-risk',
    textClass: 'text-risk',
    hint: 'Gunakan min. 8 karakter dengan campuran huruf & angka.',
  }
}

interface PasswordStrengthMeterProps {
  password: string
}

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  if (password.length === 0) return null
  const strength = getPasswordStrength(password)

  return (
    <div aria-live="polite" className="space-y-1.5 px-0.5">
      <div className="flex items-center gap-2">
        <div className="grid flex-1 grid-cols-3 gap-1.5" aria-hidden="true">
          {[1, 2, 3].map((step) => (
            <span
              key={step}
              className={`h-1.5 rounded-full transition-colors duration-200 ${
                step <= strength.level ? strength.barClass : 'bg-ink/10'
              }`}
            />
          ))}
        </div>
        <span
          className={`text-[11px] font-semibold tabular-nums ${strength.textClass}`}
        >
          {strength.label}
        </span>
      </div>
      <p className="text-[11px] text-ink-muted">{strength.hint}</p>
    </div>
  )
}
