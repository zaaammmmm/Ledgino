import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { BrandMark } from '../components/BrandMark'
import { PublicHeader } from '../components/PublicHeader'
import { isAuthenticated, setToken } from '../lib/auth'
import { ApiError, apiFetch } from '../lib/http'
import type { LoginRequest, LoginResponse } from '../types/api'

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
  const state = (location.state as LoginLocationState | null) ?? null

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(
    state?.sessionExpired
      ? 'Sesi akun demo telah berakhir setelah 24 jam. Silakan masuk kembali untuk melanjutkan.'
      : null,
  )

  const emailRef = useRef<HTMLInputElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.title = 'Masuk Akun Demo | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  if (isAuthenticated()) {
    return <Navigate to="/dashboard" replace />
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

    try {
      const payload: LoginRequest = { email: email.trim(), password }
      const data = await apiFetch<LoginResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      setToken(data.token, data.expires_at)
      const target =
        state?.from && state.from !== '/login' ? state.from : '/dashboard'
      navigate(target, { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setErrorMessage(
          'Email atau kata sandi tidak sesuai. Tekan tombol Isi Otomatis Akun Demo Juri di bawah untuk mengisi kredensial resmi.',
        )
      } else if (err instanceof ApiError && err.status === 429) {
        setErrorMessage(err.message)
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
        <div className="grid w-full grid-cols-1 overflow-hidden rounded-[14px] border border-hairline bg-surface lg:grid-cols-12">
          {/* Left visual summary dark panel (#0F2233) */}
          <aside
            data-surface="dark"
            aria-label="Ringkasan Akun Demo"
            className="flex flex-col justify-between gap-8 bg-night p-6 sm:p-8 text-on-night lg:col-span-5"
          >
            <div className="space-y-5">
              <BrandMark tone="dark" size="sm" />
              <div className="space-y-2">
                <h2 className="text-2xl font-bold leading-snug tracking-[-0.02em] text-white">
                  Masuk ke buku kas dapur Ledgino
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
                  <span>Sesi HMAC-SHA256 aktif 24 jam di browser.</span>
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

            <span className="inline-block w-fit rounded-[6px] bg-white/12 px-2.5 py-1 text-xs font-semibold text-white/90">
              [DATA SINTETIS DEMO]
            </span>
          </aside>

          {/* Right clean white login form */}
          <section
            aria-labelledby="login-heading"
            className="p-6 sm:p-8 lg:col-span-7 space-y-6"
          >
            <header className="space-y-1">
              <h1
                id="login-heading"
                className="text-2xl font-bold tracking-[-0.02em] text-ink"
              >
                Masuk Akun Demo Juri
              </h1>
              <p className="text-sm text-ink-muted">
                Satu peran pemilik UMKM kuliner tanpa pendaftaran publik.
              </p>
            </header>

            {errorMessage && (
              <div
                ref={errorRef}
                role="alert"
                tabIndex={-1}
                className="rounded-[10px] border border-risk-border bg-risk-bg px-4 py-3 text-sm font-medium text-risk"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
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
                  autoComplete="username"
                  spellCheck={false}
                  enterKeyHint="next"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (errorMessage) setErrorMessage(null)
                  }}
                  placeholder="demo-juri@ledgino.local"
                  className="w-full min-h-12 rounded-[10px] border border-input-border bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted/60"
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
                    autoComplete="current-password"
                    enterKeyHint="done"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      if (errorMessage) setErrorMessage(null)
                    }}
                    className="min-w-0 flex-1 min-h-12 rounded-[10px] border border-input-border bg-surface px-3.5 py-2.5 text-base text-ink"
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
                    className="inline-flex min-h-12 min-w-32 shrink-0 items-center justify-center gap-1.5 rounded-[10px] border border-input-border bg-canvas px-3.5 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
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
                className="w-full min-h-12 rounded-full bg-ink px-5 py-3 text-base font-semibold text-white transition-all duration-200 hover:-translate-y-px hover:bg-ink-hover disabled:opacity-65"
              >
                {isSubmitting ? 'Memproses...' : 'Masuk'}
              </button>

              <div
                aria-live="polite"
                className="min-h-5 text-xs font-medium text-ink-muted"
              >
                {isSubmitting ? 'Memverifikasi kredensial akun demo...' : ''}
              </div>
            </form>

            <div className="rounded-[10px] border border-hairline bg-canvas p-4 space-y-3">
              <div className="space-y-1 text-xs text-ink-muted">
                <p className="text-sm font-semibold text-ink">
                  Kredensial Akun Demo Juri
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
                className="w-full min-h-11 rounded-[10px] border border-input-border bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
              >
                Isi Otomatis Akun Demo Juri
              </button>
            </div>

            <div className="border-t border-hairline pt-4 text-center">
              <Link
                to="/preview"
                className="inline-flex min-h-11 items-center justify-center px-3 py-2 text-sm font-semibold text-accent hover:text-accent-hover underline"
              >
                Lihat Tinjauan Baca-Saja Tanpa Login (/preview)
              </Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
