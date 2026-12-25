import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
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
    <main className="min-h-screen bg-[#FAF8F5] text-[#1C1917] flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-md space-y-5">
        <section
          aria-labelledby="login-heading"
          className="rounded-md bg-white border border-[#78716C] p-6 sm:p-8 space-y-6"
        >
          <header className="space-y-1.5 border-b-2 border-double border-[#78716C] pb-4">
            <h1
              id="login-heading"
              className="text-2xl font-bold tracking-tight text-[#1C1917]"
            >
              Ledgino
            </h1>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Meja Kerja Rekonsiliasi Mutasi &amp; Alokasi Kuota Pre-Order UMKM
              Kuliner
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
                className="block text-sm font-medium text-[#1C1917]"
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
                className="w-full min-h-12 rounded border border-[#78716C] bg-white px-3 py-2 text-base text-[#1C1917] placeholder:text-[#57534E]/70"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-[#1C1917]"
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
                  className="w-full min-h-12 rounded border border-[#78716C] bg-white px-3 py-2 text-base text-[#1C1917]"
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
                  className="min-h-12 min-w-28 shrink-0 cursor-pointer rounded border border-[#78716C] bg-[#FAF8F5] px-3 text-sm font-medium text-[#1C1917] hover:bg-[#F3EFE8]"
                >
                  {showPassword ? 'Sembunyikan' : 'Tampilkan'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-12 cursor-pointer rounded bg-[#166534] px-4 py-2.5 text-base font-semibold text-white hover:bg-[#14532D] disabled:cursor-not-allowed disabled:opacity-70"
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
            className="rounded border border-[#78716C]/70 bg-[#FAF8F5] p-4 space-y-3"
          >
            <div className="space-y-1 text-xs text-[#57534E]">
              <p className="font-semibold text-[#1C1917]">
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
            <button
              type="button"
              onClick={handleAutoFill}
              className="w-full min-h-11 cursor-pointer rounded border border-[#78716C] bg-white px-3 py-2 text-sm font-medium text-[#1C1917] hover:bg-[#F3EFE8]"
            >
              Isi Otomatis Akun Demo Juri
            </button>
          </aside>
        </section>

        <nav aria-label="Tautan Tinjauan Publik" className="text-center">
          <Link
            to="/preview"
            className="inline-flex min-h-11 items-center justify-center px-3 py-2 text-sm font-medium text-[#166534] underline underline-offset-4 hover:text-[#14532D]"
          >
            Buka Tinjauan Karya Baca-Saja (Tanpa Login)
          </Link>
        </nav>
      </div>
    </main>
  )
}
