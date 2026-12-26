import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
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
    <div className="min-h-dvh bg-canvas text-navy flex flex-col">
      <PublicHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          <section
            aria-labelledby="login-heading"
            className="lg:col-span-6 lg:order-2 rounded-[24px] border border-navy/15 bg-white p-6 sm:p-8 space-y-6"
          >
            <header className="space-y-1.5 border-b border-navy/12 pb-4">
              <h1
                id="login-heading"
                className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-navy"
              >
                Ledgino
              </h1>
              <p className="text-sm text-navy-muted leading-relaxed">
                Meja Kerja Rekonsiliasi Mutasi &amp; Alokasi Kuota Pre-Order
                UMKM Kuliner
              </p>
            </header>

            {errorMessage && (
              <div
                ref={errorRef}
                role="alert"
                tabIndex={-1}
                className="rounded-[12px] border border-maroon bg-danger-tint px-4 py-3 text-sm font-medium text-maroon"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold text-navy"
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
                  className="w-full min-h-12 rounded-[12px] border border-navy/25 bg-white px-3.5 py-2.5 text-base text-navy placeholder:text-navy-muted/60"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-navy"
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
                    className="min-w-0 flex-1 min-h-12 rounded-[12px] border border-navy/25 bg-white px-3.5 py-2.5 text-base text-navy"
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
                    className="inline-flex min-h-12 min-w-32 shrink-0 items-center justify-center gap-1.5 rounded-[12px] border border-navy/25 bg-canvas px-3.5 text-sm font-semibold text-navy transition-colors hover:bg-sky-tint"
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
                className="w-full min-h-12 rounded-full bg-crimson px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-maroon disabled:opacity-65"
              >
                {isSubmitting ? 'Memproses...' : 'Masuk ke Meja Kerja'}
              </button>

              <div
                aria-live="polite"
                className="min-h-5 text-xs font-medium text-navy-muted"
              >
                {isSubmitting ? 'Memverifikasi kredensial akun demo...' : ''}
              </div>
            </form>

            <aside
              aria-label="Informasi Akun Demo Juri"
              className="rounded-[16px] border border-navy/15 bg-cream p-4 sm:p-5 space-y-3"
            >
              <div className="space-y-1 text-xs text-navy-muted">
                <p className="text-sm font-semibold text-navy">
                  Akun Demo Juri (Data Sintetis)
                </p>
                <p>
                  Email:{' '}
                  <code className="font-mono font-medium text-navy">
                    {DEMO_EMAIL}
                  </code>
                </p>
                <p>
                  Sandi:{' '}
                  <code className="font-mono font-medium text-navy">
                    {DEMO_PASSWORD}
                  </code>
                </p>
              </div>
              <button
                type="button"
                onClick={handleAutoFill}
                className="w-full min-h-11 rounded-full border border-navy/20 bg-white px-4 py-2 text-sm font-semibold text-navy transition-colors hover:bg-sky-tint"
              >
                Isi Otomatis Akun Demo Juri
              </button>
            </aside>

            <div className="border-t border-navy/12 pt-4 text-center">
              <Link
                to="/preview"
                className="inline-flex min-h-11 items-center justify-center px-3 py-2 text-sm font-semibold text-navy underline hover:text-crimson"
              >
                Buka Tinjauan Karya Baca-Saja (Tanpa Login)
              </Link>
            </div>
          </section>

          <aside
            data-surface="dark"
            aria-label="Ringkasan Sesi Pengujian Meja Kerja"
            className="lg:col-span-6 lg:order-1 flex flex-col justify-between gap-8 rounded-[24px] bg-navy p-6 sm:p-8 text-white"
          >
            <div className="space-y-5">
              <h2 className="text-2xl sm:text-3xl font-bold leading-tight tracking-[-0.02em] text-white">
                Gerbang Uji Dewan Juri &amp; Pemilik UMKM
              </h2>
              <p className="text-base leading-relaxed text-cream/90">
                Masuk memakai Akun Demo Juri untuk membuka Meja Kerja 3-Panel di{' '}
                <code className="font-mono text-sm text-cream">/dashboard</code>
                : uji Simulator Inbox Web, pantau penalaran SSE secara langsung,
                dan eksekusi gerbang HITL.
              </p>

              <div className="divide-y divide-white/15 border-y border-white/15">
                <div className="py-4 space-y-1">
                  <p className="text-sm font-semibold text-white">
                    Sesi HMAC-SHA256 Berlaku 24 Jam
                  </p>
                  <p className="text-sm text-cream/85 leading-relaxed">
                    Aplikasi menyimpan token di{' '}
                    <code className="font-mono text-xs text-white">
                      sessionStorage
                    </code>{' '}
                    dan mengarahkan Anda kembali ke halaman ini saat server
                    mengembalikan{' '}
                    <code className="font-mono text-xs text-white">
                      HTTP 401
                    </code>
                    .
                  </p>
                </div>

                <div className="py-4 space-y-1">
                  <p className="text-sm font-semibold text-white">
                    Batas Laju IP &amp; Kode Akses Juri
                  </p>
                  <p className="text-sm text-cream/85 leading-relaxed">
                    Endpoint eksekusi agen dibatasi 10 kali per jam per IP.
                    Masukkan{' '}
                    <code className="font-mono text-xs text-white">
                      JUDGE_ACCESS_CODE
                    </code>{' '}
                    dari Dashboard Peserta di meja kerja jika beberapa juri
                    menguji dari jaringan yang sama.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <span className="inline-block rounded bg-white/15 px-2.5 py-1 text-xs font-semibold text-cream">
                [DATA SINTETIS DEMO]
              </span>
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}
