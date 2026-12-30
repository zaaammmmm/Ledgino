import type { FormEvent } from 'react'
import { Save, Wallet } from 'lucide-react'
import {
  EWALLET_PROVIDERS,
  UMKM_CATEGORIES,
  type EwalletProvider,
  type UmkmCategory,
  type UmkmSetupProfile,
} from '@/lib/umkmProfile'

interface ProfileEditFormProps {
  draft: UmkmSetupProfile
  onChange: (patch: Partial<UmkmSetupProfile>) => void
  onCancel: () => void
  onSubmit: (e: FormEvent<HTMLFormElement>) => void
}

export function ProfileEditForm({
  draft,
  onChange,
  onCancel,
  onSubmit,
}: ProfileEditFormProps) {
  return (
    <form onSubmit={onSubmit} className="t-panel-swap space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="profile-business-name"
            className="block text-xs font-semibold text-ink"
          >
            Nama Usaha (UMKM) *
          </label>
          <input
            id="profile-business-name"
            type="text"
            required
            autoFocus
            value={draft.businessName}
            onChange={(e) => onChange({ businessName: e.target.value })}
            placeholder="Contoh: Dapur Kebuli Ibu Sari"
            className="min-h-12 w-full rounded-[14px] border border-hairline bg-canvas px-4 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:bg-surface focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="profile-category"
            className="block text-xs font-semibold text-ink"
          >
            Kategori Usaha *
          </label>
          <select
            id="profile-category"
            value={draft.category}
            onChange={(e) =>
              onChange({ category: e.target.value as UmkmCategory })
            }
            className="min-h-12 w-full rounded-[14px] border border-hairline bg-canvas px-4 text-sm font-medium text-ink focus:border-ink focus:bg-surface focus:outline-none"
          >
            {UMKM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="profile-whatsapp"
          className="block text-xs font-semibold text-ink"
        >
          No HP (WhatsApp) *
        </label>
        <input
          id="profile-whatsapp"
          type="tel"
          required
          value={draft.whatsappNumber}
          onChange={(e) => onChange({ whatsappNumber: e.target.value })}
          placeholder="Contoh: 081234567890"
          className="min-h-12 w-full rounded-[14px] border border-hairline bg-canvas px-4 text-sm tabular-nums text-ink placeholder:text-ink-muted focus:border-ink focus:bg-surface focus:outline-none"
        />
      </div>

      <div className="rounded-[16px] border border-hairline bg-canvas/70 p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-ink">
          <Wallet className="size-4 text-accent shrink-0" aria-hidden="true" />
          <span>Mutasi E-Wallet Usaha</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="profile-ewallet-provider"
              className="block text-xs font-semibold text-ink-muted"
            >
              Pilih E-Wallet *
            </label>
            <select
              id="profile-ewallet-provider"
              value={draft.ewalletProvider}
              onChange={(e) =>
                onChange({
                  ewalletProvider: e.target.value as EwalletProvider,
                })
              }
              className="min-h-12 w-full rounded-[14px] border border-hairline bg-surface px-4 text-sm font-semibold text-ink focus:border-ink focus:outline-none"
            >
              {EWALLET_PROVIDERS.map((ew) => (
                <option key={ew} value={ew}>
                  {ew}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="profile-ewallet-number"
              className="block text-xs font-semibold text-ink-muted"
            >
              Nomor {draft.ewalletProvider} *
            </label>
            <input
              id="profile-ewallet-number"
              type="tel"
              required
              value={draft.ewalletNumber}
              onChange={(e) => onChange({ ewalletNumber: e.target.value })}
              placeholder="Contoh: 081234567890"
              className="min-h-12 w-full rounded-[14px] border border-hairline bg-surface px-4 text-sm tabular-nums text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="t-press inline-flex min-h-12 items-center justify-center rounded-full border border-hairline bg-surface px-5 text-sm font-semibold text-ink hover:border-ink/40 hover:bg-canvas"
        >
          Batal
        </button>
        <button
          type="submit"
          className="t-press inline-flex min-h-12 flex-1 sm:flex-none items-center justify-center gap-2 rounded-full bg-ink px-6 text-sm font-semibold text-white shadow-[0_3px_0_rgba(2,6,23,0.28)] hover:bg-ink-hover active:shadow-none"
        >
          <Save className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>Simpan Perubahan</span>
        </button>
      </div>
    </form>
  )
}
