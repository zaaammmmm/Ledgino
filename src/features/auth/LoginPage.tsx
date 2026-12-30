import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import gsap from 'gsap'
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from 'lucide-react'
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import {
  isAuthenticated,
  isAuthGuardBypassed,
  markAccountCreated,
  setToken,
} from '@/lib/auth'
import { ApiError, apiFetch } from '@/lib/http'
import type { LoginRequest, LoginResponse } from '@/types/api'
import { BrandMark } from '@/components/BrandMark'
import { AuthVisualPanel, type AuthVisualMode } from './AuthVisualPanel'
import { PasswordStrengthMeter } from './PasswordStrengthMeter'

const DEMO_EMAIL =
  (import.meta.env.VITE_DEMO_OWNER_EMAIL as string | undefined) ||
  'demo-juri@ledgino.local'
const DEMO_PASSWORD =
  (import.meta.env.VITE_DEMO_OWNER_PASSWORD as string | undefined) ||
  'demo-juri-ledgino'

interface LoginLocationState {
  from?: string
  sessionExpired?: boolean
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const state = (location.state as LoginLocationState | null) ?? null
  const mode: AuthVisualMode =
    searchParams.get('mode') === 'daftar' ? 'daftar' : 'masuk'
  const isRegister = mode === 'daftar'

  // Login form state
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [rememberAccount, setRememberAccount] = useState(true)
  const [showLoginPassword, setShowLoginPassword] = useState(false)

  // Register form state
  const [fullName, setFullName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [showRegPassword, setShowRegPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(
    state?.sessionExpired
      ? 'Sesi akun telah berakhir setelah 24 jam. Silakan masuk kembali untuk melanjutkan.'
      : null,
  )

  const errorRef = useRef<HTMLDivElement>(null)
  const loginPaneRef = useRef<HTMLElement>(null)
  const registerPaneRef = useRef<HTMLElement>(null)
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 1024px)').matches
      : true,
  )

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    document.title = isRegister
      ? 'Daftar Akun | Ledgino'
      : 'Masuk Akun | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [isRegister])

