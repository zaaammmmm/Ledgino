import { useEffect, useRef } from 'react'
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react'
import { Paperclip, Send, Trash2 } from 'lucide-react'

interface WhatsappChatComposerProps {
  messageText: string
  maxMessageChars: number
  receiptDataUrl: string | null
  receiptFileName: string | null
  isCompressingReceipt: boolean
  isSubmitting: boolean
  onMessageChange: (value: string) => void
  onReceiptFileChange: (e: ChangeEvent<HTMLInputElement>) => void
  onClearReceipt: () => void
  onSubmit: (e: FormEvent<HTMLFormElement>) => void
}

export function WhatsappChatComposer({
  messageText,
  maxMessageChars,
  receiptDataUrl,
  receiptFileName,
  isCompressingReceipt,
  isSubmitting,
  onMessageChange,
  onReceiptFileChange,
  onClearReceipt,
  onSubmit,
}: WhatsappChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`
  }, [messageText])

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      e.currentTarget.form?.requestSubmit()
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-2 border-t border-[#d1d7db] bg-[#f0f2f5] px-3 py-2.5 sm:px-4"
    >
      {receiptFileName && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#d1d7db] bg-white px-2.5 py-1.5 text-xs text-[#111b21]">
          <div className="flex min-w-0 items-center gap-2">
            {receiptDataUrl && (
              <img
                src={receiptDataUrl}
                alt="Miniatur foto struk terlampir"
                className="size-8 shrink-0 rounded object-cover"
              />
            )}
            <span className="truncate font-medium">{receiptFileName}</span>
          </div>
          <button
            type="button"
            onClick={onClearReceipt}
            aria-label="Hapus lampiran foto struk"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-[#b91c1c] hover:bg-red-50"
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="flex items-end gap-2">
        <label
          htmlFor="sim-receipt-file"
          title={
            isCompressingReceipt
              ? 'Mengompresi gambar...'
              : 'Lampirkan foto struk (maks 768px)'
          }
          aria-label="Lampirkan foto struk"
          className="t-press inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#54656f] hover:bg-[#e2e7ea] hover:text-[#111b21]"
        >
          <Paperclip className="size-5" strokeWidth={2} aria-hidden="true" />
        </label>
        <input
          id="sim-receipt-file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={onReceiptFileChange}
          className="sr-only"
        />

        <div className="flex min-w-0 flex-1 items-end rounded-[22px] border border-[#d1d7db] bg-white px-3.5 py-2 focus-within:border-[#00a884]">
          <label htmlFor="sim-message-text" className="sr-only">
            Isi pesan uji ke inbox agen
          </label>
          <textarea
            ref={textareaRef}
            id="sim-message-text"
            rows={1}
            required
            maxLength={maxMessageChars}
            value={messageText}
            onChange={(e) => onMessageChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ketik balasan ke pembeli..."
            className="no-scrollbar max-h-28 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent text-[13px] leading-snug text-[#111b21] placeholder:text-[#54656f] focus:outline-none"
          />
          <span className="ml-2 shrink-0 pb-0.5 font-mono text-[10px] text-[#54656f] tabular-nums">
            {messageText.length}/{maxMessageChars}
          </span>
        </div>

        <button
          type="submit"
          disabled={isSubmitting || isCompressingReceipt}
          aria-label="Kirim pesan ke inbox agen"
          title="Kirim pesan"
          className="t-press inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-[#00a884] text-white shadow-[0_2px_6px_rgba(0,168,132,0.3)] hover:bg-[#017561] disabled:opacity-60"
        >
          <Send className="size-4.5" strokeWidth={2.1} aria-hidden="true" />
        </button>
      </div>
    </form>
  )
}
