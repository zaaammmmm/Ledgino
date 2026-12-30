import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { BrandMark } from '../components/BrandMark'
import { PublicHeader } from '../components/PublicHeader'
import {
  isAuthenticated,
  isAuthGuardBypassed,
  markAccountCreated,
  setToken,
} from '../lib/auth'
import { ApiError, apiFetch } from '../lib/http'
import { DEFAULT_UMKM_PROFILE, loadUmkmProfile, saveUmkmProfile } from '../lib/umkmProfile'
import type { LoginRequest, LoginResponse } from '../types/api'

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

  const [businessName, setBusinessName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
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

  function handleModeChange(nextMode: AuthMode) {
    setErrorMessage(null)
    if (nextMode === 'daftar') {
      setSearchParams({ mode: 'daftar' }, { replace: true })
    } else {
      setSearchParams({}, { replace: true })
    }
  }

  function handleAutoFill() {
    setEmail(DEMO_EMAIL)
    setPassword(DEMO_PASSWORD)
    setErrorMessage(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    setErrorMessage(null)
    setIsSubmitting(true)

    if (mode === 'daftar') {
      const trimmedBusiness = businessName.trim()
      if (trimmedBusiness.length < 2) {
        setErrorMessage('Isi nama usaha kuliner minimal 2 karakter.')
        setIsSubmitting(false)
        queueMicrotask(() => errorRef.current?.focus())
        return
      }
      if (password.length < 6) {
        setErrorMessage('Kata sandi minimal 6 karakter.')
        setIsSubmitting(false)
        queueMicrotask(() => errorRef.current?.focus())
        return
      }

      // ponytail: local signup saves UMKM profile & flags returning account until backend POST /api/auth/register exists
      const existing = loadUmkmProfile() ?? DEFAULT_UMKM_PROFILE
      saveUmkmProfile({ ...existing, businessName: trimmedBusiness })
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
      markAccountCreated()
      setToken(data.token, data.expires_at)
      const target =
        state?.from && state.from !== '/login' ? state.from : '/dashboard'
      navigate(target, { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setErrorMessage(
          'Email atau kata sandi tidak sesuai. Tekan tombol Isi Otomatis Akun Demo di bawah untuk memakai kredensial demo.',
        )
      } else if (err instanceof ApiError && err.status === 429) {
        setErrorMessage(err.message)
      } else if (isAuthGuardBypassed()) {
        markAccountCreated()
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
    <div className="min-h-dvh bg-canvas text-ink flex flex-col">
      <PublicHeader />

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid w-full grid-cols-1 overflow-hidden rounded-[22px] border border-hairline bg-surface shadow-[0_18px_40px_rgba(15,23,42,0.06)] lg:grid-cols-12">
          {/* Left visual summary dark panel */}
          <aside
            data-surface="dark"
            aria-label="Ringkasan Akun Ledgino"
            className="flex flex-col justify-between gap-8 bg-night p-6 sm:p-8 text-on-night lg:col-span-5"
          >
            <div className="space-y-5">
              <BrandMark tone="dark" size="sm" />
              <div className="space-y-2">
                <h2 className="text-2xl font-bold leading-snug tracking-[-0.02em] text-white">
                  {mode === 'daftar'
                    ? 'Siapkan buku kas dapur dalam satu menit'
                    : 'Masuk ke buku kas dapur Ledgino'}
                </h2>
                <p className="text-sm leading-relaxed text-white/80">
                  Akses 5 halaman operasional: Beranda, Pesanan, Perlu Dicek,
                  Stok &amp; Bank, dan Laporan dalam satu sesi pemilik usaha.
                </p>
              </div>

              <ul className="space-y-3 border-t border-white/12 pt-5 text-sm text-white/85">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck
                    className="mt-0.5 size-4 shrink-0 text-accent-soft"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Sesi pemilik usaha terenkripsi aktif 24 jam di browser.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <KeyRound
                    className="mt-0.5 size-4 shrink-0 text-accent-soft"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>
                    Batas 10 eksekusi/jam/IP dapat dilepas dengan Kode Akses
                    Juri di dalam Beranda.
                  </span>
                </li>
              </ul>
            </div>

            <span className="inline-block w-fit rounded-full bg-white/12 px-3 py-1 text-xs font-semibold text-white/90">
              Buku Kas PO Kuliner
            </span>
          </aside>

          {/* Right clean white auth form with Masuk / Daftar tabs */}
          <section
            aria-labelledby="login-heading"
            className="space-y-6 p-6 sm:p-8 lg:col-span-7"
          >
            <div
              role="tablist"
              aria-label="Pilih mode autentikasi"
              className="inline-grid grid-cols-2 rounded-full border border-hairline bg-canvas p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'masuk'}
                onClick={() => handleModeChange('masuk')}
                className={`t-press min-h-9 rounded-full px-5 text-sm font-semibold transition-colors ${
                  mode === 'masuk'
                    ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'daftar'}
                onClick={() => handleModeChange('daftar')}
                className={`t-press min-h-9 rounded-full px-5 text-sm font-semibold transition-colors ${
                  mode === 'daftar'
                    ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Daftar Akun
              </button>
            </div>

            <header className="space-y-1">
              <h1
                id="login-heading"
                className="text-2xl font-bold tracking-[-0.02em] text-ink"
              >
                {mode === 'daftar' ? 'Buat Akun Pemilik Usaha' : 'Masuk ke Buku Kas'}
              </h1>
              <p className="text-sm text-ink-muted">
                {mode === 'daftar'
                  ? 'Mulai kelola kuota kloter dan verifikasi bukti transfer dapur Anda.'
                  : 'Gunakan akun pemilik atau kredensial demo siap pakai di bawah.'}
              </p>
            </header>

            {errorMessage && (
              <div
                ref={errorRef}
                role="alert"
                tabIndex={-1}
                className="rounded-[12px] border border-risk-border bg-risk-bg px-4 py-3 text-sm font-medium text-risk"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'daftar' && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="register-business"
                    className="block text-sm font-semibold text-ink"
                  >
                    Nama Usaha Kuliner <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="register-business"
                    name="businessName"
                    type="text"
                    autoComplete="organization"
                    enterKeyHint="next"
                    required
                    value={businessName}
                    onChange={(e) => {
                      setBusinessName(e.target.value)
                      if (errorMessage) setErrorMessage(null)
                    }}
                    placeholder="Contoh: Dapur Kebuli Ibu Sari"
                    className="w-full min-h-12 rounded-[12px] border border-input-border bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted/60"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold text-ink"
                >
                  Email <span aria-hidden="true">*</span>
                </label>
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
                  placeholder={
                    mode === 'daftar'
                      ? 'pemilik@dapuranda.id'
                      : 'demo-juri@ledgino.local'
                  }
                  className="w-full min-h-12 rounded-[12px] border border-input-border bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted/60"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-ink"
                >
                  Kata Sandi <span aria-hidden="true">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={
                      mode === 'daftar' ? 'new-password' : 'current-password'
                    }
                    enterKeyHint="done"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      if (errorMessage) setErrorMessage(null)
                    }}
                    placeholder={mode === 'daftar' ? 'Minimal 6 karakter' : undefined}
                    className="min-w-0 flex-1 min-h-12 rounded-[12px] border border-input-border bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted/60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-pressed={showPassword}
                    aria-label={
                      showPassword
                        ? 'Sembunyikan kata sandi'
                        : 'Tampilkan kata sandi'
                    }
                    className="t-press inline-flex min-h-12 min-w-32 shrink-0 items-center justify-center gap-1.5 rounded-[12px] border border-input-border bg-canvas px-3.5 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <Eye className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    )}
                    <span>{showPassword ? 'Sembunyikan' : 'Tampilkan'}</span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="nav-btn-wipe t-press w-full min-h-12 rounded-full bg-ink px-5 py-3 text-base font-semibold text-white disabled:opacity-65"
              >
                <span>
                  {isSubmitting
                    ? 'Memproses...'
                    : mode === 'daftar'
                      ? 'Buat Akun & Buka Buku Kas'
                      : 'Masuk'}
                </span>
              </button>

              <div
                aria-live="polite"
                className="min-h-5 text-xs font-medium text-ink-muted"
              >
                {isSubmitting ? 'Menyiapkan sesi buku kas...' : ''}
              </div>
            </form>

            {mode === 'masuk' && (
              <div className="space-y-3 rounded-[14px] border border-hairline bg-canvas p-4">
                <div className="space-y-1 text-xs text-ink-muted">
                  <p className="text-sm font-semibold text-ink">
                    Kredensial Akun Demo
                  </p>
                  <p>
                    Email:{' '}
                    <code className="font-mono font-medium text-ink">
                      {DEMO_EMAIL}
                    </code>
                  </p>
                  <p>
                    Sandi:{' '}
                    <code className="font-mono font-medium text-ink">
                      {DEMO_PASSWORD}
                    </code>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAutoFill}
                  className="t-press w-full min-h-11 rounded-full border border-input-border bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
                >
                  Isi Otomatis Akun Demo
                </button>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}
