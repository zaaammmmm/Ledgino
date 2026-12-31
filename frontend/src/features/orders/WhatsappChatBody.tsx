import { useEffect, useRef } from 'react'
import type { SimulatorChatMessage } from '@/hooks/orders/useOrderSimulator'
import { WhatsappAvatar, WhatsappDoubleCheck } from './WhatsappIcons'

interface WhatsappChatBodyProps {
  messages: SimulatorChatMessage[]
}

const WALLPAPER_STYLE = {
  backgroundColor: '#efeae2',
  backgroundImage:
    'radial-gradient(rgba(17, 27, 33, 0.045) 1px, transparent 1px), radial-gradient(rgba(0, 168, 132, 0.035) 1px, transparent 1px)',
  backgroundPosition: '0 0, 14px 14px',
  backgroundSize: '28px 28px',
}

export function WhatsappChatBody({ messages }: WhatsappChatBodyProps) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length])

  return (
    <div
      style={WALLPAPER_STYLE}
      aria-label="Riwayat chat simulator WhatsApp Web"
      className="min-h-[260px] max-h-[380px] flex-1 space-y-3 overflow-y-auto px-3 py-4 sm:px-5"
    >
      <div className="flex justify-center">
        <span className="rounded-lg bg-white/92 px-3 py-1 text-[11px] font-medium text-[#54656f] shadow-[0_1px_1px_rgba(11,20,26,0.08)]">
          Hari ini
        </span>
      </div>

      {messages.map((msg) => {
        if (msg.role === 'notice') {
          return (
            <div key={msg.id} className="flex justify-center">
              <p className="max-w-sm rounded-lg bg-[#fff5c4] px-3 py-1.5 text-center text-[11px] font-medium leading-snug text-[#54656f] shadow-[0_1px_1px_rgba(11,20,26,0.08)]">
                {msg.text}
              </p>
            </div>
          )
        }
        const isBuyer = msg.role === 'buyer'
        if (isBuyer) {
          return (
            <div key={msg.id} className="flex items-end gap-2">
              <WhatsappAvatar sizeClass="size-8 shadow-[0_1px_1px_rgba(11,20,26,0.08)]" />
              <article className="max-w-[82%] space-y-1.5 rounded-lg rounded-bl-[2px] bg-white px-3 py-2 text-[#111b21] shadow-[0_1px_1.5px_rgba(11,20,26,0.13)] sm:max-w-[74%]">
                <p className="text-[11px] font-semibold text-[#008069]">
                  {msg.senderName}
                  {msg.senderPhone ? ` · ${msg.senderPhone}` : ''}
                </p>
                {msg.receiptDataUrl && (
                  <img
                    src={msg.receiptDataUrl}
                    alt="Foto struk transfer kiriman pembeli"
                    className="max-h-44 w-auto rounded-md border border-black/8 object-cover"
                  />
                )}
                <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed">
                  {msg.text}
                </p>
                <div className="flex items-center justify-end gap-1 text-[10px] text-[#667781] tabular-nums">
                  <span>{msg.time}</span>
                  <WhatsappDoubleCheck />
                </div>
              </article>
            </div>
          )
        }

        const isError = msg.tone === 'error'
        return (
          <div key={msg.id} className="flex justify-end">
            <article
              className={`max-w-[82%] space-y-1 rounded-lg rounded-br-[2px] px-3 py-2 shadow-[0_1px_1.5px_rgba(11,20,26,0.13)] sm:max-w-[72%] ${
                isError
                  ? 'bg-[#fee2e2] text-[#7f1d1d]'
                  : 'bg-[#d9fdd3] text-[#111b21]'
              }`}
            >
              <p
                className={`text-[11px] font-semibold ${
                  isError ? 'text-[#991b1b]' : 'text-[#008069]'
                }`}
              >
                {msg.senderName}
              </p>
              {msg.receiptDataUrl && (
                <img
                  src={msg.receiptDataUrl}
                  alt="Lampiran gambar pada balasan"
                  className="max-h-44 w-auto rounded-md border border-black/8 object-cover"
                />
              )}
              <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed">
                {msg.text}
              </p>
              <div className="flex items-center justify-end gap-1 text-[10px] text-[#667781] tabular-nums">
                <span>{msg.time}</span>
                {!isError && (
                  <WhatsappDoubleCheck />
                )}
              </div>
            </article>
          </div>
        )
      })}

      <div ref={bottomRef} />
    </div>
  )
}
