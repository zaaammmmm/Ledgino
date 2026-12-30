import danaLogo from '@/assets/ewallets/dana.svg'
import gopayLogo from '@/assets/ewallets/gopay.svg'
import linkajaLogo from '@/assets/ewallets/linkaja.svg'
import ovoLogo from '@/assets/ewallets/ovo.svg'
import shopeepayLogo from '@/assets/ewallets/shopeepay.svg'
import type { EwalletProvider } from './umkmProfile'

export interface EwalletLogoMeta {
  src: string
  heightClass: string
  showLabel?: boolean
}

export const EWALLET_LOGOS: Record<EwalletProvider, EwalletLogoMeta> = {
  GoPay: { src: gopayLogo, heightClass: 'h-[19px] max-w-[82px]' },
  ShopeePay: { src: shopeepayLogo, heightClass: 'h-[24px] max-w-[84px]' },
  DANA: { src: danaLogo, heightClass: 'h-[19px] max-w-[74px]' },
  OVO: { src: ovoLogo, heightClass: 'h-[17px] max-w-[60px]' },
  LinkAja: { src: linkajaLogo, heightClass: 'h-[22px] w-[22px]', showLabel: true },
}
