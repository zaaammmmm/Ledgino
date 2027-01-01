import { useRef, type RefObject } from 'react'
import { X } from 'lucide-react'
import { ReceiptModalSkeleton } from '@/components/ui/SectionSkeletons'
import { useDialogFocus } from '@/hooks/useDialogFocus'
import { formatIdr } from '@/lib/formatters'
import type { ChatReceiptResponse } from '@/types/api'

interface ReceiptPreviewModalProps {
  chatId: string | null
  loading: boolean
  error: string | null
  receipt: ChatReceiptResponse | null
  closeBtnRef: RefObject<HTMLButtonElement | null>
  onClose: () => void
  onRetry: (chatId: string) => void
}

export function ReceiptPreviewModal({
  chatId,
  loading,
  error,
  receipt,
  closeBtnRef,
  onClose,
  onRetry,
}: ReceiptPreviewModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  useDialogFocus(Boolean(chatId), dialogRef, onClose, closeBtnRef)

  if (!chatId) return null

  return (
    <div
      className="t-modal-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/50 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-labelledby="receipt-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="t-modal-surface w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-[22px] border border-hairline bg-surface shadow-modal text-left"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-hairline bg-surface px-5 sm:px-6 py-4">
          <h2 id="receipt-modal-title" className="text-base font-bold text-ink">
            Detail Bukti Transfer
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            aria-label="Tutup pratinjau struk"
            onClick={onClose}
            className="t-press inline-flex size-11 items-center justify-center rounded-full border border-hairline bg-canvas text-ink hover:border-ink"
          >
            <X className="size-4" strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {loading && <ReceiptModalSkeleton />}

          {error && (
            <div
              role="alert"
              className="rounded-[14px] border border-risk-border bg-risk-bg p-4 text-sm text-risk space-y-3"
            >
              <p>{error}</p>
              <button
                type="button"
                onClick={() => onRetry(chatId)}
                className="min-h-10 rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-white hover:bg-ink-hover"
              >
                Muat Ulang
              </button>
            </div>
          )}

          {receipt && (
            <>
              {receipt.receipt_image_data ? (
                <img
                  src={
                    receipt.receipt_image_data.startsWith('data:')
                      ? receipt.receipt_image_data
                      : `data:image/jpeg;base64,${receipt.receipt_image_data}`
                  }
                  alt="Foto bukti transfer pelanggan"
                  width={640}
                  height={480}
                  className="aspect-4/3 w-full rounded-[14px] border border-hairline bg-canvas object-contain"
                />
              ) : (
                <div className="rounded-[14px] border border-dashed border-hairline bg-canvas p-6 text-left text-sm text-ink-muted">
                  Pratinjau foto asli tampil saat server backend aktif. Data ekstraksi struk tetap dapat diperiksa di bawah ini.
                </div>
              )}

              {receipt.extracted_receipt_cache && (
                <dl className="divide-y divide-hairline rounded-[16px] border border-hairline bg-canvas px-4 text-sm">
                  <div className="flex items-center justify-between gap-2 py-3">
                    <dt className="text-xs font-medium text-ink-muted">
                      Nominal di Struk
                    </dt>
                    <dd className="font-bold tabular-nums text-ink">
                      {receipt.extracted_receipt_cache.claimed_amount_idr
                        ? formatIdr(receipt.extracted_receipt_cache.claimed_amount_idr)
                        : 'Belum terbaca'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-3">
                    <dt className="text-xs font-medium text-ink-muted">
                      Nama Pengirim
                    </dt>
                    <dd className="font-semibold text-ink">
                      {receipt.extracted_receipt_cache.claimed_sender_name ?? '-'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-3">
                    <dt className="text-xs font-medium text-ink-muted">
                      Kode Referensi
                    </dt>
                    <dd className="text-xs font-semibold tabular-nums text-ink">
                      {receipt.extracted_receipt_cache.claimed_reference_code ?? '-'}
                    </dd>
                  </div>
                </dl>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
