import { useEffect } from 'react'
import type { CSSProperties } from 'react'
import { useOrderSimulator } from '@/hooks/orders/useOrderSimulator'
import { WhatsappChatBody } from './WhatsappChatBody'
import { WhatsappChatComposer } from './WhatsappChatComposer'
import { WhatsappChatHeader } from './WhatsappChatHeader'

interface OrderSimulatorDrawerProps {
  isOpen: boolean
  isMockMode: boolean
  onClose: () => void
  onSuccessRefresh: () => void
}

export function OrderSimulatorDrawer({
  isOpen,
  isMockMode,
  onClose,
  onSuccessRefresh,
}: OrderSimulatorDrawerProps) {
  const sim = useOrderSimulator({ isMockMode, onSuccessRefresh })

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="t-modal-backdrop fixed inset-0 z-50 flex items-end bg-ink/50 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] backdrop-blur-[2px] lg:static lg:inset-auto lg:z-auto lg:block lg:bg-transparent lg:p-0 lg:backdrop-blur-none lg:animate-none"
      onClick={onClose}
    >
      <section
        aria-label="Form Simulator Pesan Uji Pembeli"
        onClick={(e) => e.stopPropagation()}
        style={{ '--t-origin': 'top right' } as CSSProperties}
        className="t-modal-surface lg:t-collapse-in flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-[22px] border border-[#d1d7db] bg-[#f0f2f5] shadow-[0_24px_60px_rgba(15,23,42,0.32)] lg:max-h-none lg:shadow-[0_12px_32px_rgba(15,23,42,0.08)]"
      >
        <WhatsappChatHeader
          senderDisplayName={sim.senderDisplayName}
          senderPhone={sim.senderPhone}
          onNameChange={sim.setSenderDisplayName}
          onPhoneChange={sim.setSenderPhone}
          onApplyPreset={sim.applySimulatorPreset}
          onClose={onClose}
        />

        <WhatsappChatBody messages={sim.chatMessages} />

        <WhatsappChatComposer
          messageText={sim.messageText}
          maxMessageChars={sim.maxMessageChars}
          receiptDataUrl={sim.receiptDataUrl}
          receiptFileName={sim.receiptFileName}
          isCompressingReceipt={sim.isCompressingReceipt}
          isSubmitting={sim.isSubmitting}
          onMessageChange={sim.setMessageText}
          onReceiptFileChange={(e) => void sim.handleReceiptFileChange(e)}
          onClearReceipt={sim.clearReceipt}
          onSubmit={sim.handleSubmitTestOrder}
        />
      </section>
    </div>
  )
}
