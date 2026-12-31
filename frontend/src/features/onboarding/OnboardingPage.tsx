import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'
import { useOnboardingFlow } from '@/hooks/useOnboardingFlow'
import { UmkmSetupStepFields } from './UmkmSetupStepFields'

export function OnboardingPage() {
  const flow = useOnboardingFlow()

  return (
    <div className="landing-font-unified relative flex min-h-dvh flex-col bg-canvas text-ink">
      {/* Hairline progress bar across top edge */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-30 h-[2px] bg-hairline/70"
      >
        <div
          style={{ width: `${flow.progressPct}%` }}
          className="h-full bg-ink transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        />
      </div>

      <header className="mx-auto flex w-full max-w-[540px] items-center justify-between gap-3 px-4 pt-[calc(1.25rem+env(safe-area-inset-top,0px))] pb-3 sm:px-6 sm:pt-8">
        <Link
          to="/"
          aria-label="Ledgino, Beranda"
          className="inline-flex min-h-10 items-center no-underline"
        >
          <BrandMark tone="light" size="sm" />
        </Link>

        {flow.canReturnToProfile ? (
          <button
            type="button"
            onClick={flow.navigateToProfile}
            className="rounded-full px-2 py-1 text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
          >
            Kembali ke Profil
          </button>
        ) : (
          <span className="font-mono text-xs font-medium text-ink-muted tabular-nums">
            {flow.activeMeta.num} / 0{flow.totalSteps}
          </span>
        )}
      </header>

      <main className="mx-auto flex w-full max-w-[540px] flex-1 flex-col justify-center px-4 py-4 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] sm:px-6">
        <form
          onSubmit={flow.handleNextOrSubmit}
          className="space-y-8 rounded-[24px] border border-hairline bg-surface p-6 shadow-[0_14px_38px_rgba(15,23,42,0.06)] sm:p-10"
        >
          <div className="space-y-4">
            <p className="font-mono text-xs font-medium tracking-[0.06em] uppercase text-accent tabular-nums">
              {flow.activeMeta.num} · {flow.activeMeta.label}
            </p>

            <div key={flow.step} className="t-panel-swap space-y-4">
              <UmkmSetupStepFields
                step={flow.step}
                businessName={flow.businessName}
                category={flow.category}
                stockProps={{
                  draft: flow.stockDraft,
                  addedStocks: flow.addedStocks,
                  editingStockId: flow.editingStockId,
                  onDraftChange: flow.patchStockDraft,
                  onApplyPreset: flow.handleApplyPreset,
                  onAddStockItem: flow.commitStockDraft,
                  onEditStockItem: flow.handleStartEditStock,
                  onCancelEditStock: flow.handleCancelEditStock,
                  onRemoveStockItem: flow.handleRemoveStockItem,
                  onSkipStep: flow.handleSkipStockStep,
                }}
                whatsappNumber={flow.whatsappNumber}
                ewalletProvider={flow.ewalletProvider}
                ewalletNumber={flow.ewalletNumber}
                onBusinessNameChange={flow.setBusinessName}
                onCategoryChange={flow.handleCategoryChange}
                onWhatsappNumberChange={flow.setWhatsappNumber}
                onEwalletProviderChange={flow.setEwalletProvider}
                onEwalletNumberChange={flow.setEwalletNumber}
                onFillDemoExample={flow.fillDemoExample}
              />

              {flow.stepError && (
                <p role="alert" className="text-xs font-semibold text-risk">
                  {flow.stepError}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            {flow.step > 0 ? (
              <button
                type="button"
                onClick={flow.handleBack}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
              >
                <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                <span>Kembali</span>
              </button>
            ) : (
              <span aria-hidden="true" />
            )}

            <button
              type="submit"
              disabled={flow.isSaving}
              className="nav-btn-wipe t-press inline-flex min-h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-ink px-5 text-sm font-semibold text-white disabled:opacity-65 sm:px-6"
            >
              <span>
                {flow.isSaving ? 'Menyimpan...' : flow.activeMeta.nextCta}
              </span>
              <ArrowRight
                className="nav-btn-arrow size-4 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
            </button>
          </div>
        </form>
      </main>
    </div>
  )
}
