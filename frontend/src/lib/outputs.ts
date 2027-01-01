import type { RetryOutboundResponse } from '../types/api'
import { apiFetch, apiFetchBlob, sanitizeDownloadFilename } from './http'

const BLOB_REVOKE_DELAY_MS = 60_000

export async function retryOutboundMessage(
  auditId: string,
): Promise<RetryOutboundResponse> {
  return apiFetch<RetryOutboundResponse>(
    `/api/audit-logs/${encodeURIComponent(auditId)}/retry-outbound`,
    { method: 'POST' },
  )
}

function isIosWebKitBrowser(): boolean {
  if (typeof navigator === 'undefined') return false
  return (
    /iP(ad|hone|od)/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

export async function downloadIascBundlePdf(approvalId: string): Promise<void> {
  const { blob, filename } = await apiFetchBlob(
    `/api/approvals/${encodeURIComponent(approvalId)}/iasc-bundle.pdf`,
    { method: 'GET' },
  )

  const objectUrl = URL.createObjectURL(blob)
  const safeName = sanitizeDownloadFilename(
    filename ?? `iasc-bundle-${approvalId.slice(0, 8)}.pdf`,
  )
  try {
    if (isIosWebKitBrowser()) {
      const opened = window.open(objectUrl, '_blank', 'noopener')
      if (!opened) {
        window.location.assign(objectUrl)
      }
    } else {
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = safeName
      document.body.appendChild(link)
      link.click()
      link.remove()
    }
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), BLOB_REVOKE_DELAY_MS)
  }
}
