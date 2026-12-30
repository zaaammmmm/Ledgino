export interface OnboardingStepMeta {
  num: string
  label: string
  nextCta: string
}

export const ONBOARDING_STEPS: readonly OnboardingStepMeta[] = [
  { num: '01', label: 'Usaha', nextCta: 'Lanjut' },
  { num: '02', label: 'Kategori', nextCta: 'Lanjut' },
  { num: '03', label: 'WhatsApp', nextCta: 'Lanjut' },
  { num: '04', label: 'E-Wallet', nextCta: 'Buka Dashboard' },
] as const
