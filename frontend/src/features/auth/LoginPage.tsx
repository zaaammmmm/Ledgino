import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { isAuthenticated } from '@/lib/auth'
import { isOnboardingPending } from '@/lib/umkmProfile'
import { AuthVisualPanel, type AuthVisualMode } from './AuthVisualPanel'
import { LoginForm } from './LoginForm'
import { RegisterForm } from './RegisterForm'

interface LoginLocationState {
  from?: string
  sessionExpired?: boolean
}

export function LoginPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const state = (location.state as LoginLocationState | null) ?? null
  const isLegacyRegisterQuery =
    location.pathname === '/login' && searchParams.get('mode') === 'daftar'
  const mode: AuthVisualMode =
    location.pathname === '/register' || isLegacyRegisterQuery
      ? 'daftar'
      : 'masuk'
  const isRegister = mode === 'daftar'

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
    return <Navigate to={isOnboardingPending() ? '/onboarding' : '/dashboard'} replace />
  }

  if (isLegacyRegisterQuery) {
    return <Navigate to="/register" replace state={location.state} />
  }

  function handleModeChange(nextMode: AuthVisualMode) {
    setErrorMessage(null)
    const targetPath = nextMode === 'daftar' ? '/register' : '/login'
    if (location.pathname !== targetPath) {
      navigate(targetPath, { state: location.state })
    }
  }

  const loginFormNode = (
    <LoginForm
      fromPath={state?.from}
      errorMessage={!isRegister ? errorMessage : null}
      errorRef={errorRef}
      onError={setErrorMessage}
      onSwitchToRegister={() => handleModeChange('daftar')}
    />
  )

  const registerFormNode = (
    <RegisterForm
      errorMessage={isRegister ? errorMessage : null}
      errorRef={errorRef}
      onError={setErrorMessage}
      onSwitchToLogin={() => handleModeChange('masuk')}
    />
  )

  return (
    <div className="landing-font-unified relative flex min-h-dvh flex-col bg-canvas text-ink">
      <main className="mx-auto flex w-full max-w-[1060px] flex-1 items-start lg:items-center justify-center px-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-6 lg:py-8">
        {!isDesktop ? (
          /* Mobile & Tablet Layout (< 1024px): Edge-to-Edge 3D Banner + Horizontal Form Track */
          <div className="w-full max-w-[460px] overflow-hidden rounded-[24px] border border-hairline bg-surface shadow-[0_18px_44px_rgba(15,23,42,0.07)]">
            <AuthVisualPanel mode={mode} compact />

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
                  className="w-1/2 shrink-0 px-4 pt-5 pb-5 sm:px-6 sm:pt-6 sm:pb-6"
                >
                  {loginFormNode}
                </section>
                <section
                  aria-labelledby="register-heading"
                  aria-hidden={!isRegister}
                  inert={!isRegister}
                  className="w-1/2 shrink-0 px-4 pt-5 pb-5 sm:px-6 sm:pt-6 sm:pb-6"
                >
                  {registerFormNode}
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
              {loginFormNode}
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
              {registerFormNode}
            </section>

            {/* Sliding Visual Hero Curtain (Flush edge-to-edge, Right on Login -> glides to Left on Register) */}
            <div
              style={{
                transform: isRegister
                  ? 'translate3d(0%, 0, 0)'
                  : 'translate3d(100%, 0, 0)',
              }}
              className="t-auth-curtain absolute inset-y-0 left-0 z-20 w-1/2"
            >
              <AuthVisualPanel mode={mode} />
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
