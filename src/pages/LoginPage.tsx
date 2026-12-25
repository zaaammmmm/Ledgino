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
    return <Navigate to="/workspace" replace />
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
        state?.from && state.from !== '/login' ? state.from : '/workspace'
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
    <div className="min-h-dvh bg-[#f5f5f4] text-[#0d2e30] flex flex-col">
      <PublicHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:py-14">
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
          <section
            aria-labelledby="login-heading"
            className="lg:col-span-6 lg:order-2 rounded-[25px] lg:rounded-[35px] bg-white p-6 sm:p-9 shadow-[0_8px_50px_rgba(0,0,0,0.05)] space-y-6"
          >
            <header className="space-y-1.5">
              <h1
                id="login-heading"
                className="text-[clamp(1.75rem,1.4rem+1.2vw,2.35rem)] font-bold tracking-[-0.025em] text-[#0d2e30]"
              >
                Ledgino
              </h1>
              <p className="text-sm sm:text-base text-[#4f6364] leading-relaxed">
                Meja Kerja Rekonsiliasi Mutasi &amp; Alokasi Kuota Pre-Order
                UMKM Kuliner
              </p>
            </header>

            {errorMessage && (
              <div
                ref={errorRef}
                role="alert"
                tabIndex={-1}
                className="rounded-[15px] bg-[#fef2f2] px-4 py-3.5 text-sm font-medium text-[#991b1b] ring-1 ring-inset ring-[#991b1b]/25"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold text-[#0d2e30]"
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
                  className="w-full min-h-12 rounded-[15px] bg-[#f5f5f4] px-4 py-2.5 text-base text-[#0d2e30] placeholder:text-[#4f6364]/70 ring-1 ring-inset ring-[#0d2e30]/15 focus:bg-white focus:ring-2 focus:ring-[#0d2e30]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-[#0d2e30]"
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
                    className="min-w-0 flex-1 min-h-12 rounded-[15px] bg-[#f5f5f4] px-4 py-2.5 text-base text-[#0d2e30] ring-1 ring-inset ring-[#0d2e30]/15 focus:bg-white focus:ring-2 focus:ring-[#0d2e30]"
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
                    className="pill-bounce inline-flex min-h-12 min-w-32 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#e6e6e3] px-4 text-sm font-semibold text-[#0d2e30] hover:bg-[#dadbda]"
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
                className="pill-bounce w-full min-h-14 cursor-pointer rounded-full bg-[#0d2e30] px-6 py-3.5 text-base font-semibold text-white hover:bg-[#092123] disabled:cursor-not-allowed disabled:opacity-65"
              >
                {isSubmitting ? 'Memproses...' : 'Masuk ke Meja Kerja'}
              </button>

              <div
                aria-live="polite"
                className="min-h-5 text-xs font-medium text-[#4f6364]"
              >
                {isSubmitting ? 'Memverifikasi kredensial akun demo...' : ''}
              </div>
            </form>

            <aside
              aria-label="Informasi Akun Demo Juri"
              className="rounded-[20px] bg-[#e6e6e3] p-4 sm:p-5 space-y-3"
            >
              <div className="space-y-1 text-xs text-[#4f6364]">
                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0d2e30]">
                  <KeyRound className="size-4 text-[#0a6630]" aria-hidden="true" />
                  Akun Demo Juri (Data Sintetis)
                </p>
                <p>
                  Email:{' '}
                  <code className="font-mono font-medium text-[#0d2e30]">
                    {DEMO_EMAIL}
                  </code>
                </p>
                <p>
                  Sandi:{' '}
                  <code className="font-mono font-medium text-[#0d2e30]">
                    {DEMO_PASSWORD}
                  </code>
                </p>
              </div>
              <button
                type="button"
                onClick={handleAutoFill}
                className="pill-bounce w-full min-h-11 cursor-pointer rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#0d2e30] hover:bg-[#f5f5f4]"
              >
                Isi Otomatis Akun Demo Juri
              </button>
            </aside>

            <div className="pt-1 text-center">
              <Link
                to="/preview"
                className="inline-flex min-h-11 items-center justify-center px-3 py-2 text-sm font-semibold text-[#0a6630] underline hover:text-[#0d2e30]"
              >
                Buka Tinjauan Karya Baca-Saja (Tanpa Login)
              </Link>
            </div>
          </section>

          <aside
            aria-label="Ringkasan Sesi Pengujian Meja Kerja"
            className="lg:col-span-6 lg:order-1 flex flex-col justify-between gap-8 rounded-[25px] lg:rounded-[35px] bg-[#0d2e30] p-6 sm:p-9 text-white"
          >
            <div className="space-y-5">
              <h2 className="text-[clamp(1.65rem,1.25rem+1.6vw,2.65rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-white">
                Gerbang uji Dewan Juri dan pemilik UMKM kuliner.
              </h2>
              <p className="text-base leading-relaxed text-[#c6d2d3]">
                Satu akun demo membuka Meja Kerja 3-Panel penuh: menyuntikkan
                pesanan lewat Simulator Web, memantau penalaran SSE secara
                langsung, hingga menyetujui alokasi dan mengunduh bundel PDF
                IASC.
              </p>

              <div className="space-y-2.5 pt-2">
                <div className="rounded-[15px] bg-white/10 p-4 space-y-1">
                  <p className="flex items-center gap-2 text-sm font-semibold text-white">
                    <ShieldCheck
                      className="size-4 text-[#00b72b]"
                      aria-hidden="true"
                    />
                    Sesi HMAC-SHA256 Berlaku 24 Jam
                  </p>
                  <p className="text-sm text-[#c6d2d3]">
                    Token disimpan di{' '}
                    <code className="font-mono text-xs text-white">
                      sessionStorage
                    </code>{' '}
                    dan otomatis diarahkan kembali ke halaman ini jika server
                    mengembalikan{' '}
                    <code className="font-mono text-xs text-white">
                      HTTP 401
                    </code>
                    .
                  </p>
                </div>

                <div className="rounded-[15px] bg-[#f5d451] p-4 text-[#0d2e30] space-y-1">
                  <p className="text-sm font-bold">
                    Ingin lihat cepat tanpa masuk?
                  </p>
                  <p className="text-sm text-[#0d2e30]/85">
                    Rute publik <code className="font-mono text-xs font-semibold">/preview</code>{' '}
                    menampilkan jejak Adaptive Re-Planning, perbandingan struk
                    bermasalah, dan contoh audit HITL.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-[#c6d2d3]">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-[#00b72b]"
                />
                100% Data Sintetis Demo
              </span>
              <Link
                to="/preview"
                className="pill-bounce inline-flex min-h-11 items-center gap-2 rounded-full bg-[#00b72b] px-5 py-2.5 text-sm font-semibold text-[#0d2e30] hover:bg-[#00a226]"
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
