import { useState } from 'react'
import { AlertTriangle, Download, FileText } from 'lucide-react'
import { downloadIascBundlePdf } from '@/lib/outputs'
import { ListPagination } from '@/components/ui/ListPagination'
import { usePagination } from '@/hooks/usePagination'
import type { ExecutedOrderAudit, IncomingChatSummary } from '@/types/api'

interface IascPdfTabProps {
  auditLogs: ExecutedOrderAudit[]
  chatsById: Map<string, IncomingChatSummary>
}

export function IascPdfTab({ auditLogs, chatsById }: IascPdfTabProps) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const readyLogs = auditLogs.filter((log) => log.iasc_pdf_ready)
  const pagination = usePagination(readyLogs, 5)

  async function handleDownload(approvalId: string) {
    if (downloadingId) return
    setDownloadingId(approvalId)
    setErrorMessage(null)

    try {
      await downloadIascBundlePdf(approvalId)
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? `Gagal mengunduh berkas PDF: ${err.message}`
          : 'Gagal mengunduh bukti PDF.',
      )
    } finally {
      setDownloadingId(null)
    }
  }

  if (readyLogs.length === 0) {
    return (
      <div
        role="status"
        className="rounded-[14px] border border-hairline bg-canvas px-6 py-10 text-center space-y-1.5"
      >
        <p className="text-base font-semibold text-ink">
          Belum ada berkas bukti PDF
        </p>
        <p className="text-sm text-ink-muted">
          Bukti PDF siap lapor akan otomatis muncul di sini saat Anda menahan
          pesanan dengan struk tidak cocok.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[10px] border border-risk-border bg-risk-bg px-4 py-3 text-sm font-medium text-risk"
        >
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{errorMessage}</span>
        </div>
      )}

      <ul className="space-y-3.5">
        {pagination.pageItems.map((log) => {
          const chat = chatsById.get(log.chat_id)
          const isDownloading = downloadingId === log.approval_id

          return (
            <li
              key={log.id}
              className="flex flex-col gap-4 rounded-[16px] border border-risk-border bg-risk-bg p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3.5">
                <span
                  aria-hidden="true"
                  className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-risk text-white"
                >
                  <FileText className="size-5" strokeWidth={1.9} />
                </span>
                <div className="space-y-1">
                  <p className="text-base font-bold text-ink">
                    Bukti Selisih · {chat?.sender_display_name ?? 'Pesanan Ditahan'}
                  </p>
                  <p className="text-xs leading-relaxed text-ink-muted">
                    Dokumen ringkasan struk vs catatan bank siap dilampirkan ke{' '}
                    <code className="font-mono">iasc.ojk.go.id</code> bila
                    diperlukan.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={downloadingId !== null}
                onClick={() => void handleDownload(log.approval_id)}
                className="inline-flex min-h-12 w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-[10px] bg-risk px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-risk-hover disabled:opacity-65"
              >
                <Download className="size-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />
                <span>
                  {isDownloading ? 'Mengunduh...' : 'Unduh Bukti PDF'}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <ListPagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        totalItems={pagination.totalItems}
        startIndex={pagination.startIndex}
        endIndex={pagination.endIndex}
        onPageChange={pagination.setPage}
        itemLabel="berkas PDF"
        className="px-0 sm:px-0 pb-0"
      />
    </div>
  )
}
