import { useState } from 'react'
import { AlertTriangle, Download } from 'lucide-react'
import { downloadIascBundlePdf } from '../../lib/outputs'
import type { ExecutedOrderAudit, IncomingChatSummary } from '../../types/api'

interface IascPdfTabProps {
  auditLogs: ExecutedOrderAudit[]
  chatsById: Map<string, IncomingChatSummary>
}

export function IascPdfTab({ auditLogs, chatsById }: IascPdfTabProps) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const readyLogs = auditLogs.filter((log) => log.iasc_pdf_ready)

  async function handleDownload(approvalId: string) {
    if (downloadingId) return
    setDownloadingId(approvalId)
    setErrorMessage(null)

    try {
      await downloadIascBundlePdf(approvalId)
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? `Gagal mengunduh PDF IASC: ${err.message}`
          : 'Gagal mengunduh bundel PDF indikasi ketidaksesuaian.',
      )
    } finally {
      setDownloadingId(null)
    }
  }

  if (readyLogs.length === 0) {
    return (
      <div
        role="status"
        className="rounded-[16px] border border-navy/14 bg-canvas px-5 py-8 text-center space-y-1.5"
      >
        <p className="text-sm font-semibold text-navy">
          Belum ada bundel PDF IASC siap unduh
        </p>
        <p className="text-xs leading-relaxed text-navy-muted">
          Bundel bukti indikasi ketidaksesuaian pembayaran muncul setelah
          pemilik menyetujui penahanan pesanan pada High-Risk Gate.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[12px] border border-maroon bg-danger-tint px-3.5 py-2.5 text-xs font-medium text-maroon"
        >
          <AlertTriangle
            className="mt-0.5 size-3.5 shrink-0"
            aria-hidden="true"
          />
          <span>{errorMessage}</span>
        </div>
      )}

      <ul className="space-y-3">
        {readyLogs.map((log) => {
          const chat = chatsById.get(log.chat_id)
          const isDownloading = downloadingId === log.approval_id

          return (
            <li
              key={log.id}
              className="rounded-[16px] border border-maroon/35 bg-surface p-4 space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded bg-maroon px-2 py-0.5 font-mono text-[11px] font-medium text-white">
                  <AlertTriangle className="size-3 shrink-0" aria-hidden="true" />
                  [RISIKO TINGGI: SELISIH MUTASI]
                </span>
                <span className="font-mono text-[11px] text-navy-muted">
                  ID: {log.approval_id.slice(0, 8)}
                </span>
              </div>

              <div className="space-y-0.5">
                <p className="font-semibold text-navy">
                  {chat?.sender_display_name ?? 'Pengirim Ditahan'}{' '}
                  {chat?.sender_phone_masked && (
                    <span className="font-mono font-normal text-navy-muted">
                      ({chat.sender_phone_masked})
                    </span>
                  )}
                </p>
                <p className="text-navy-muted">
                  Siap dilampirkan ke{' '}
                  <code className="font-mono text-[11px]">iasc.ojk.go.id</code>{' '}
                  apabila pemilik menyimpulkan indikasi penipuan.
                </p>
              </div>

              <button
                type="button"
                disabled={downloadingId !== null}
                onClick={() => void handleDownload(log.approval_id)}
                className="inline-flex min-h-11 items-center gap-2 rounded-[12px] bg-maroon px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-maroon-dark disabled:opacity-65"
              >
                <Download className="size-3.5 shrink-0" aria-hidden="true" />
                {isDownloading
                  ? 'Mengunduh PDF...'
                  : 'Unduh PDF Indikasi Ketidaksesuaian'}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
