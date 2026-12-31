export interface MediumEditState {
  selected: boolean
  qty: number
  kitchenNote: string
  replyDraft: string
}

export function readString(obj: Record<string, unknown>, key: string): string {
  const val = obj[key]
  return typeof val === 'string' ? val : ''
}

export function readNumber(
  obj: Record<string, unknown>,
  key: string,
  fallback = 1,
): number {
  const val = obj[key]
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback
}

export function friendlyAnomalyLabel(code: string): string {
  switch (code) {
    case 'AMOUNT_DISCREPANCY':
      return 'Nominal selisih'
    case 'DUPLICATE_CLAIM':
      return 'Struk ganda'
    case 'SUSPECTED_TAMPERING':
      return 'Struk mencurigakan'
    default:
      return 'Belum masuk e-wallet'
  }
}
