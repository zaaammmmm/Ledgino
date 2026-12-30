import {
  Briefcase,
  Check,
  Palette,
  Phone,
  Shirt,
  ShoppingBasket,
  Store,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react'
import {
  EWALLET_PROVIDERS,
  UMKM_CATEGORIES,
  type EwalletProvider,
  type UmkmCategory,
} from '@/lib/umkmProfile'

const CATEGORY_ICONS: Record<UmkmCategory, typeof UtensilsCrossed> = {
  'F&B / Kuliner': UtensilsCrossed,
  'Fashion & Busana': Shirt,
  'Kriya & Kerajinan': Palette,
  'Sembako & Retail': ShoppingBasket,
  'Jasa & Layanan': Briefcase,
}

interface UmkmSetupStepFieldsProps {
  step: number
  businessName: string
  category: UmkmCategory
  whatsappNumber: string
  ewalletProvider: EwalletProvider
  ewalletNumber: string
  onBusinessNameChange: (value: string) => void
  onCategoryChange: (value: UmkmCategory) => void
  onWhatsappNumberChange: (value: string) => void
  onEwalletProviderChange: (value: EwalletProvider) => void
  onEwalletNumberChange: (value: string) => void
  onFillDemoExample: () => void
}

export function UmkmSetupStepFields({
  step,
  businessName,
  category,
  whatsappNumber,
  ewalletProvider,
  ewalletNumber,
  onBusinessNameChange,
  onCategoryChange,
  onWhatsappNumberChange,
  onEwalletProviderChange,
  onEwalletNumberChange,
  onFillDemoExample,
}: UmkmSetupStepFieldsProps) {
  if (step === 0) {
    return (
      <>
        <div className="space-y-1.5">
          <span className="inline-flex size-10 items-center justify-center rounded-[12px] bg-accent-soft text-accent">
            <Store className="size-5" aria-hidden="true" />
          </span>
          <h1
            id="umkm-setup-title"
            className="font-sans text-xl sm:text-2xl font-bold leading-tight tracking-[-0.025em] text-ink"
          >
            Apa nama usaha Anda?
          </h1>
          <p className="text-xs sm:text-sm font-medium text-ink-muted">
            Nama ini akan tampil di halaman beranda dan bon pesanan.
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="setup-business-name" className="sr-only">
            Nama Usaha (UMKM)
          </label>
          <input
            id="setup-business-name"
            type="text"
            autoFocus
            value={businessName}
            onChange={(e) => onBusinessNameChange(e.target.value)}
            placeholder="Contoh: Dapur Kebuli Ibu Sari"
            className="min-h-14 w-full rounded-[16px] border border-hairline bg-canvas px-4 text-base font-medium text-ink placeholder:text-ink-muted focus:border-ink focus:bg-surface focus:outline-none"
          />
          <button
            type="button"
            onClick={onFillDemoExample}
            className="t-press inline-flex min-h-9 items-center gap-1.5 rounded-full border border-hairline bg-canvas px-3 text-xs font-semibold text-ink-muted hover:border-ink/40 hover:text-ink"
          >
            <span>Isi contoh otomatis (Dapur Kebuli Ibu Sari)</span>
          </button>
        </div>
      </>
    )
  }

  if (step === 1) {
    return (
      <>
        <div className="space-y-1.5">
          <h1
            id="umkm-setup-title"
            className="font-sans text-xl sm:text-2xl font-bold leading-tight tracking-[-0.025em] text-ink"
          >
            Pilih kategori usaha Anda
          </h1>
          <p className="text-xs sm:text-sm font-medium text-ink-muted">
            Stok dan jenis produk akan disesuaikan otomatis dengan kategori ini.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Kategori Usaha"
          className="grid grid-cols-1 gap-2"
        >
          {UMKM_CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat]
            const isSelected = category === cat
            return (
              <button
                key={cat}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onCategoryChange(cat)}
                className={`t-press flex min-h-12 w-full items-center justify-between gap-3 rounded-[14px] border px-4 py-2.5 text-left ${
                  isSelected
                    ? 'border-ink bg-ink text-white shadow-[0_2px_0_rgba(2,6,23,0.22)]'
                    : 'border-hairline bg-canvas text-ink hover:border-ink/40 hover:bg-surface'
                }`}
              >
                <span className="inline-flex items-center gap-3 text-sm font-semibold">
                  <Icon
                    className={`size-4 shrink-0 ${
                      isSelected ? 'text-focus-dark' : 'text-accent'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{cat}</span>
                </span>
                {isSelected && (
                  <Check
                    className="size-4 shrink-0"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                )}
              </button>
            )
          })}
        </div>
      </>
    )
  }

  if (step === 2) {
    return (
      <>
        <div className="space-y-1.5">
          <span className="inline-flex size-10 items-center justify-center rounded-[12px] bg-accent-soft text-accent">
            <Phone className="size-5" aria-hidden="true" />
          </span>
          <h1
            id="umkm-setup-title"
            className="font-sans text-xl sm:text-2xl font-bold leading-tight tracking-[-0.025em] text-ink"
          >
            Nomor WhatsApp usaha Anda?
          </h1>
          <p className="text-xs sm:text-sm font-medium text-ink-muted">
            Dipakai untuk membaca pesan pesanan masuk dan mengirim balasan ke pembeli.
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="setup-whatsapp" className="sr-only">
            No HP (WhatsApp)
          </label>
          <input
            id="setup-whatsapp"
            type="tel"
            autoFocus
            value={whatsappNumber}
            onChange={(e) => onWhatsappNumberChange(e.target.value)}
            placeholder="Contoh: 081234567890"
            className="min-h-14 w-full rounded-[16px] border border-hairline bg-canvas px-4 text-base font-medium tabular-nums text-ink placeholder:text-ink-muted focus:border-ink focus:bg-surface focus:outline-none"
          />
        </div>
      </>
    )
  }

  return (
    <>
      <div className="space-y-1.5">
        <span className="inline-flex size-10 items-center justify-center rounded-[12px] bg-accent-soft text-accent">
          <Wallet className="size-5" aria-hidden="true" />
        </span>
        <h1
          id="umkm-setup-title"
          className="font-sans text-xl sm:text-2xl font-bold leading-tight tracking-[-0.025em] text-ink"
        >
          E-Wallet untuk terima transfer?
        </h1>
        <p className="text-xs sm:text-sm font-medium text-ink-muted">
          Pilih e-wallet usaha agar bukti transfer pembeli otomatis dicocokkan ke mutasi.
        </p>
      </div>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <label
            htmlFor="setup-ewallet-provider"
            className="block text-xs font-semibold text-ink-muted"
          >
            Pilih E-Wallet
          </label>
          <select
            id="setup-ewallet-provider"
            value={ewalletProvider}
            onChange={(e) =>
              onEwalletProviderChange(e.target.value as EwalletProvider)
            }
            className="min-h-12 w-full rounded-[14px] border border-hairline bg-canvas px-4 text-sm font-semibold text-ink focus:border-ink focus:bg-surface focus:outline-none"
          >
            {EWALLET_PROVIDERS.map((ew) => (
              <option key={ew} value={ew}>
                {ew}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="setup-ewallet-number"
              className="block text-xs font-semibold text-ink-muted"
            >
              Nomor {ewalletProvider}
            </label>
            {whatsappNumber.trim() &&
              ewalletNumber.trim() !== whatsappNumber.trim() && (
                <button
                  type="button"
                  onClick={() => onEwalletNumberChange(whatsappNumber.trim())}
                  className="text-[11px] font-bold text-accent hover:text-accent-hover underline"
                >
                  Samakan dengan WA
                </button>
              )}
          </div>
          <input
            id="setup-ewallet-number"
            type="tel"
            autoFocus
            value={ewalletNumber}
            onChange={(e) => onEwalletNumberChange(e.target.value)}
            placeholder="Contoh: 081234567890"
            className="min-h-14 w-full rounded-[16px] border border-hairline bg-canvas px-4 text-base font-medium tabular-nums text-ink placeholder:text-ink-muted focus:border-ink focus:bg-surface focus:outline-none"
          />
        </div>
      </div>
    </>
  )
}
