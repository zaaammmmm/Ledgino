import type { CSSProperties } from 'react'
import { Send, X } from 'lucide-react'
import {
  BUSINESS_CATEGORIES,
  getInitials,
  PAYMENT_CHANNELS,
  type BusinessCategoryOption,
  type PaymentChannelOption,
} from '@/lib/orders/orderFilters'
import { useOrderSimulator } from '@/hooks/orders/useOrderSimulator'

interface OrderSimulatorDrawerProps {
  isOpen: boolean
  isMockMode: boolean
  onClose: () => void
  onSuccessRefresh: () => void
}

export function OrderSimulatorDrawer({
  isOpen,
  isMockMode,
  onClose,
  onSuccessRefresh,
}: OrderSimulatorDrawerProps) {
  const sim = useOrderSimulator({ isMockMode, onSuccessRefresh })

  if (!isOpen) return null

  return (
    <div
      className="t-modal-backdrop fixed inset-0 z-50 flex items-end bg-ink/50 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] backdrop-blur-[2px] lg:static lg:inset-auto lg:z-auto lg:block lg:bg-transparent lg:p-0 lg:backdrop-blur-none lg:animate-none"
      onClick={onClose}
    >
      <section
        data-surface="dark"
        aria-label="Form Simulator Pesan Uji"
        onClick={(e) => e.stopPropagation()}
        style={{ '--t-origin': 'top right' } as CSSProperties}
        className="t-modal-surface lg:t-collapse-in w-full max-h-[86dvh] overflow-y-auto lg:max-h-none lg:overflow-visible rounded-[22px] bg-night p-5 sm:p-7 text-on-night space-y-5 lg:space-y-6 shadow-[0_24px_60px_rgba(15,23,42,0.4)] lg:shadow-none"
      >
        <div className="flex flex-col gap-3 border-b border-white/14 pb-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-focus-dark">
                Simulator Inbox Web
              </p>
              <h2 className="text-base sm:text-xl font-bold tracking-[-0.02em] text-white">
                Kirim Pesan Uji Pelanggan
              </h2>
            </div>
            <button
              type="button"
              aria-label="Tutup simulator"
              onClick={onClose}
              className="t-press inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20 lg:hidden"
            >
              <X className="size-4" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-on-night-muted">
              Contoh cepat:
            </span>
            <button
              type="button"
              onClick={() => sim.applySimulatorPreset('VALID')}
              className="t-press min-h-10 rounded-full border border-white/20 bg-white/8 px-3.5 text-xs font-semibold text-white hover:bg-white/16"
            >
              Contoh GoPay
            </button>
            <button
              type="button"
              onClick={() => sim.applySimulatorPreset('MISMATCH')}
              className="t-press min-h-10 rounded-full border border-white/20 bg-white/8 px-3.5 text-xs font-semibold text-white hover:bg-white/16"
            >
              Contoh ShopeePay
            </button>
          </div>
        </div>

        {sim.formFeedback && (
          <div
            role={sim.formFeedback.type === 'error' ? 'alert' : 'status'}
            className={`rounded-[14px] border px-4 py-3 text-sm font-medium ${
              sim.formFeedback.type === 'error'
                ? 'border-red-400/40 bg-red-950/50 text-red-200'
                : 'border-emerald-400/35 bg-emerald-950/40 text-emerald-200'
            }`}
          >
            {sim.formFeedback.text}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <form
            onSubmit={sim.handleSubmitTestOrder}
            className="space-y-4 lg:col-span-7"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="sim-business-name"
                  className="block text-xs font-semibold text-on-night-muted"
                >
                  Nama Usaha (UMKM) *
                </label>
                <input
                  id="sim-business-name"
                  type="text"
                  required
                  value={sim.businessName}
                  onChange={(e) => sim.setBusinessName(e.target.value)}
                  placeholder="Contoh: Dapur Kebuli Ibu Sari"
                  className="min-h-12 w-full rounded-[14px] border border-white/18 bg-white/6 px-4 text-sm text-white placeholder:text-on-night-muted/70 focus:border-focus-dark focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="sim-category"
                  className="block text-xs font-semibold text-on-night-muted"
                >
                  Kategori Usaha *
                </label>
                <select
                  id="sim-category"
                  value={sim.businessCategory}
                  onChange={(e) =>
                    sim.setBusinessCategory(
                      e.target.value as BusinessCategoryOption,
                    )
                  }
                  className="min-h-12 w-full rounded-[14px] border border-white/18 bg-night-card px-4 text-sm font-medium text-white focus:border-focus-dark focus:outline-none"
                >
                  {BUSINESS_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-night text-white">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="sim-phone"
                  className="block text-xs font-semibold text-on-night-muted"
                >
                  No HP (WhatsApp) *
                </label>
                <input
                  id="sim-phone"
                  type="tel"
                  required
                  value={sim.senderPhone}
                  onChange={(e) => sim.setSenderPhone(e.target.value)}
                  placeholder="62812xxxx"
                  className="min-h-12 w-full rounded-[14px] border border-white/18 bg-white/6 px-4 text-sm tabular-nums text-white placeholder:text-on-night-muted/70 focus:border-focus-dark focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="sim-payment-channel"
                  className="block text-xs font-semibold text-on-night-muted"
                >
                  Mutasi E-Wallet *
                </label>
                <select
                  id="sim-payment-channel"
                  value={sim.paymentChannel}
                  onChange={(e) =>
                    sim.setPaymentChannel(e.target.value as PaymentChannelOption)
                  }
                  className="min-h-12 w-full rounded-[14px] border border-white/18 bg-night-card px-4 text-sm font-medium text-white focus:border-focus-dark focus:outline-none"
                >
                  {PAYMENT_CHANNELS.map((ch) => (
                    <option
                      key={ch.value}
                      value={ch.value}
                      className="bg-night text-white"
                    >
                      {ch.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="sim-ewallet-number"
                className="block text-xs font-semibold text-focus-dark"
              >
                Nomor E-Wallet ({sim.selectedPaymentMeta.label}) *
              </label>
              <input
                id="sim-ewallet-number"
                type="tel"
                required
                value={sim.ewalletNumber}
                onChange={(e) => sim.setEwalletNumber(e.target.value)}
                placeholder="Contoh: 081234567890"
                className="min-h-12 w-full rounded-[14px] border border-focus-dark/45 bg-white/8 px-4 text-sm tabular-nums text-white placeholder:text-on-night-muted/70 focus:border-focus-dark focus:outline-none"
              />
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={sim.isSubmitting}
                className="t-press inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-ink hover:bg-canvas disabled:opacity-60 whitespace-nowrap"
              >
                <Send className="size-4" strokeWidth={1.8} aria-hidden="true" />
                <span>
                  {sim.isSubmitting ? 'Mengirim...' : 'Jalankan Simulasi'}
                </span>
              </button>
            </div>
          </form>

          <aside
            aria-label="Pratinjau Simulasi UMKM"
            className="rounded-[18px] border border-white/14 bg-white/5 p-5 space-y-4 lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/12 pb-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-focus-dark">
                Pratinjau Data Simulasi
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                {sim.businessCategory}
              </span>
            </div>

            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex size-12 shrink-0 items-center justify-center rounded-[12px] bg-white/14 text-xs font-bold text-white"
              >
                {getInitials(sim.businessName || 'UMKM')}
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="truncate text-sm font-bold text-white">
                  {sim.businessName || 'Nama Usaha UMKM'}
                </p>
                <p className="text-xs text-on-night-muted tabular-nums">
                  WA: {sim.senderPhone || '6281200001122'}
                </p>
                <div className="rounded-[12px] border border-white/12 bg-white/8 p-3 text-xs leading-relaxed text-white/90 space-y-1 tabular-nums">
                  <p className="font-semibold text-focus-dark">
                    E-Wallet · {sim.selectedPaymentMeta.label}
                  </p>
                  <p className="text-white">
                    No. E-Wallet: {sim.ewalletNumber || 'Belum diisi'}
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  )
}
