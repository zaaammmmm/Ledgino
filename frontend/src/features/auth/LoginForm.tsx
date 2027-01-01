import { useState } from 'react'
import type { FormEvent, RefObject } from 'react'
import { ArrowRight, Mail } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import {
  isAuthGuardBypassed,
  markAccountCreated,
  sanitizeRedirectPath,
  setSessionAccountMode,
  setToken,
} from '@/lib/auth'
import {
  clearOnboardingPending,
  hasSavedUmkmProfile,
  markOnboardingPending,
} from '@/lib/umkmProfile'
import { ApiError, apiFetch } from '@/lib/http'
import type { LoginRequest, LoginResponse } from '@/types/api'
import { BrandMark } from '@/components/BrandMark'
import { PasswordInputField } from './PasswordInputField'

const DEMO_ENABLED =
  (import.meta.env.VITE_ENABLE_DEMO_LOGIN as string | undefined) === 'true'
const DEMO_EMAIL =
  (import.meta.env.VITE_DEMO_OWNER_EMAIL as string | undefined)?.trim() ?? ''
const DEMO_PASSWORD =
  (import.meta.env.VITE_DEMO_OWNER_PASSWORD as string | undefined) ?? ''
const CAN_AUTOFILL_DEMO =
  DEMO_ENABLED && DEMO_EMAIL.length > 0 && DEMO_PASSWORD.length > 0

interface LoginFormProps {
  fromPath?: string
  errorMessage: string | null
  errorRef: RefObject<HTMLDivElement | null>
  onError: (message: string | null) => void
  onSwitchToRegister: () => void
}

