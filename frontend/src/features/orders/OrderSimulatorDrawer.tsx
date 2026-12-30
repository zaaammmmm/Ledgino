import { useEffect } from 'react'
import type { CSSProperties } from 'react'
import { ImagePlus, Send, Trash2, X } from 'lucide-react'
import { getInitials } from '@/lib/orders/orderFilters'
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

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="t-modal-backdrop fixed inset-0 z-50 flex items-end bg-ink/50 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] backdrop-blur-[2px] lg:static lg:inset-auto lg:z-auto lg:block lg:bg-transparent lg:p-0 lg:backdrop-blur-none lg:animate-none"
      onClick={onClose}
    >
      <section
        data-surface="dark"
        aria-label="Form Simulator Pesan Uji Pembeli"
        onClick={(e) => e.stopPropagation()}
        style={{ '--t-origin': 'top right' } as CSSProperties}
        className="t-modal-surface lg:t-collapse-in w-full max-h-[86dvh] overflow-y-auto lg:max-h-none lg:overflow-visible rounded-[22px] bg-night p-5 sm:p-7 text-on-night space-y-5 lg:space-y-6 shadow-[0_24px_60px_rgba(15,23,42,0.4)] lg:shadow-none"
      >
        <div className="flex flex-col gap-3 border-b border-white/14 pb-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-focus-dark">
                Simulator WhatsApp Web
              </p>
              <h2 className="text-base sm:text-xl font-bold tracking-[-0.02em] text-white">
                Kirim Pesan Pesanan Pembeli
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
              className="t-press min-h-11 rounded-full border border-white/20 bg-white/8 px-3.5 text-xs font-semibold text-white hover:bg-white/16"
            >
              Contoh Pesanan Sah
            </button>
            <button
              type="button"
              onClick={() => sim.applySimulatorPreset('MISMATCH')}
              className="t-press min-h-11 rounded-full border border-white/20 bg-white/8 px-3.5 text-xs font-semibold text-white hover:bg-white/16"
            >
              Contoh Struk Selisih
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
                  htmlFor="sim-sender-name"
                  className="block text-xs font-semibold text-on-night-muted"
                >
                  Nama Pembeli *
                </label>
                <input
                  id="sim-sender-name"
                  type="text"
                  required
                  value={sim.senderDisplayName}
                  onChange={(e) => sim.setSenderDisplayName(e.target.value)}
                  placeholder="Contoh: Rina Kartika"
                  className="min-h-12 w-full rounded-[14px] border border-white/18 bg-white/6 px-4 text-sm text-white placeholder:text-on-night-muted/70 focus:border-focus-dark focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="sim-sender-phone"
                  className="block text-xs font-semibold text-on-night-muted"
                >
                  No HP WhatsApp Pembeli *
                </label>
                <input
                  id="sim-sender-phone"
                  type="tel"
                  required
                  value={sim.senderPhone}
                  onChange={(e) => sim.setSenderPhone(e.target.value)}
                  placeholder="628120000xxxx"
                  className="min-h-12 w-full rounded-[14px] border border-white/18 bg-white/6 px-4 text-sm tabular-nums text-white placeholder:text-on-night-muted/70 focus:border-focus-dark focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="sim-message-text"
                  className="block text-xs font-semibold text-on-night-muted"
                >
                  Isi Chat Pesanan (Menu, Jumlah, Kloter, Nominal, Ref) *
                </label>
                <span className="font-mono text-[11px] text-on-night-muted tabular-nums">
                  {sim.messageText.length}/{sim.maxMessageChars}
                </span>
              </div>
              <textarea
                id="sim-message-text"
                rows={3}
                required
                maxLength={sim.maxMessageChars}
                value={sim.messageText}
                onChange={(e) => sim.setMessageText(e.target.value)}
                placeholder="Contoh: Kak pesan Nasi Kebuli Ayam 6 box untuk PO Sabtu Pagi, transfer Rp270.000 ref REF-SBA-001."
                className="w-full rounded-[14px] border border-white/18 bg-white/6 px-4 py-3 text-sm leading-relaxed text-white placeholder:text-on-night-muted/70 focus:border-focus-dark focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="sim-receipt-file"
                className="block text-xs font-semibold text-on-night-muted"
              >
                Lampiran Foto Struk (Opsional, otomatis diperkecil maks 768px)
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                <label
                  htmlFor="sim-receipt-file"
                  className="t-press inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-white/22 bg-white/8 px-4 text-xs font-semibold text-white hover:bg-white/16"
                >
                  <ImagePlus
                    className="size-4 shrink-0 text-focus-dark"
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                  <span>
                    {sim.isCompressingReceipt
                      ? 'Mengompresi gambar...'
                      : sim.receiptFileName
                        ? 'Ganti Foto Struk'
                        : 'Pilih Foto Struk'}
                  </span>
                </label>
                <input
                  id="sim-receipt-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void sim.handleReceiptFileChange(e)}
                  className="sr-only"
                />

                {sim.receiptFileName && (
                  <div className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/14 bg-white/6 pl-3.5 pr-2 text-xs text-white/90">
                    <span className="max-w-[180px] truncate">
                      {sim.receiptFileName}
                    </span>
                    <button
                      type="button"
                      onClick={sim.clearReceipt}
                      aria-label="Hapus lampiran foto struk"
                      className="inline-flex size-8 items-center justify-center rounded-full text-red-200 hover:bg-red-500/20"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={sim.isSubmitting || sim.isCompressingReceipt}
                className="t-press inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-ink hover:bg-canvas disabled:opacity-60 whitespace-nowrap"
              >
                <Send className="size-4" strokeWidth={1.8} aria-hidden="true" />
                <span>
                  {sim.isSubmitting ? 'Mengirim...' : 'Kirim ke Inbox Agen'}
                </span>
              </button>
            </div>
          </form>

          <aside
            aria-label="Pratinjau Pesan Pembeli"
            className="rounded-[18px] border border-white/14 bg-white/5 p-5 space-y-4 lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/12 pb-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-focus-dark">
                Pratinjau Chat Masuk
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                WEB_SIMULATOR
              </span>
            </div>

            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-white/14 text-xs font-bold text-white"
              >
                {getInitials(sim.senderDisplayName || 'PB')}
              </span>
              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <p className="truncate text-sm font-bold text-white">
                    {sim.senderDisplayName || 'Nama Pembeli'}
                  </p>
                  <p className="text-xs text-on-night-muted tabular-nums">
                    {sim.senderPhone || '628120000xxxx'}
                  </p>
                </div>

                <div className="rounded-[14px] rounded-tl-[4px] border border-white/12 bg-white/8 p-3.5 text-xs leading-relaxed text-white/95 space-y-2.5">
                  <p className="whitespace-pre-wrap break-words">
                    {sim.messageText || 'Tulis isi pesan pesanan pembeli...'}
                  </p>
                  {sim.receiptDataUrl ? (
                    <img
                      src={sim.receiptDataUrl}
                      alt="Pratinjau foto struk transfer yang diunggah"
                      width={320}
                      height={180}
                      className="max-h-36 w-auto rounded-[10px] border border-white/15 object-cover"
                    />
                  ) : (
                    <p className="text-[11px] text-on-night-muted">
                      Tanpa lampiran gambar struk.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  )
}
