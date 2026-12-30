import type { RetryOutboundResponse } from '../types/api'
import { apiFetch, apiFetchBlob } from './http'

export async function retryOutboundMessage(
  auditId: string,
): Promise<RetryOutboundResponse> {
  return apiFetch<RetryOutboundResponse>(
    `/api/audit-logs/${encodeURIComponent(auditId)}/retry-outbound`,
    { method: 'POST' },
  )
}

export async function downloadIascBundlePdf(approvalId: string): Promise<void> {
  const { blob, filename } = await apiFetchBlob(
    `/api/approvals/${encodeURIComponent(approvalId)}/iasc-bundle.pdf`,
    { method: 'GET' },
  )

  const objectUrl = URL.createObjectURL(blob)
  try {
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = filename ?? `iasc-bundle-${approvalId.slice(0, 8)}.pdf`
    document.body.appendChild(link)
    link.click()
    link.remove()
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
  }
}
