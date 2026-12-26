import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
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
      ? 'Sesi akun demo telah berakhir setelah 24 jam. Silakan masuk kembali untuk melanjutkan pengujian.'
      : null,
  )

  const emailRef = useRef<HTMLInputElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.title = 'Masuk | Ledgino'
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
          'Email atau kata sandi tidak sesuai. Gunakan kredensial Akun Demo Juri pada petunjuk di bawah atau tekan tombol Isi Otomatis Akun Demo Juri.',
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
    <div className="min-h-dvh bg-[#F8F9FA] text-[#0C324A] flex flex-col">
      <PublicHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          <section
            aria-labelledby="login-heading"
            className="lg:col-span-6 lg:order-2 rounded-[24px] border border-[#0C324A]/15 bg-white p-6 sm:p-8 space-y-6"
          >
            <header className="space-y-1.5 border-b border-[#0C324A]/12 pb-4">
              <h1
                id="login-heading"
                className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0C324A]"
              >
                Ledgino
              </h1>
              <p className="text-sm text-[#355872] leading-relaxed">
                Meja Kerja Rekonsiliasi Mutasi &amp; Alokasi Kuota Pre-Order
                UMKM Kuliner
              </p>
            </header>

            {errorMessage && (
              <div
                ref={errorRef}
                role="alert"
                tabIndex={-1}
                className="rounded-[12px] border border-[#7A070B] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#7A070B]"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold text-[#0C324A]"
                >
                  Email Pemilik UMKM <span aria-hidden="true">*</span>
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
                  className="w-full min-h-12 rounded-[12px] border border-[#0C324A]/25 bg-white px-3.5 py-2.5 text-base text-[#0C324A] placeholder:text-[#355872]/60"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-[#0C324A]"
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
                    className="min-w-0 flex-1 min-h-12 rounded-[12px] border border-[#0C324A]/25 bg-white px-3.5 py-2.5 text-base text-[#0C324A]"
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
                    className="inline-flex min-h-12 min-w-32 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border border-[#0C324A]/25 bg-[#F8F9FA] px-3.5 text-sm font-semibold text-[#0C324A] transition-colors hover:bg-[#EBF3F8]"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{showPassword ? 'Sembunyikan' : 'Tampilkan'}</span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-12 cursor-pointer rounded-full bg-[#C11720] px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-[#7A070B] disabled:cursor-not-allowed disabled:opacity-65"
              >
                {isSubmitting ? 'Memproses...' : 'Masuk ke Meja Kerja'}
              </button>

              <div
                aria-live="polite"
                className="min-h-5 text-xs font-medium text-[#355872]"
              >
                {isSubmitting ? 'Memverifikasi kredensial akun demo...' : ''}
              </div>
            </form>

            <aside
              aria-label="Informasi Akun Demo Juri"
              className="rounded-[16px] border border-[#0C324A]/15 bg-[#FEF1D5] p-4 sm:p-5 space-y-3"
            >
              <div className="space-y-1 text-xs text-[#355872]">
                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0C324A]">
                  <KeyRound className="size-4 text-[#0C324A]" aria-hidden="true" />
                  Akun Demo Juri (Data Sintetis)
                </p>
                <p>
                  Email:{' '}
                  <code className="font-mono font-medium text-[#0C324A]">
                    {DEMO_EMAIL}
                  </code>
                </p>
                <p>
                  Sandi:{' '}
                  <code className="font-mono font-medium text-[#0C324A]">
                    {DEMO_PASSWORD}
                  </code>
                </p>
              </div>
              <button
                type="button"
                onClick={handleAutoFill}
                className="w-full min-h-11 cursor-pointer rounded-full border border-[#0C324A]/20 bg-white px-4 py-2 text-sm font-semibold text-[#0C324A] transition-colors hover:bg-[#EBF3F8]"
              >
                Isi Otomatis Akun Demo Juri
              </button>
            </aside>

            <div className="border-t border-[#0C324A]/12 pt-4 text-center">
              <Link
                to="/preview"
                className="inline-flex min-h-11 items-center justify-center px-3 py-2 text-sm font-semibold text-[#0C324A] underline hover:text-[#C11720]"
              >
                Buka Tinjauan Karya Baca-Saja (Tanpa Login)
              </Link>
            </div>
          </section>

          <aside
            aria-label="Ringkasan Sesi Pengujian Meja Kerja"
            className="lg:col-span-6 lg:order-1 flex flex-col justify-between gap-8 rounded-[24px] bg-[#0C324A] p-6 sm:p-8 text-white"
          >
            <div className="space-y-5">
              <h2 className="text-2xl sm:text-3xl font-bold leading-tight tracking-[-0.02em] text-white">
                Gerbang Uji Dewan Juri &amp; Pemilik UMKM
              </h2>
              <p className="text-base leading-relaxed text-[#FEF1D5]/90">
                Masuk memakai Akun Demo Juri untuk membuka Meja Kerja 3-Panel di{' '}
                <code className="font-mono text-sm text-[#FEF1D5]">
                  /dashboard
                </code>
                : uji Simulator Inbox Web, pantau penalaran SSE secara langsung,
                dan eksekusi gerbang HITL.
              </p>

              <div className="space-y-3 pt-2">
                <div className="rounded-[16px] bg-white/10 p-4 space-y-1">
                  <p className="flex items-center gap-2 text-sm font-semibold text-white">
                    <ShieldCheck
                      className="size-4 text-[#FEF1D5]"
                      aria-hidden="true"
                    />
                    Sesi HMAC-SHA256 Berlaku 24 Jam
                  </p>
                  <p className="text-sm text-[#FEF1D5]/85">
                    Token disimpan di{' '}
                    <code className="font-mono text-xs text-white">
                      sessionStorage
                    </code>{' '}
                    dan otomatis diarahkan kembali ke halaman ini bila sesi
                    kedaluwarsa (
                    <code className="font-mono text-xs text-white">
                      HTTP 401
                    </code>
                    ).
                  </p>
                </div>

                <div className="rounded-[16px] bg-[#EBF3F8] p-4 text-[#0C324A] space-y-1">
                  <p className="text-sm font-bold">
                    Pemindai QR Code Poster (Tanpa Login)
                  </p>
                  <p className="text-sm text-[#355872]">
                    Akses{' '}
                    <code className="font-mono text-xs font-medium text-[#0C324A]">
                      /preview
                    </code>{' '}
                    untuk melihat cuplikan Adaptive Re-Planning, perbandingan
                    struk bermasalah, dan audit HITL baca-saja.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="rounded bg-white/15 px-2.5 py-1 font-mono text-xs text-[#FEF1D5]">
                [DATA SINTETIS DEMO]
              </span>
              <Link
                to="/preview"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#FEF1D5] px-5 py-2.5 text-sm font-semibold text-[#0C324A] transition-colors hover:bg-white"
              >
                Buka /preview
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}
