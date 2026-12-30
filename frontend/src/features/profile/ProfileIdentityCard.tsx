import { Phone, Tag } from 'lucide-react'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import { EWALLET_LOGOS } from '@/lib/ewalletLogos'
import {
  getBusinessInitials,
  type EwalletProvider,
  type UmkmCategory,
} from '@/lib/umkmProfile'

interface ProfileIdentityCardProps {
  displayName: string
  category: UmkmCategory
  ewalletProvider: EwalletProvider
  ewalletNumber: string
  whatsappNumber: string
  categoryCount: number
  remainingStockCount: number
  mutationCount: number
}

export function ProfileIdentityCard({
  displayName,
  category,
  ewalletProvider,
  ewalletNumber,
  whatsappNumber,
  categoryCount,
  remainingStockCount,
  mutationCount,
}: ProfileIdentityCardProps) {
  const ewalletLogo = EWALLET_LOGOS[ewalletProvider]
  const isEwalletFilled = ewalletNumber.trim().length > 0

  return (
    <aside
      data-surface="dark"
      aria-label="Kartu Identitas Usaha UMKM"
      className="rounded-[22px] bg-night p-5 sm:p-6 text-on-night space-y-5 lg:col-span-5"
    >
      <div className="flex items-center gap-4 border-b border-white/14 pb-5">
        <span
          aria-hidden="true"
          className="flex size-16 shrink-0 items-center justify-center rounded-[16px] bg-accent text-lg font-bold tracking-tight text-white"
        >
          {getBusinessInitials(displayName)}
        </span>
        <div className="min-w-0 space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-focus-dark">
            <Tag className="size-3 shrink-0" aria-hidden="true" />
            {category}
          </span>
          <h2 className="truncate font-sans text-lg sm:text-xl font-bold leading-tight text-white">
            {displayName}
          </h2>
        </div>
      </div>

      <div className="space-y-2.5 tabular-nums">
        <div className="flex items-center justify-between gap-3 rounded-[16px] border border-white/14 bg-white/6 px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-[12px] bg-white px-2.5">
              <img
                src={ewalletLogo.src}
                alt={ewalletProvider}
                width={84}
                height={24}
                draggable={false}
                className={`${ewalletLogo.heightClass} w-auto object-contain select-none`}
              />
              {ewalletLogo.showLabel && (
                <span className="text-xs font-bold tracking-[-0.01em] text-ink">
                  {ewalletProvider}
                </span>
              )}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-on-night-muted">
                Mutasi E-Wallet ({ewalletProvider})
              </p>
              <p className="truncate text-sm font-bold text-white">
                {ewalletNumber.trim() || 'Belum diisi'}
              </p>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
              isEwalletFilled
                ? 'bg-emerald-400/15 text-emerald-300'
                : 'bg-red-400/15 text-red-200'
            }`}
          >
            {isEwalletFilled ? 'Aktif' : 'Belum diisi'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-[16px] border border-white/14 bg-white/6 px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-focus-dark">
              <Phone className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-on-night-muted">
                WhatsApp Pesanan
              </p>
              <p className="truncate text-sm font-bold text-white">
                {whatsappNumber.trim() || 'Belum diisi'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 border-t border-white/14 pt-4 text-center tabular-nums">
        <div className="rounded-[14px] border border-white/10 bg-white/5 px-2 py-3">
          <p className="text-lg font-bold text-white leading-none">
            <CountUpNumber value={categoryCount} />
          </p>
          <span className="mt-1 block text-[10px] font-medium text-on-night-muted">
            Kategori
          </span>
        </div>
        <div className="rounded-[14px] border border-white/10 bg-white/5 px-2 py-3">
          <p className="text-lg font-bold text-focus-dark leading-none">
            <CountUpNumber value={remainingStockCount} />
          </p>
          <span className="mt-1 block text-[10px] font-medium text-on-night-muted">
            Stok Sisa
          </span>
        </div>
        <div className="rounded-[14px] border border-white/10 bg-white/5 px-2 py-3">
          <p className="text-lg font-bold text-emerald-300 leading-none">
            <CountUpNumber value={mutationCount} />
          </p>
          <span className="mt-1 block text-[10px] font-medium text-on-night-muted">
            Mutasi
          </span>
        </div>
      </div>
    </aside>
  )
}
