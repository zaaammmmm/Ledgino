import { Suspense, lazy, useEffect, useState } from 'react'
import { ArrowRight, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import { formatIdr } from '@/lib/formatters'

const KitchenClayDiorama3D = lazy(() =>
  import('@/features/dashboard/bento/KitchenClayDiorama3D').then((m) => ({
    default: m.KitchenClayDiorama3D,
  })),
)

interface DashboardHeroProps {
  greetingName: string
  remainingQuota: number
  totalQuota: number
  fillRatio: number
  verifiedRupiah: number
  heldRupiah: number
  pendingCount: number
  highRiskCount: number
  isAgentBusy: boolean
}

export function DashboardHero({
  greetingName,
  remainingQuota,
  totalQuota,
  fillRatio,
  verifiedRupiah,
  heldRupiah,
  pendingCount,
  highRiskCount,
  isAgentBusy,
}: DashboardHeroProps) {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 1024px)').matches
      : false,
  )

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const filledBoxes = Math.max(0, totalQuota - remainingQuota)
  const fillPct =
    totalQuota > 0
      ? Math.min(100, Math.round((filledBoxes / totalQuota) * 100))
      : 0
  const isLowTotal = totalQuota > 0 && remainingQuota / totalQuota <= 0.2
  const ringR = 26
  const ringC = 2 * Math.PI * ringR
  const ringOffset = ringC - (fillPct / 100) * ringC

  return (
    <>
      {/* 1A. Mobile & Tablet Cockpit (< 1024px) */}
      <section
        data-tour="hero-quota"
        aria-label="Ringkasan Cepat Ponsel"
        className="rounded-[20px] border border-hairline bg-surface p-4 space-y-4 text-left lg:hidden"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-sans text-xl font-bold leading-tight tracking-[-0.025em] text-ink">
              Halo, {greetingName}.
            </h1>
            <p className="text-xs font-medium text-ink-muted">
              Ringkasan dapur hari ini
            </p>
          </div>
          {pendingCount > 0 && (
            <span
              className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold tabular-nums ${
                highRiskCount > 0
                  ? 'border-risk-border bg-risk-bg text-risk'
                  : 'border-wait-border bg-wait-bg text-wait'
              }`}
            >
              {pendingCount} perlu cek
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 rounded-[16px] border border-accent/25 bg-accent-soft/35 p-4 tabular-nums">
          <div className="min-w-0 space-y-1">
            <span className="inline-block text-[11px] font-bold uppercase tracking-[0.06em] text-accent">
              Sisa Kuota Hari Ini
            </span>
            <div className="flex items-baseline gap-1.5">
              <p className="font-sans text-4xl font-bold leading-none tracking-[-0.04em] text-ink">
                <CountUpNumber value={remainingQuota} />
              </p>
              <span className="text-sm font-bold text-ink">box kosong</span>
            </div>
            <p className="text-xs font-medium text-ink-muted">
              <strong className="text-ink">
                <CountUpNumber value={filledBoxes} /> terisi
              </strong>{' '}
              dari {totalQuota} kapasitas loyang
            </p>
          </div>

          <div className="relative flex size-[68px] shrink-0 items-center justify-center">
            <svg
              viewBox="0 0 64 64"
              className="size-full -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="32"
                cy="32"
                r={ringR}
                fill="none"
                stroke="rgba(3, 105, 161, 0.16)"
                strokeWidth="6"
              />
              <circle
                cx="32"
                cy="32"
                r={ringR}
                fill="none"
                stroke={isLowTotal ? '#0f172a' : '#0369a1'}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringC}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <span className="absolute text-xs font-bold text-ink">
              <CountUpNumber value={fillPct} format={(v) => `${v}%`} />
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 divide-x divide-hairline overflow-hidden rounded-[14px] border border-hairline bg-canvas tabular-nums">
          <div className="p-3">
            <span className="block text-[11px] font-semibold text-safe">
              Uang Cocok E-Wallet
            </span>
            <p className="mt-0.5 truncate text-sm font-bold text-safe">
              +<CountUpNumber value={verifiedRupiah} format={formatIdr} />
            </p>
          </div>
          <div className="p-3">
            <span
              className={`block text-[11px] font-semibold ${heldRupiah > 0 ? 'text-risk' : 'text-ink-muted'}`}
            >
              Struk Ditahan
            </span>
            <p
              className={`mt-0.5 truncate text-sm font-bold ${heldRupiah > 0 ? 'text-risk' : 'text-ink'}`}
            >
              <CountUpNumber value={heldRupiah} format={formatIdr} />
            </p>
          </div>
        </div>

        {pendingCount > 0 ? (
          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/persetujuan"
              className="t-press inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white no-underline whitespace-nowrap"
            >
              <span>Putuskan ({pendingCount})</span>
              <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </Link>
            <Link
              to="/stok"
              className="t-press inline-flex min-h-12 items-center justify-center rounded-full border border-hairline bg-canvas px-4 text-xs font-semibold text-ink no-underline whitespace-nowrap"
            >
              Cek Stok
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/pesanan"
              className="t-press inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white no-underline whitespace-nowrap"
            >
              <span>Pesanan</span>
              <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </Link>
            <Link
              to="/stok"
              className="t-press inline-flex min-h-12 items-center justify-center rounded-full border border-hairline bg-canvas px-4 text-xs font-semibold text-ink no-underline whitespace-nowrap"
            >
              Stok
            </Link>
          </div>
        )}
      </section>

      {/* 1B. Desktop Hero + 3D Matte-Clay Kitchen Diorama (lg+) */}
      <section
        data-tour="hero-quota"
        aria-label="Ringkasan Dapur Hari Ini"
        className="hidden lg:grid grid-cols-1 gap-8 items-center rounded-[26px] border border-hairline bg-surface p-8 lg:grid-cols-12 text-left"
      >
        <div className="space-y-5 lg:col-span-6">
          <div className="space-y-2">
            <h1 className="font-sans text-[clamp(2rem,3.4vw,3rem)] font-bold leading-[1.06] tracking-[-0.03em] text-ink">
              Halo, {greetingName}.
            </h1>
            <p className="text-sm font-medium text-ink-muted">
              Tersisa{' '}
              <strong className="text-ink tabular-nums">
                <CountUpNumber value={remainingQuota} /> dari {totalQuota} box
              </strong>{' '}
              loyang hari ini ·{' '}
              <strong className="text-safe tabular-nums">
                +<CountUpNumber value={verifiedRupiah} format={formatIdr} />
              </strong>{' '}
              cocok e-wallet.
            </p>
          </div>

          {pendingCount > 0 ? (
            <div
              className={`rounded-[18px] border p-4 sm:p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between ${
                highRiskCount > 0
                  ? 'border-risk-border bg-risk-bg'
                  : 'border-wait-border bg-wait-bg'
              }`}
            >
              <div className="flex items-start gap-3">
                <ShieldAlert
                  className={`mt-0.5 size-5 shrink-0 ${
                    highRiskCount > 0 ? 'text-risk' : 'text-wait'
                  }`}
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <p
                    className={`text-sm font-bold ${
                      highRiskCount > 0 ? 'text-risk' : 'text-wait'
                    }`}
                  >
                    {highRiskCount > 0
                      ? `Perlu Tindakan: ${highRiskCount} Struk Bermasalah Ditahan`
                      : `${pendingCount} Pesanan Menunggu Persetujuan Anda`}
                  </p>
                  <p className="text-xs font-medium text-ink-muted leading-relaxed">
                    {heldRupiah > 0
                      ? `Nominal ${formatIdr(heldRupiah)} tidak cocok mutasi e-wallet dan belum memotong kuota stok.`
                      : 'Tinjau bukti transfer e-wallet dan kuota stok sebelum diproses.'}
                  </p>
                </div>
              </div>

              <Link
                to="/persetujuan"
                className="t-press inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white hover:bg-ink-hover no-underline whitespace-nowrap"
              >
                <span>Putuskan ({pendingCount})</span>
                <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-3 pt-1">
              <Link
                to="/pesanan"
                className="t-press inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white hover:bg-ink-hover no-underline whitespace-nowrap"
              >
                <span>Lihat Pesanan Masuk</span>
                <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
              </Link>
              <Link
                to="/stok"
                className="t-press inline-flex min-h-12 items-center justify-center rounded-full border border-hairline bg-canvas px-6 py-2.5 text-sm font-semibold text-ink hover:border-ink no-underline whitespace-nowrap"
              >
                Kelola Stok
              </Link>
            </div>
          )}
        </div>

        <div className="lg:col-span-6">
          {isDesktop && (
            <Suspense
              fallback={
                <div
                  className="min-h-[280px] w-full rounded-[22px] border border-hairline bg-canvas/60"
                  aria-hidden="true"
                />
              }
            >
              <KitchenClayDiorama3D
                fillRatio={fillRatio}
                isBusy={isAgentBusy}
              />
            </Suspense>
          )}
        </div>
      </section>
    </>
  )
}