  // Subtle GSAP field stagger when toggling between Login & Register
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const activePane = isRegister
      ? registerPaneRef.current
      : loginPaneRef.current
    if (!activePane) return
    const fields = activePane.querySelectorAll('[data-auth-field]')
    if (fields.length === 0) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        fields,
        { opacity: 0, y: 8 },
        {
          opacity: 1,
          y: 0,
          duration: 0.34,
          stagger: 0.04,
          delay: 0.14,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        },
      )
    }, activePane)

    return () => ctx.revert()
  }, [isRegister])

  if (isAuthenticated()) {
    return <Navigate to="/dashboard" replace />
  }

  const isConfirmMismatch =
    confirmPassword.length > 0 && confirmPassword !== regPassword
  const isConfirmMatch =
    confirmPassword.length > 0 && confirmPassword === regPassword

  function handleModeChange(nextMode: AuthVisualMode) {
    setErrorMessage(null)
    if (nextMode === 'daftar') {
      setSearchParams({ mode: 'daftar' }, { replace: true })
    } else {
      setSearchParams({}, { replace: true })
    }
  }

  function handleAutoFillDemo() {
    setLoginEmail(DEMO_EMAIL)
    setLoginPassword(DEMO_PASSWORD)
    setErrorMessage(null)
    if (isRegister) handleModeChange('masuk')
  }

  async function handleLoginSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      const payload: LoginRequest = {
        email: loginEmail.trim(),
        password: loginPassword,
      }
      const data = await apiFetch<LoginResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      if (rememberAccount) markAccountCreated()
      setToken(data.token, data.expires_at)
      const target =
        state?.from && state.from !== '/login' ? state.from : '/dashboard'
      navigate(target, { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setErrorMessage(
          'Email atau kata sandi tidak sesuai. Tekan "Pakai Kredensial Demo" di bawah untuk mengisi akun demo.',
        )
      } else if (err instanceof ApiError && err.status === 429) {
        setErrorMessage(err.message)
      } else if (isAuthGuardBypassed()) {
        if (rememberAccount) markAccountCreated()
        setToken('offline-demo-session')
        const target =
          state?.from && state.from !== '/login' ? state.from : '/dashboard'
        navigate(target, { replace: true })
        return
      } else {
        setErrorMessage(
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

  function handleRegisterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    setErrorMessage(null)
    setIsSubmitting(true)

    if (fullName.trim().length < 2) {
      setErrorMessage('Isi nama lengkap minimal 2 karakter.')
      setIsSubmitting(false)
      queueMicrotask(() => errorRef.current?.focus())
      return
    }
    if (regPassword.length < 6) {
      setErrorMessage('Password minimal 6 karakter.')
      setIsSubmitting(false)
      queueMicrotask(() => errorRef.current?.focus())
      return
    }
    if (regPassword !== confirmPassword) {
      setErrorMessage('Konfirmasi password belum cocok.')
      setIsSubmitting(false)
      queueMicrotask(() => errorRef.current?.focus())
      return
    }
    if (!acceptedTerms) {
      setErrorMessage('Centang persetujuan Syarat & Ketentuan terlebih dahulu.')
      setIsSubmitting(false)
      queueMicrotask(() => errorRef.current?.focus())
      return
    }

    // Local signup until backend POST /api/auth/register exists; launches 4-step UMKM setup wizard
    markAccountCreated()
    setToken('local-owner-session')
    setIsSubmitting(false)
    navigate('/dashboard?setup=1', { replace: true })
  }

  const loginFormContent = (
    <div className="mx-auto w-full max-w-[372px] space-y-5">
      <header className="space-y-1.5 text-left sm:text-center">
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

      {!isRegister && errorMessage && (
        <div
          ref={errorRef}
          role="alert"
          tabIndex={-1}
          className="rounded-[14px] border border-risk-border bg-risk-bg px-4 py-3 text-xs font-medium leading-relaxed text-risk"
        >
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleLoginSubmit} className="space-y-3.5">
        <div data-auth-field="">
          <label htmlFor="login-email" className="sr-only">
            Alamat email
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
              value={loginEmail}
              onChange={(e) => {
                setLoginEmail(e.target.value)
                if (errorMessage) setErrorMessage(null)
              }}
              placeholder="Alamat email"
              className="w-full min-h-12 rounded-[14px] border border-input-border bg-canvas/55 pr-4 pl-10 text-base sm:text-sm text-ink placeholder:text-ink-muted/75 transition-colors focus:border-accent focus:bg-surface"
            />
          </div>
        </div>

        <div data-auth-field="">
          <label htmlFor="login-password" className="sr-only">
            Password
          </label>
          <div className="relative flex items-center">
            <Lock
              className="pointer-events-none absolute left-3.5 size-4 text-ink-muted"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <input
              id="login-password"
              name="password"
              type={showLoginPassword ? 'text' : 'password'}
              autoComplete="current-password"
              enterKeyHint="done"
              required
              value={loginPassword}
              onChange={(e) => {
                setLoginPassword(e.target.value)
                if (errorMessage) setErrorMessage(null)
              }}
              placeholder="Password"
              className="w-full min-h-12 rounded-[14px] border border-input-border bg-canvas/55 pr-12 pl-10 text-base sm:text-sm text-ink placeholder:text-ink-muted/75 transition-colors focus:border-accent focus:bg-surface"
            />
            <button
              type="button"
              onClick={() => setShowLoginPassword((prev) => !prev)}
              aria-pressed={showLoginPassword}
              aria-label={
                showLoginPassword ? 'Sembunyikan password' : 'Tampilkan password'
              }
              className="absolute right-1.5 inline-flex size-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
            >
              {showLoginPassword ? (
                <EyeOff className="size-4" strokeWidth={1.8} aria-hidden="true" />
              ) : (
                <Eye className="size-4" strokeWidth={1.8} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div data-auth-field="" className="flex items-center justify-between gap-3 pt-0.5 text-xs">
          <label className="inline-flex items-center gap-2 text-ink-muted">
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

      <p className="text-center text-xs text-ink-muted">
        Belum punya akun?{' '}
        <button
          type="button"
          onClick={() => handleModeChange('daftar')}
          className="font-semibold text-accent transition-colors hover:text-accent-hover hover:underline"
        >
          Daftar Akun
        </button>
      </p>
    </div>
  )

  const registerFormContent = (
    <div className="mx-auto w-full max-w-[372px] space-y-5">
      <header className="space-y-1.5 text-left sm:text-center">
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

      {isRegister && errorMessage && (
        <div
          ref={errorRef}
          role="alert"
          tabIndex={-1}
          className="rounded-[14px] border border-risk-border bg-risk-bg px-4 py-3 text-xs font-medium leading-relaxed text-risk"
        >
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleRegisterSubmit} className="space-y-3">
        <div data-auth-field="">
          <label htmlFor="register-fullname" className="sr-only">
            Nama lengkap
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
                if (errorMessage) setErrorMessage(null)
              }}
              placeholder="Nama lengkap"
              className="w-full min-h-12 rounded-[14px] border border-input-border bg-canvas/55 pr-4 pl-10 text-base sm:text-sm text-ink placeholder:text-ink-muted/75 transition-colors focus:border-accent focus:bg-surface"
            />
          </div>
        </div>

        <div data-auth-field="">
          <label htmlFor="register-email" className="sr-only">
            Email pengguna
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
              value={regEmail}
              onChange={(e) => {
                setRegEmail(e.target.value)
                if (errorMessage) setErrorMessage(null)
              }}
              placeholder="Email pengguna"
              className="w-full min-h-12 rounded-[14px] border border-input-border bg-canvas/55 pr-4 pl-10 text-base sm:text-sm text-ink placeholder:text-ink-muted/75 transition-colors focus:border-accent focus:bg-surface"
            />
          </div>
        </div>

        <div data-auth-field="" className="space-y-2">
          <label htmlFor="register-password" className="sr-only">
            Password
          </label>
          <div className="relative flex items-center">
            <Lock
              className="pointer-events-none absolute left-3.5 size-4 text-ink-muted"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <input
              id="register-password"
              name="password"
              type={showRegPassword ? 'text' : 'password'}
              autoComplete="new-password"
              enterKeyHint="next"
              required
              value={regPassword}
              onChange={(e) => {
                setRegPassword(e.target.value)
                if (errorMessage) setErrorMessage(null)
              }}
              placeholder="Password"
              className="w-full min-h-12 rounded-[14px] border border-input-border bg-canvas/55 pr-12 pl-10 text-base sm:text-sm text-ink placeholder:text-ink-muted/75 transition-colors focus:border-accent focus:bg-surface"
            />
            <button
              type="button"
              onClick={() => setShowRegPassword((prev) => !prev)}
              aria-pressed={showRegPassword}
              aria-label={
                showRegPassword ? 'Sembunyikan password' : 'Tampilkan password'
              }
              className="absolute right-1.5 inline-flex size-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
            >
              {showRegPassword ? (
                <EyeOff className="size-4" strokeWidth={1.8} aria-hidden="true" />
              ) : (
                <Eye className="size-4" strokeWidth={1.8} aria-hidden="true" />
              )}
            </button>
          </div>

          <PasswordStrengthMeter password={regPassword} />
        </div>

        <div data-auth-field="" className="space-y-1.5">
          <label htmlFor="register-confirm-password" className="sr-only">
            Konfirmasi password
          </label>
          <div className="relative flex items-center">
            <Lock
              className="pointer-events-none absolute left-3.5 size-4 text-ink-muted"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <input
              id="register-confirm-password"
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              enterKeyHint="done"
              required
              aria-invalid={isConfirmMismatch || undefined}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value)
                if (errorMessage) setErrorMessage(null)
              }}
              placeholder="Konfirmasi password"
              className={`w-full min-h-12 rounded-[14px] border bg-canvas/55 pr-12 pl-10 text-base sm:text-sm text-ink placeholder:text-ink-muted/75 transition-colors focus:bg-surface ${
                isConfirmMismatch
                  ? 'border-risk focus:border-risk'
                  : 'border-input-border focus:border-accent'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-pressed={showConfirmPassword}
              aria-label={
                showConfirmPassword
                  ? 'Sembunyikan konfirmasi password'
                  : 'Tampilkan konfirmasi password'
              }
              className="absolute right-1.5 inline-flex size-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
            >
              {showConfirmPassword ? (
                <EyeOff className="size-4" strokeWidth={1.8} aria-hidden="true" />
              ) : (
                <Eye className="size-4" strokeWidth={1.8} aria-hidden="true" />
              )}
            </button>
          </div>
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
          <label className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-muted">
            <input
              id="register-terms"
              name="acceptedTerms"
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => {
                setAcceptedTerms(e.target.checked)
                if (errorMessage) setErrorMessage(null)
              }}
              className="mt-0.5 size-4 shrink-0 rounded border-input-border accent-accent"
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
          onClick={() => handleModeChange('masuk')}
          className="font-semibold text-accent transition-colors hover:text-accent-hover hover:underline"
        >
          Masuk
        </button>
      </p>
    </div>
  )

  return (
    <div className="landing-font-unified relative flex min-h-dvh flex-col bg-canvas text-ink">
      {/* Top Bar: Mobile shows Back + BrandMark cleanly; Desktop keeps Back + Pill Switcher */}
      <div className="mx-auto flex w-full max-w-[1060px] items-center justify-between gap-2 px-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] sm:px-6 lg:pt-7">
        <Link
          to="/"
          className="t-press inline-flex min-h-11 lg:min-h-10 items-center gap-2 rounded-full border border-hairline bg-surface px-4 text-xs font-semibold text-ink-muted no-underline transition-colors hover:border-ink/25 hover:text-ink"
        >
          <ArrowLeft className="size-3.5" strokeWidth={2} aria-hidden="true" />
          <span className="sm:hidden">Beranda</span>
          <span className="hidden sm:inline">Kembali ke Beranda</span>
        </Link>

        {/* Mobile BrandMark on right (Mode switcher sits right above form in thumb zone) */}
        <Link
          to="/"
          aria-label="Ledgino — Beranda"
          className="inline-flex min-h-11 items-center no-underline lg:hidden"
        >
          <BrandMark tone="light" size="sm" />
        </Link>

        {/* Desktop Mode Pill Switcher (Sliding indicator synced with curtain) */}
        <div
          role="tablist"
          aria-label="Pilih mode autentikasi"
          className="relative hidden lg:grid grid-cols-2 rounded-full border border-hairline bg-surface p-1"
        >
          <span
            aria-hidden="true"
            style={{
              transform: isRegister
                ? 'translate3d(100%, 0, 0)'
                : 'translate3d(0%, 0, 0)',
            }}
            className="t-auth-curtain pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-ink"
          />
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            onClick={() => handleModeChange('masuk')}
            className={`relative z-10 min-h-9 rounded-full px-4 text-xs font-semibold transition-colors duration-200 ${
              !isRegister ? 'text-white' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            onClick={() => handleModeChange('daftar')}
            className={`relative z-10 min-h-9 rounded-full px-4 text-xs font-semibold transition-colors duration-200 ${
              isRegister ? 'text-white' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Daftar
          </button>
        </div>
      </div>

      <main className="mx-auto flex w-full max-w-[1060px] flex-1 items-start lg:items-center justify-center px-4 py-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-6 lg:py-8">
        {!isDesktop ? (
          /* Mobile & Tablet Layout (< 1024px): Compact 3D Banner + Thumb-Zone Sliding Switch + Horizontal Form Track */
          <div className="w-full max-w-[460px] overflow-hidden rounded-[24px] border border-hairline bg-surface p-4 shadow-[0_18px_44px_rgba(15,23,42,0.07)] sm:p-5 space-y-4">
            <AuthVisualPanel
              mode={mode}
              onSwitchMode={handleModeChange}
              compact
            />

            {/* Full-width Thumb-Ready Sliding Segmented Switch (48px tall) */}
            <div
              role="tablist"
              aria-label="Pilih Masuk atau Daftar"
              className="relative grid grid-cols-2 rounded-full border border-hairline bg-canvas p-1"
            >
              <span
                aria-hidden="true"
                style={{
                  transform: isRegister
                    ? 'translate3d(100%, 0, 0)'
                    : 'translate3d(0%, 0, 0)',
                }}
                className="t-auth-curtain pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-ink shadow-[0_2px_8px_rgba(15,23,42,0.16)]"
              />
              <button
                type="button"
                role="tab"
                aria-selected={!isRegister}
                onClick={() => handleModeChange('masuk')}
                className={`t-press relative z-10 min-h-11 rounded-full text-sm font-semibold transition-colors duration-200 ${
                  !isRegister ? 'text-white' : 'text-ink-muted hover:text-ink'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isRegister}
                onClick={() => handleModeChange('daftar')}
                className={`t-press relative z-10 min-h-11 rounded-full text-sm font-semibold transition-colors duration-200 ${
                  isRegister ? 'text-white' : 'text-ink-muted hover:text-ink'
                }`}
              >
                Daftar Akun
              </button>
            </div>

            {/* Horizontal Sliding Form Track on Mobile (Matches Desktop Curtain Feel) */}
            <div className="overflow-hidden">
              <div
                style={{
                  transform: isRegister
                    ? 'translate3d(-50%, 0, 0)'
                    : 'translate3d(0%, 0, 0)',
                }}
                className="t-auth-curtain flex w-[200%] items-start"
              >
                <section
                  aria-labelledby="login-heading"
                  aria-hidden={isRegister}
                  inert={isRegister}
                  className="w-1/2 shrink-0 px-0.5 pt-1"
                >
                  {loginFormContent}
                </section>
                <section
                  aria-labelledby="register-heading"
                  aria-hidden={!isRegister}
                  inert={!isRegister}
                  className="w-1/2 shrink-0 px-0.5 pt-1"
                >
                  {registerFormContent}
                </section>
              </div>
            </div>
          </div>
        ) : (
          /* Desktop Dual-Panel Sliding Stage (lg+):
              - Login mode: Form on LEFT, Visual Curtain on RIGHT (translateX 100%)
              - Register mode: Visual Curtain glides smoothly RIGHT -> LEFT (translateX 0%), Register Form reveals on RIGHT */
          <div className="relative grid w-full min-h-[630px] grid-cols-2 overflow-hidden rounded-[28px] border border-hairline bg-surface shadow-[0_24px_60px_rgba(15,23,42,0.08)]">
            {/* Left Half: Login Form */}
            <section
              ref={loginPaneRef}
              aria-labelledby="login-heading"
              aria-hidden={isRegister}
              inert={isRegister}
              className={`t-auth-form-pane flex flex-col justify-center px-10 py-10 xl:px-12 ${
                isRegister
                  ? 'pointer-events-none -translate-x-8 opacity-0'
                  : 'pointer-events-auto translate-x-0 opacity-100'
              }`}
            >
              {loginFormContent}
            </section>

            {/* Right Half: Register Form */}
            <section
              ref={registerPaneRef}
              aria-labelledby="register-heading"
              aria-hidden={!isRegister}
              inert={!isRegister}
              className={`t-auth-form-pane flex flex-col justify-center px-10 py-10 xl:px-12 ${
                isRegister
                  ? 'pointer-events-auto translate-x-0 opacity-100'
                  : 'pointer-events-none translate-x-8 opacity-0'
              }`}
            >
              {registerFormContent}
            </section>

            {/* Sliding Visual Hero Curtain (Right on Login -> glides to Left on Register) */}
            <div
              style={{
                transform: isRegister
                  ? 'translate3d(0%, 0, 0)'
                  : 'translate3d(100%, 0, 0)',
              }}
              className="t-auth-curtain absolute inset-y-3 left-3 z-20 w-[calc(50%-0.75rem)]"
            >
              <AuthVisualPanel
                mode={mode}
                onSwitchMode={handleModeChange}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
