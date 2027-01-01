import type { FormEvent } from 'react'
import { CheckCircle2, Pencil, Tag, X } from 'lucide-react'
import { EWALLET_LOGOS } from '@/lib/ewalletLogos'
import type { UmkmSetupProfile } from '@/lib/umkmProfile'
import { ProfileEditForm } from './ProfileEditForm'

interface ProfileDetailsCardProps {
  savedProfile: UmkmSetupProfile
  draft: UmkmSetupProfile
  isEditing: boolean
  isSaving: boolean
  savedNotice: string | null
  onStartEditing: () => void
  onCancelEditing: () => void
  onChangeDraft: (patch: Partial<UmkmSetupProfile>) => void
  onSubmit: (e: FormEvent<HTMLFormElement>) => void
}

export function ProfileDetailsCard({
  savedProfile,
  draft,
  isEditing,
  isSaving,
  savedNotice,
  onStartEditing,
  onCancelEditing,
  onChangeDraft,
  onSubmit,
}: ProfileDetailsCardProps) {
  const savedEwalletLogo = EWALLET_LOGOS[savedProfile.ewalletProvider]

  return (
    <section
      data-tour="profile-card"
      aria-labelledby="profile-form-heading"
      className="rounded-[22px] border border-hairline bg-surface p-5 sm:p-6 space-y-5 lg:col-span-7"
    >
      <div className="flex items-center justify-between gap-3 border-b border-hairline pb-4">
        <div className="min-w-0">
          <h2
            id="profile-form-heading"
            className="text-base sm:text-lg font-bold text-ink"
          >
            Data Usaha UMKM
          </h2>
          <p className="text-xs font-medium text-ink-muted">
            {isEditing
              ? 'Ubah data di bawah lalu tekan Simpan Perubahan.'
              : 'Tekan ikon pensil di kanan jika ingin mengubah data usaha.'}
          </p>
        </div>

        {!isEditing ? (
          <button
            type="button"
            onClick={onStartEditing}
            aria-label="Ubah data usaha UMKM"
            title="Ubah Data Usaha"
            className="t-press inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-hairline bg-canvas px-4 text-xs sm:text-sm font-semibold text-ink hover:border-ink hover:bg-surface"
          >
            <Pencil
              className="size-4 text-accent shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>Ubah</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onCancelEditing}
            aria-label="Batalkan perubahan"
            className="t-press inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-hairline bg-surface px-4 text-xs font-semibold text-ink-muted hover:border-ink hover:text-ink"
          >
            <X className="size-4 shrink-0" aria-hidden="true" />
            <span>Batal</span>
          </button>
        )}
      </div>

      {savedNotice && !isEditing && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[14px] border border-safe-border bg-safe-bg px-4 py-3 text-xs sm:text-sm font-semibold text-safe"
        >
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      )}

      {!isEditing ? (
        <dl
          key="view-mode"
          className="t-panel-swap divide-y divide-hairline rounded-[16px] border border-hairline bg-canvas/55 px-4 sm:px-5"
        >
          <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
            <dt className="text-xs font-semibold text-ink-muted">
              Nama Usaha (UMKM)
            </dt>
            <dd className="text-sm sm:text-base font-bold text-ink">
              {savedProfile.businessName.trim() || 'Belum diisi'}
            </dd>
          </div>

          <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
            <dt className="text-xs font-semibold text-ink-muted">
              Kategori Usaha
            </dt>
            <dd className="inline-flex w-fit items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-accent">
              <Tag className="size-3 shrink-0" aria-hidden="true" />
              <span>{savedProfile.category}</span>
            </dd>
          </div>

          <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
            <dt className="text-xs font-semibold text-ink-muted">
              No HP (WhatsApp)
            </dt>
            <dd className="text-sm sm:text-base font-bold text-ink tabular-nums">
              {savedProfile.whatsappNumber || 'Belum diisi'}
            </dd>
          </div>

          <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
            <dt className="text-xs font-semibold text-ink-muted">
              Mutasi E-Wallet
            </dt>
            <dd className="flex flex-wrap items-center gap-2.5 tabular-nums">
              <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-hairline bg-surface px-3">
                <img
                  src={savedEwalletLogo.src}
                  alt={savedProfile.ewalletProvider}
                  width={84}
                  height={24}
                  draggable={false}
                  className={`${savedEwalletLogo.heightClass} w-auto object-contain select-none`}
                />
                {savedEwalletLogo.showLabel && (
                  <span className="text-xs font-bold text-ink">
                    {savedProfile.ewalletProvider}
                  </span>
                )}
              </span>
              <span className="text-sm sm:text-base font-bold text-ink">
                {savedProfile.ewalletNumber || 'Belum diisi'}
              </span>
            </dd>
          </div>
        </dl>
      ) : (
        <ProfileEditForm
          key="edit-mode"
          draft={draft}
          isSaving={isSaving}
          onChange={onChangeDraft}
          onCancel={onCancelEditing}
          onSubmit={onSubmit}
        />
      )}
    </section>
  )
}
