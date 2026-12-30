import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  isAuthenticated,
  isAuthGuardBypassed,
  markAccountCreated,
  setToken,
} from '@/lib/auth'
import { ApiError, apiFetch } from '@/lib/http'
import type { LoginRequest, LoginResponse } from '@/types/api'
import { AuthVisualPanel } from './AuthVisualPanel'
import { PasswordStrengthMeter } from './PasswordStrengthMeter'

const DEMO_EMAIL =
  (import.meta.env.VITE_DEMO_OWNER_EMAIL as string | undefined) ||
  'demo-juri@ledgino.local'
const DEMO_PASSWORD =
  (import.meta.env.VITE_DEMO_OWNER_PASSWORD as string | undefined) ||
  'demo-juri-ledgino'

type AuthMode = 'masuk' | 'daftar'

interface LoginLocationState {
  from?: string
  sessionExpired?: boolean
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const state = (location.state as LoginLocationState | null) ?? null
  const mode: AuthMode = searchParams.get('mode') === 'daftar' ? 'daftar' : 'masuk'

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [rememberAccount, setRememberAccount] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(
    state?.sessionExpired
      ? 'Sesi akun telah berakhir setelah 24 jam. Silakan masuk kembali untuk melanjutkan.'
      : null,
  )

  const emailRef = useRef<HTMLInputElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.title =
      mode === 'daftar' ? 'Daftar Akun | Ledgino' : 'Masuk Akun | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [mode])

  if (isAuthenticated()) {
    return <Navigate to="/dashboard" replace />
  }

  const isConfirmMismatch =
    mode === 'daftar' && confirmPassword.length > 0 && confirmPassword !== password
  const isConfirmMatch =
    mode === 'daftar' && confirmPassword.length > 0 && confirmPassword === password

  function handleModeChange(nextMode: AuthMode) {
    setErrorMessage(null)
    setConfirmPassword('')
    if (nextMode === 'daftar') {
      setSearchParams({ mode: 'daftar' }, { replace: true })
    } else {
      setSearchParams({}, { replace: true })
    }
  }