export function LoginForm({
  fromPath,
  errorMessage,
  errorRef,
  onError,
  onSwitchToRegister,
}: LoginFormProps) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberAccount, setRememberAccount] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  function handleAutoFillDemo() {
    setEmail(DEMO_EMAIL)
    setPassword(DEMO_PASSWORD)
    onError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    onError(null)
    setIsSubmitting(true)

    try {
      const payload: LoginRequest = {
        email: email.trim(),
        password,
      }
      const data = await apiFetch<LoginResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      const isDemoAccount = Boolean(data.owner.is_demo)
      setSessionAccountMode(isDemoAccount)
      if (rememberAccount) markAccountCreated()
      const needsOnboarding = !isDemoAccount && !hasSavedUmkmProfile()
      if (needsOnboarding) {
        markOnboardingPending()
      } else {
        clearOnboardingPending()
      }
      setToken(data.token, data.expires_at)
      const target = needsOnboarding
        ? '/onboarding'
        : sanitizeRedirectPath(fromPath)
      navigate(target, { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onError(
          CAN_AUTOFILL_DEMO
            ? 'Email atau kata sandi tidak sesuai. Tekan "Pakai Kredensial Demo" di bawah untuk mengisi akun demo.'
            : 'Email atau kata sandi tidak sesuai. Periksa kembali kredensial Anda.',
        )
      } else if (err instanceof ApiError && err.status === 429) {
        onError(err.message)
      } else if (isAuthGuardBypassed()) {
        const isDemoAccount =
          DEMO_EMAIL.length > 0 &&
          email.trim().toLowerCase() === DEMO_EMAIL.toLowerCase()
        setSessionAccountMode(isDemoAccount)
        if (rememberAccount) markAccountCreated()
        const needsOnboarding = !isDemoAccount && !hasSavedUmkmProfile()
        if (needsOnboarding) {
          markOnboardingPending()
        } else {
          clearOnboardingPending()
        }
        setToken(isDemoAccount ? 'offline-demo-session' : 'local-owner-session')
        const target = needsOnboarding
          ? '/onboarding'
          : sanitizeRedirectPath(fromPath)
        navigate(target, { replace: true })
        return
      } else {
        onError(
          err instanceof Error
            ? `Gagal menghubungi server autentikasi: ${err.message}`
            : 'Terjadi kesalahan saat masuk. Coba beberapa saat lagi.',
        )
      }
      queueMicrotask(() => errorRef.current?.focus())
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-[372px] space-y-5">
      <header className="space-y-1.5 text-left sm:text-center">
        <div className="pb-1 lg:hidden">
          <Link
            to="/"
            aria-label="Ledgino — Beranda"
            className="inline-flex items-center no-underline"
          >
            <BrandMark tone="light" size="sm" />
          </Link>
        </div>
        <h1
          id="login-heading"
          className="font-display text-[1.75rem] font-bold tracking-[-0.03em] text-ink sm:text-[2rem]"
        >
          Selamat Datang
        </h1>
        <p className="text-sm text-ink-muted">
          Masuk untuk lanjut ke{' '}
          <span className="font-semibold text-accent">Ledgino</span>.
        </p>
      </header>

      {errorMessage && (
        <div
          ref={errorRef}
          role="alert"
          tabIndex={-1}
          className="rounded-[14px] border border-risk-border bg-risk-bg px-4 py-3 text-xs font-medium leading-relaxed text-risk"
        >
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div data-auth-field="" className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="block text-xs font-semibold text-ink"
          >
            Email
          </label>
          <div className="relative flex items-center">
            <Mail
              className="pointer-events-none absolute left-3.5 size-4 text-ink-muted"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (errorMessage) onError(null)
              }}
              placeholder="nama@usaha.com"
              className="w-full min-h-12 rounded-[14px] border border-input-border bg-canvas/55 pr-4 pl-10 text-base sm:text-sm text-ink placeholder:text-ink-muted/75 transition-colors focus:border-accent focus:bg-surface"
            />
          </div>
        </div>

        <div data-auth-field="" className="space-y-1.5">
          <PasswordInputField
            id="login-password"
            name="password"
            label="Kata Sandi"
            value={password}
            onChange={(next) => {
              setPassword(next)
              if (errorMessage) onError(null)
            }}
            placeholder="Masukkan kata sandi"
            autoComplete="current-password"
            enterKeyHint="done"
            visible={showPassword}
            onToggleVisible={() => setShowPassword((prev) => !prev)}
            showLabel="Tampilkan password"
            hideLabel="Sembunyikan password"
          />
        </div>

        <div
          data-auth-field=""
          className="flex items-center justify-between gap-3 pt-0.5 text-xs"
        >
          <label className="inline-flex min-h-11 items-center gap-2 text-ink-muted">
            <input
              type="checkbox"
              checked={rememberAccount}
              onChange={(e) => setRememberAccount(e.target.checked)}
              className="size-4 rounded border-input-border accent-accent"
            />
            <span>Ingat akun ini</span>
          </label>
          <span className="text-ink-muted/80">Sesi aktif 24 jam</span>
        </div>

        <div data-auth-field="" className="pt-1">
          <button
            type="submit"
            disabled={isSubmitting}
            className="nav-btn-wipe t-press grid min-h-12 w-full grid-cols-[1fr_auto_1fr] items-center rounded-full bg-ink px-5 text-sm font-semibold text-white disabled:opacity-65"
          >
            <span aria-hidden="true" />
            <span>{isSubmitting ? 'Memproses...' : 'Masuk'}</span>
            <ArrowRight
              className="nav-btn-arrow size-4 justify-self-end"
              strokeWidth={2}
              aria-hidden="true"
            />
          </button>
        </div>
      </form>

      {CAN_AUTOFILL_DEMO && (
        <div className="space-y-3">
          <div className="flex items-center gap-3 text-xs text-ink-muted">
            <span className="h-px flex-1 bg-hairline" aria-hidden="true" />
            <span>Atau coba cepat</span>
            <span className="h-px flex-1 bg-hairline" aria-hidden="true" />
          </div>

          <button
            type="button"
            onClick={handleAutoFillDemo}
            className="nav-btn-wipe nav-btn-wipe-soft t-press inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-hairline bg-canvas px-4 text-xs font-semibold text-ink hover:border-accent/40"
          >
            <span>Pakai Kredensial Demo ({DEMO_EMAIL})</span>
          </button>
        </div>
      )}

      <p className="text-center text-xs text-ink-muted">
        Belum punya akun?{' '}
        <button
          type="button"
          onClick={onSwitchToRegister}
          className="inline-flex min-h-11 items-center px-1 font-semibold text-accent transition-colors hover:text-accent-hover hover:underline"
        >
          Daftar Akun
        </button>
      </p>
    </div>
  )
}
