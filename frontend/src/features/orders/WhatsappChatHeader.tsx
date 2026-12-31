import { X } from 'lucide-react'
import { WhatsappAvatar } from './WhatsappIcons'

interface WhatsappChatHeaderProps {
  senderDisplayName: string
  senderPhone: string
  onNameChange: (value: string) => void
  onPhoneChange: (value: string) => void
  onApplyPreset: (kind: 'VALID' | 'MISMATCH') => void
  onClose: () => void
}

function WhatsappLogoMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5 shrink-0"
      aria-hidden="true"
    >
      <path
        fill="#25D366"
        d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2z"
      />
      <path
        fill="#ffffff"
        d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35z"
      />
    </svg>
  )
}

export function WhatsappChatHeader({
  senderDisplayName,
  senderPhone,
  onNameChange,
  onPhoneChange,
  onApplyPreset,
  onClose,
}: WhatsappChatHeaderProps) {
  return (
    <header className="border-b border-[#d1d7db] text-[#111b21]">
      {/* Authentic single-row WhatsApp Web chat header */}
      <div className="flex h-[60px] flex-nowrap items-center justify-between gap-3 bg-[#f0f2f5] px-4">
        <div className="flex min-w-0 items-center gap-3">
          <WhatsappAvatar sizeClass="size-10" />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[15px] font-medium text-[#111b21]">
              {senderDisplayName.trim() || 'Pembeli WhatsApp'}
            </p>
            <p className="truncate text-[12px] text-[#667781]">
              online
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span
            title="WhatsApp Web Simulator"
            className="inline-flex size-8 items-center justify-center rounded-full"
          >
            <WhatsappLogoMark />
          </span>
          <button
            type="button"
            aria-label="Tutup simulator"
            onClick={onClose}
            className="t-press inline-flex size-9 items-center justify-center rounded-full text-[#54656f] hover:bg-[#e2e7ea] hover:text-[#111b21]"
          >
            <X className="size-4.5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Subtle simulator control bar separated below the WA header */}
      <div className="flex flex-col gap-2 border-t border-[#e2e7ea] bg-[#f7f8fa] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onApplyPreset('VALID')}
            className="t-press inline-flex min-h-8 items-center rounded-full border border-[#d1d7db] bg-white px-3 text-[11px] font-semibold text-[#111b21] hover:border-[#00a884] hover:text-[#008069]"
          >
            Contoh Sah
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset('MISMATCH')}
            className="t-press inline-flex min-h-8 items-center rounded-full border border-[#d1d7db] bg-white px-3 text-[11px] font-semibold text-[#111b21] hover:border-[#d93025] hover:text-[#b91c1c]"
          >
            Contoh Selisih
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-1.5 sm:max-w-md sm:grid-cols-2">
          <label className="flex items-center gap-1.5 rounded-lg border border-[#d1d7db] bg-white px-2.5 py-1 text-[11px] focus-within:border-[#00a884]">
            <span className="shrink-0 font-medium text-[#667781]">Nama</span>
            <input
              id="sim-sender-name"
              type="text"
              required
              value={senderDisplayName}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="Rina Kartika"
              className="min-w-0 flex-1 bg-transparent font-medium text-[#111b21] placeholder:text-[#8696a0] focus:outline-none"
            />
          </label>

          <label className="flex items-center gap-1.5 rounded-lg border border-[#d1d7db] bg-white px-2.5 py-1 text-[11px] focus-within:border-[#00a884]">
            <span className="shrink-0 font-medium text-[#667781]">No WA</span>
            <input
              id="sim-sender-phone"
              type="tel"
              required
              value={senderPhone}
              onChange={(e) => onPhoneChange(e.target.value)}
              placeholder="628120000xxxx"
              className="min-w-0 flex-1 bg-transparent font-medium tabular-nums text-[#111b21] placeholder:text-[#8696a0] focus:outline-none"
            />
          </label>
        </div>
      </div>
    </header>
  )
}