  function handleAutoFillDemo() {
    setEmail(DEMO_EMAIL)
    setPassword(DEMO_PASSWORD)
    setErrorMessage(null)
    if (mode !== 'masuk') handleModeChange('masuk')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    setErrorMessage(null)
    setIsSubmitting(true)

    if (mode === 'daftar') {
      if (fullName.trim().length < 2) {
        setErrorMessage('Isi nama lengkap minimal 2 karakter.')
        setIsSubmitting(false)
        queueMicrotask(() => errorRef.current?.focus())
        return
      }
      if (password.length < 6) {
        setErrorMessage('Password minimal 6 karakter.')
        setIsSubmitting(false)
        queueMicrotask(() => errorRef.current?.focus())
        return
      }
      if (password !== confirmPassword) {
        setErrorMessage('Konfirmasi password belum cocok.')
        setIsSubmitting(false)
        queueMicrotask(() => errorRef.current?.focus())
        return
      }

      // ponytail: local signup flags returning account until backend POST /api/auth/register exists
      markAccountCreated()
      setToken('local-owner-session')
      setIsSubmitting(false)
      navigate('/dashboard', { replace: true })
      return
    }

    try {
      const payload: LoginRequest = { email: email.trim(), password }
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

  return (
    <div className="landing-font-unified relative flex min-h-dvh flex-col bg-canvas text-ink">
      <div className="mx-auto flex w-full max-w-[1040px] items-center justify-between px-4 pt-5 sm:px-6 lg:pt-7">
        <Link
          to="/"
          className="t-press inline-flex min-h-10 items-center gap-2 rounded-full border border-hairline bg-surface px-4 text-xs font-semibold text-ink-muted no-underline transition-colors hover:border-ink/25 hover:text-ink"
        >
          <ArrowLeft className="size-3.5" strokeWidth={2} aria-hidden="true" />
          <span>Kembali ke Beranda</span>
        </Link>
      </div>

      <main className="mx-auto flex w-full max-w-[1040px] flex-1 items-center justify-center px-4 py-6 sm:px-6 lg:py-8">
        <div className="grid w-full grid-cols-1 overflow-hidden rounded-[28px] border border-hairline bg-surface p-2.5 shadow-[0_24px_60px_rgba(15,23,42,0.08)] sm:p-3 lg:min-h-[590px] lg:grid-cols-12">
          <AuthVisualPanel />

          <section
            aria-labelledby="login-heading"
            className="flex flex-col justify-center px-5 py-7 sm:px-10 sm:py-10 lg:col-span-6 lg:px-12"
          >
            <div className="mx-auto w-full max-w-[372px] space-y-6">
              <header className="space-y-1.5 text-center">
                <h1
                  id="login-heading"
                  className="font-display text-[1.75rem] font-bold tracking-[-0.03em] text-ink sm:text-[2rem]"
                >
                  {mode === 'daftar' ? 'Buat Buku Kas' : 'Selamat Datang'}
                </h1>
                <p className="text-sm text-ink-muted">
                  {mode === 'daftar' ? (
                    <>
                      Siapkan akun dapur Anda di{' '}
                      <span className="font-semibold text-accent">Ledgino</span>.
                    </>
                  ) : (
                    <>
                      Masuk untuk lanjut ke{' '}
                      <span className="font-semibold text-accent">Ledgino</span>.
                    </>
                  )}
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
                {mode === 'daftar' && (
                  <div>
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
                        className="w-full min-h-12 rounded-[14px] border border-input-border bg-canvas/55 pr-4 pl-10 text-sm text-ink placeholder:text-ink-muted/75 transition-colors focus:border-accent focus:bg-surface"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="login-email" className="sr-only">
                    {mode === 'daftar' ? 'Email pengguna' : 'Alamat email'}
                  </label>
                  <div className="relative flex items-center">
                    <Mail
                      className="pointer-events-none absolute left-3.5 size-4 text-ink-muted"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <input
                      ref={emailRef}
                      id="login-email"
                      name="email"
                      type="email"
                      autoComplete={mode === 'daftar' ? 'email' : 'username'}
                      spellCheck={false}
                      enterKeyHint="next"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        if (errorMessage) setErrorMessage(null)
                      }}
                      placeholder={mode === 'daftar' ? 'Email pengguna' : 'Alamat email'}
                      className="w-full min-h-12 rounded-[14px] border border-input-border bg-canvas/55 pr-4 pl-10 text-sm text-ink placeholder:text-ink-muted/75 transition-colors focus:border-accent focus:bg-surface"
                    />
                  </div>
                </div>

                <div className="space-y-2">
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
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={
                        mode === 'daftar' ? 'new-password' : 'current-password'
                      }
                      enterKeyHint={mode === 'daftar' ? 'next' : 'done'}
                      required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value)
                        if (errorMessage) setErrorMessage(null)
                      }}
                      placeholder="Password"
                      className="w-full min-h-12 rounded-[14px] border border-input-border bg-canvas/55 pr-12 pl-10 text-sm text-ink placeholder:text-ink-muted/75 transition-colors focus:border-accent focus:bg-surface"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-pressed={showPassword}
                      aria-label={
                        showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                      }
                      className="absolute right-1.5 inline-flex size-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" strokeWidth={1.8} aria-hidden="true" />
                      ) : (
                        <Eye className="size-4" strokeWidth={1.8} aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  {mode === 'daftar' && <PasswordStrengthMeter password={password} />}
                </div>

                {mode === 'daftar' && (
                  <div className="space-y-1.5">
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
                        className={`w-full min-h-12 rounded-[14px] border bg-canvas/55 pr-12 pl-10 text-sm text-ink placeholder:text-ink-muted/75 transition-colors focus:bg-surface ${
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
                )}

                {mode === 'masuk' && (
                  <div className="flex items-center justify-between gap-3 pt-0.5 text-xs">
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
                )}

                <div className="pt-1.5">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="nav-btn-wipe t-press grid min-h-12 w-full grid-cols-[1fr_auto_1fr] items-center rounded-full bg-ink px-5 text-sm font-semibold text-white disabled:opacity-65"
                  >
                    <span aria-hidden="true" />
                    <span>
                      {isSubmitting
                        ? 'Memproses...'
                        : mode === 'daftar'
                          ? 'Buat Akun'
                          : 'Masuk'}
                    </span>
                    <ArrowRight
                      className="nav-btn-arrow size-4 justify-self-end"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <div
                  aria-live="polite"
                  className="min-h-4 text-center text-xs font-medium text-ink-muted"
                >
                  {isSubmitting ? 'Menyiapkan sesi buku kas...' : ''}
                </div>
              </form>

              {mode === 'masuk' && (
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
                {mode === 'daftar' ? (
                  <>
                    Sudah punya akun?{' '}
                    <button
                      type="button"
                      onClick={() => handleModeChange('masuk')}
                      className="font-semibold text-accent transition-colors hover:text-accent-hover hover:underline"
                    >
                      Masuk
                    </button>
                  </>
                ) : (
                  <>
                    Belum punya akun?{' '}
                    <button
                      type="button"
                      onClick={() => handleModeChange('daftar')}
                      className="font-semibold text-accent transition-colors hover:text-accent-hover hover:underline"
                    >
                      Daftar Akun
                    </button>
                  </>
                )}
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
