import { ArrowRight, Loader2 } from 'lucide-react'

const CHECK_STEPS = [
  { num: '01', label: 'Baca Foto Struk' },
  { num: '02', label: 'Cocok Mutasi E-Wallet' },
  { num: '03', label: 'Kunci Kuota Stok' },
] as const

interface FirstLoginCheckConsoleProps {
  goalPrompt: string
  onGoalPromptChange: (value: string) => void
  isBusy: boolean
  activeStep: number
  onSubmitCheck: () => void
}

export function FirstLoginCheckConsole({
  goalPrompt,
  onGoalPromptChange,
  isBusy,
  activeStep,
  onSubmitCheck,
}: FirstLoginCheckConsoleProps) {
  return (
    <div className="t-panel-swap space-y-4">
      <div
        data-surface="dark"
        data-tour="check-console"
        className="rounded-[20px] sm:rounded-[22px] bg-night p-4 sm:p-7 text-on-night space-y-4 sm:space-y-6"
      >
        <div className="grid grid-cols-1 gap-4 lg:gap-6 lg:grid-cols-12 lg:items-end">
          <div className="space-y-1 sm:space-y-2 lg:col-span-6">
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.08em] text-focus-dark">
              Langkah Pertama · Periksa &amp; Tinjau
            </p>
            <h2 className="font-sans text-lg sm:text-2xl font-bold leading-snug tracking-[-0.02em] text-white">
              Periksa bukti transfer masuk untuk memulai.
            </h2>
            <p className="hidden sm:block text-sm font-normal leading-relaxed text-on-night-muted">
              Karena Anda baru masuk, tekan Periksa Struk agar asisten mencocokkan pesanan pertama ke mutasi e-wallet.
            </p>
          </div>

          <div className="flex flex-col gap-3 lg:col-span-6">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                onSubmitCheck()
              }}
              className="flex flex-col gap-2 sm:flex-row sm:items-center sm:rounded-full sm:border sm:border-white/20 sm:bg-white/8 sm:p-1.5"
            >
              <label htmlFor="custom-check-prompt" className="sr-only">
                Instruksi pemeriksaan pesanan
              </label>
              <input
                id="custom-check-prompt"
                type="text"
                value={goalPrompt}
                onChange={(e) => onGoalPromptChange(e.target.value)}
                disabled={isBusy}
                placeholder="Tulis perintah khusus, atau langsung tekan Periksa..."
                className="min-h-12 w-full sm:flex-1 rounded-full border border-white/20 bg-white/8 px-4 text-sm font-medium text-white placeholder:text-on-night-muted focus:outline-none sm:min-h-11 sm:border-0 sm:bg-transparent"
              />
              <button
                type="submit"
                disabled={isBusy}
                className="t-press inline-flex min-h-12 w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-ink hover:bg-canvas disabled:opacity-55 whitespace-nowrap"
              >
                {isBusy ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    <span>Memeriksa...</span>
                  </>
                ) : (
                  <>
                    <span>Periksa Struk</span>
                    <ArrowRight
                      className="size-4"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        <div className="hidden sm:grid grid-cols-3 gap-3 border-t border-white/14 pt-5">
          {CHECK_STEPS.map((st, idx) => {
            const reached = activeStep >= idx + 1
            return (
              <div key={st.num} className="flex items-center gap-3 text-left">
                <span
                  className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums ${
                    reached
                      ? 'border-focus-dark bg-focus-dark/15 text-focus-dark'
                      : 'border-white/20 text-on-night-muted'
                  }`}
                >
                  {st.num}
                </span>
                <span
                  className={`text-xs sm:text-sm font-medium ${
                    reached ? 'text-white' : 'text-on-night-muted'
                  }`}
                >
                  {st.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="rounded-[20px] sm:rounded-[22px] border border-dashed border-hairline bg-surface p-6 text-left space-y-2">
        <p className="text-base font-bold text-ink">
          Belum ada hasil pemeriksaan pesanan.
        </p>
        <p className="text-xs sm:text-sm font-medium text-ink-muted max-w-[54ch]">
          Setelah pemeriksaan pertama selesai, pesanan baru akan masuk secara real-time dan Anda bisa langsung memutuskannya tanpa perlu menekan Periksa lagi.
        </p>
      </div>
    </div>
  )
}
