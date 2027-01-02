import { useState } from 'react'
import type { FormEvent, RefObject } from 'react'
import { ArrowRight, Mail, User } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { resetTourSeen } from '@/data/dashboard/onboardingTourSteps'
import {
  isAuthGuardBypassed,
  markAccountCreated,
  setSessionAccountMode,
  setToken,
} from '@/lib/auth'
import { ApiError, apiFetch } from '@/lib/http'
import { clearUmkmProfile, markOnboardingPending } from '@/lib/umkmProfile'
import type { LoginResponse, RegisterRequest } from '@/types/api'
import { BrandMark } from '@/components/BrandMark'
import { PasswordInputField } from './PasswordInputField'
import { PasswordStrengthMeter } from './PasswordStrengthMeter'

interface RegisterFormProps {
  errorMessage: string | null
  errorRef: RefObject<HTMLDivElement | null>
  onError: (message: string | null) => void
  onSwitchToLogin: () => void
}

export function RegisterForm({
  errorMessage,
  errorRef,
  onError,
  onSwitchToLogin,
}: RegisterFormProps) {
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isConfirmMismatch =
    confirmPassword.length > 0 && confirmPassword !== password
  const isConfirmMatch =
    confirmPassword.length > 0 && confirmPassword === password

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    onError(null)
    setIsSubmitting(true)

    let validationError: string | null = null
    if (fullName.trim().length < 2) {
      validationError = 'Isi nama lengkap minimal 2 karakter.'
    } else if (password.length < 8 || password.length > 128) {
      validationError = 'Kata sandi minimal 8 karakter dan maksimal 128 karakter.'
    } else if (password !== confirmPassword) {
      validationError = 'Konfirmasi password belum cocok.'
    } else if (!acceptedTerms) {
      validationError = 'Centang persetujuan Syarat & Ketentuan terlebih dahulu.'
    }

    if (validationError) {
      onError(validationError)
      setIsSubmitting(false)
      queueMicrotask(() => errorRef.current?.focus())
      return
    }

    const payload: RegisterRequest = {
      full_name: fullName.trim(),
      email: email.trim(),
      password,
    }

    try {
      const data = await apiFetch<LoginResponse>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      clearUmkmProfile()
      setSessionAccountMode(false)
      markAccountCreated()
      markOnboardingPending()
      resetTourSeen()
      setToken(data.token, data.expires_at)
      navigate('/onboarding', { replace: true })
    } catch (err) {
      if (err instanceof ApiError && (err.status === 400 || err.status === 409 || err.status === 429)) {
        onError(err.message)
      } else if (isAuthGuardBypassed()) {
        clearUmkmProfile()
        setSessionAccountMode(false)
        markAccountCreated()
        markOnboardingPending()
        resetTourSeen()
        setToken('local-owner-session')
        navigate('/onboarding', { replace: true })
        return
      } else {
        onError(
          err instanceof Error
            ? `Gagal mendaftarkan akun: ${err.message}`
            : 'Terjadi kesalahan saat mendaftar. Coba beberapa saat lagi.',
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
            aria-label="Ledgino, Beranda"
            className="inline-flex items-center no-underline"
          >
            <BrandMark tone="light" size="sm" />
          </Link>
        </div>
        <h1
          id="register-heading"
          className="font-display text-[1.75rem] font-bold tracking-[-0.03em] text-ink sm:text-[2rem]"
        >
          Buat Buku Kas
        </h1>
        <p className="text-sm text-ink-muted">
          Siapkan akun dapur Anda di{' '}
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

      <form onSubmit={handleSubmit} className="space-y-3">
        <div data-auth-field="" className="space-y-1.5">
          <label
            htmlFor="register-fullname"
            className="block text-xs font-semibold text-ink"
          >
            Nama Lengkap
          </label>
          <div className="relative flex items-center">
            <User
              className="pointer-events-none absolute left-3.5 size-4 text-ink-muted"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <input
              id="register-fullname"
              name="fullName"
              type="text"
              autoComplete="name"
              enterKeyHint="next"
              required
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value)
                if (errorMessage) onError(null)
              }}
              placeholder="Contoh: Sari Wulandari"
              className="w-full min-h-12 rounded-[14px] border border-input-border bg-canvas/55 pr-4 pl-10 text-base sm:text-sm text-ink placeholder:text-ink-muted/75 transition-colors focus:border-accent focus:bg-surface"
            />
          </div>
        </div>

        <div data-auth-field="" className="space-y-1.5">
          <label
            htmlFor="register-email"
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
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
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
            id="register-password"
            name="password"
            label="Kata Sandi"
            value={password}
            onChange={(next) => {
              setPassword(next)
              if (errorMessage) onError(null)
            }}
            placeholder="Minimal 8 karakter"
            autoComplete="new-password"
            enterKeyHint="next"
            visible={showPassword}
            onToggleVisible={() => setShowPassword((prev) => !prev)}
            showLabel="Tampilkan password"
            hideLabel="Sembunyikan password"
          />
          <PasswordStrengthMeter password={password} />
        </div>

        <div data-auth-field="" className="space-y-1.5">
          <PasswordInputField
            id="register-confirm-password"
            name="confirmPassword"
            label="Konfirmasi Kata Sandi"
            value={confirmPassword}
            onChange={(next) => {
              setConfirmPassword(next)
              if (errorMessage) onError(null)
            }}
            placeholder="Ulangi kata sandi"
            autoComplete="new-password"
            enterKeyHint="done"
            visible={showConfirmPassword}
            onToggleVisible={() => setShowConfirmPassword((prev) => !prev)}
            showLabel="Tampilkan konfirmasi password"
            hideLabel="Sembunyikan konfirmasi password"
            hasError={isConfirmMismatch}
          />
          {isConfirmMismatch && (
            <p role="status" className="px-0.5 text-[11px] font-medium text-risk">
              Konfirmasi password belum cocok.
            </p>
          )}
          {isConfirmMatch && (
            <p role="status" className="px-0.5 text-[11px] font-medium text-safe">
              Password cocok.
            </p>
          )}
        </div>

        <div data-auth-field="" className="pt-0.5">
          <label className="flex min-h-11 items-center gap-2.5 text-xs leading-relaxed text-ink-muted">
            <input
              id="register-terms"
              name="acceptedTerms"
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => {
                setAcceptedTerms(e.target.checked)
                if (errorMessage) onError(null)
              }}
              className="size-4 shrink-0 rounded border-input-border accent-accent"
            />
            <span>
              Saya menyetujui{' '}
              <Link
                to="/syarat-ketentuan"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-accent underline hover:text-accent-hover"
              >
                Syarat &amp; Ketentuan
              </Link>{' '}
              layanan Ledgino.
            </span>
          </label>
        </div>

        <div data-auth-field="" className="pt-1.5">
          <button
            type="submit"
            disabled={isSubmitting}
            className="nav-btn-wipe t-press grid min-h-12 w-full grid-cols-[1fr_auto_1fr] items-center rounded-full bg-ink px-5 text-sm font-semibold text-white disabled:opacity-65"
          >
            <span aria-hidden="true" />
            <span>{isSubmitting ? 'Memproses...' : 'Buat Akun'}</span>
            <ArrowRight
              className="nav-btn-arrow size-4 justify-self-end"
              strokeWidth={2}
              aria-hidden="true"
            />
          </button>
        </div>
      </form>

      <p className="text-center text-xs text-ink-muted">
        Sudah punya akun?{' '}
        <button
          type="button"
          onClick={onSwitchToLogin}
          className="inline-flex min-h-11 items-center px-1 font-semibold text-accent transition-colors hover:text-accent-hover hover:underline"
        >
          Masuk
        </button>
      </p>
    </div>
  )
}
