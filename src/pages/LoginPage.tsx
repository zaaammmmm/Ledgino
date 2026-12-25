import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react'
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
    <div className="min-h-dvh bg-[#FAF8F5] text-[#1C1917] flex flex-col">
      <PublicHeader />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:py-14">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          <section
            aria-labelledby="login-heading"
            className="lg:col-span-6 lg:order-2 rounded-md border border-[#78716C] bg-white p-6 sm:p-8 shadow-[0_14px_34px_-16px_rgba(28,25,23,0.16)] space-y-6"
          >
            <header className="space-y-1.5 border-b-2 border-double border-[#78716C] pb-4">
              <h1
                id="login-heading"
                className="text-2xl font-extrabold tracking-tight text-[#1C1917]"
              >
                Ledgino
              </h1>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Meja Kerja Rekonsiliasi Mutasi &amp; Alokasi Kuota Pre-Order
                UMKM Kuliner
              </p>
            </header>

            {errorMessage && (
              <div
                ref={errorRef}
                role="alert"
                tabIndex={-1}
                className="rounded border border-[#991B1B] bg-[#FEF2F2] px-3.5 py-3 text-sm text-[#991B1B]"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold text-[#1C1917]"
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
                  className="w-full min-h-12 rounded border border-[#78716C] bg-white px-3.5 py-2 text-base text-[#1C1917] placeholder:text-[#57534E]/60"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-[#1C1917]"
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
                    className="min-w-0 flex-1 min-h-12 rounded border border-[#78716C] bg-white px-3.5 py-2 text-base text-[#1C1917]"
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
                    className="inline-flex min-h-12 min-w-32 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded border border-[#78716C] bg-[#FAF8F5] px-3 text-sm font-semibold text-[#1C1917] hover:bg-[#F3EFE8] transition-colors"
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
                className="w-full min-h-12 cursor-pointer rounded bg-[#166534] px-4 py-2.5 text-base font-semibold text-white hover:bg-[#14532D] disabled:cursor-not-allowed disabled:opacity-70 transition-colors"
              >
                {isSubmitting ? 'Memproses...' : 'Masuk ke Meja Kerja'}
              </button>

              <div
                aria-live="polite"
                className="min-h-5 text-xs text-[#57534E]"
              >
                {isSubmitting ? 'Memverifikasi kredensial akun demo...' : ''}
              </div>
            </form>

            <aside
              aria-label="Informasi Akun Demo Juri"
              className="border-t border-[#78716C]/40 pt-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 text-xs text-[#57534E]">
                  <p className="inline-flex items-center gap-1.5 font-semibold text-[#1C1917]">
                    <KeyRound className="size-3.5 text-[#166534]" aria-hidden="true" />
                    Akun Demo Juri (Data Sintetis)
                  </p>
                  <p>
                    Email:{' '}
                    <code className="font-mono text-[#1C1917]">{DEMO_EMAIL}</code>
                  </p>
                  <p>
                    Sandi:{' '}
                    <code className="font-mono text-[#1C1917]">
                      {DEMO_PASSWORD}
                    </code>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleAutoFill}
                className="w-full min-h-11 cursor-pointer rounded border border-[#78716C] bg-[#FAF8F5] px-3 py-2 text-sm font-semibold text-[#1C1917] hover:bg-[#F3EFE8] transition-colors"
              >
                Isi Otomatis Akun Demo Juri
              </button>
            </aside>

            <div className="border-t border-[#78716C]/30 pt-4 text-center">
              <Link
                to="/preview"
                className="inline-flex min-h-11 items-center justify-center px-3 py-2 text-sm font-semibold text-[#166534] underline hover:text-[#14532D]"
              >
                Buka Tinjauan Karya Baca-Saja (Tanpa Login)
              </Link>
            </div>
          </section>

          <aside
            aria-label="Ringkasan Sesi Pengujian Meja Kerja"
            className="lg:col-span-6 lg:order-1 space-y-6 lg:pt-4"
          >
            <div className="space-y-3">
              <h2 className="text-[clamp(1.5rem,1.2rem+1.2vw,2rem)] font-bold tracking-tight text-[#1C1917]">
                Gerbang Uji Dewan Juri &amp; Pemilik UMKM
              </h2>
              <p className="text-base leading-relaxed text-[#57534E]">
                Masuk memakai Akun Demo Juri untuk membuka Meja Kerja 3-Panel
                penuh: menyuntikkan pesan di Simulator Web, memantau penalaran
                SSE secara langsung, dan mengeksekusi keputusan HITL.
              </p>
            </div>

            <dl className="divide-y divide-[#78716C]/35 border-y border-[#78716C]/40 bg-white px-5">
              <div className="py-4 space-y-1">
                <dt className="flex items-center gap-2 text-sm font-bold text-[#1C1917]">
                  <ShieldCheck className="size-4 text-[#166534]" aria-hidden="true" />
                  Sesi HMAC-SHA256 (24 Jam)
                </dt>
                <dd className="text-sm text-[#57534E]">
                  Token disimpan di <code className="font-mono text-xs text-[#1C1917]">sessionStorage</code>{' '}
                  dan otomatis ditangani jika sesi kedaluwarsa (<code className="font-mono text-xs text-[#1C1917]">HTTP 401</code>).
                </dd>
              </div>
              <div className="py-4 space-y-1">
                <dt className="text-sm font-bold text-[#1C1917]">
                  Tanpa Login untuk QR Code Poster?
                </dt>
                <dd className="text-sm text-[#57534E]">
                  Gunakan rute{' '}
                  <Link
                    to="/preview"
                    className="font-semibold text-[#166534] underline hover:text-[#14532D]"
                  >
                    /preview
                  </Link>{' '}
                  untuk memeriksa contoh hasil rekonsiliasi, sorotan re-plan,
                  dan audit tanpa autentikasi.
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </main>
    </div>
  )
}
