import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Plus, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  OrdersAnalyticsBoard,
  type OrderFilterKey,
} from './OrdersAnalyticsBoard'
import { OrderSimulatorDrawer } from './OrderSimulatorDrawer'
import { OrdersHistorySection } from './OrdersHistorySection'
import { OrdersMobileFab } from './OrdersMobileFab'
import { ReceiptPreviewModal } from './ReceiptPreviewModal'
import { OrdersSkeleton } from '@/components/ui/SectionSkeletons'
import { useWorkspace } from '@/hooks/useWorkspace'
import { apiFetch } from '@/lib/http'
import {
  filterAndSortOrders,
  getOrderFilterCounts,
  type SortOption,
} from '@/lib/orders/orderFilters'
import type { ChatReceiptResponse } from '@/types/api'

export function OrdersPage() {
  const { workspace, isLoading, isMockMode, errorMessage, refreshWorkspace } =
    useWorkspace()

  const [filter, setFilter] = useState<OrderFilterKey>('ALL')
  const [sortBy, setSortBy] = useState<SortOption>('RISK_FIRST')
  const [searchQuery, setSearchQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [fabMenuOpen, setFabMenuOpen] = useState(false)

  const [modalChatId, setModalChatId] = useState<string | null>(null)
  const [modalReceipt, setModalReceipt] = useState<ChatReceiptResponse | null>(
    null,
  )
  const [modalLoading, setModalLoading] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const receiptAbortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    document.title = 'Pesanan Masuk | Ledgino'
    return () => {
      document.title = 'Ledgino'
      receiptAbortRef.current?.abort()
    }
  }, [])

  function closeReceiptModal() {
    receiptAbortRef.current?.abort()
    receiptAbortRef.current = null
    setModalChatId(null)
  }

  async function openReceiptModal(chatId: string) {
    receiptAbortRef.current?.abort()
    const controller = new AbortController()
    receiptAbortRef.current = controller

    setModalChatId(chatId)
    setModalReceipt(null)
    setModalError(null)
    setModalLoading(true)

    if (isMockMode) {
      const chat = workspace?.chats.find((c) => c.id === chatId)
      setModalReceipt({
        chat_id: chatId,
        receipt_image_data: '',
        receipt_sha256: chat?.receipt_sha256 ?? null,
        extracted_receipt_cache: chat?.extracted_receipt_cache ?? null,
      })
      setModalLoading(false)
      return
    }

    try {
      const data = await apiFetch<ChatReceiptResponse>(
        `/api/chats/${encodeURIComponent(chatId)}/receipt`,
        { signal: controller.signal },
      )
      if (controller.signal.aborted) return
      setModalReceipt(data)
    } catch (err) {
      if (controller.signal.aborted) return
      if (err instanceof DOMException && err.name === 'AbortError') return
      setModalError(
        err instanceof Error
          ? `Gagal memuat foto struk: ${err.message}`
          : 'Gagal memuat foto struk dari server.',
      )
    } finally {
      if (!controller.signal.aborted) {
        setModalLoading(false)
      }
    }
  }

  const chats = useMemo(() => workspace?.chats ?? [], [workspace?.chats])
  const pendingCount =
    workspace?.pending_approvals.filter((p) => p.approval_status === 'PENDING')
      .length ?? 0

  const filterCounts = useMemo(() => getOrderFilterCounts(chats), [chats])
  const filteredChats = useMemo(
    () => filterAndSortOrders(chats, filter, sortBy, searchQuery),
    [chats, filter, sortBy, searchQuery],
  )

  const hasActiveFilters = filter !== 'ALL' || searchQuery.trim() !== ''
  const withReceiptCount = chats.filter((c) => c.has_receipt_image).length

  return (
    <div className="space-y-4 lg:space-y-6 pb-16 lg:pb-0 text-left">
      <header className="flex flex-col gap-3 border-b border-hairline pb-4 lg:pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="font-sans text-[clamp(1.65rem,3.4vw,2.65rem)] font-bold leading-[1.08] tracking-[-0.03em] text-ink text-balance">
            Daftar Pesanan.
          </h1>
          <p className="text-xs sm:text-base font-medium text-ink-muted tabular-nums">
            <strong className="text-ink">{chats.length} pesan</strong> ·{' '}
            <strong className="text-ink">{withReceiptCount}</strong> bukti
            transfer.
          </p>
        </div>

        <div className="hidden lg:flex items-center gap-2">
          {pendingCount > 0 && (
            <Link
              to="/persetujuan"
              className="t-press inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-risk-border bg-risk-bg px-5 py-2 text-sm font-semibold text-risk hover:bg-risk hover:text-white no-underline whitespace-nowrap"
            >
              <span>Perlu Putusan ({pendingCount})</span>
              <ArrowRight
                className="size-4"
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </Link>
          )}
          <button
            type="button"
            data-simulator-trigger="true"
            aria-expanded={showForm}
            onClick={() => setShowForm((prev) => !prev)}
            className="t-press inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white hover:bg-ink-hover whitespace-nowrap"
          >
            {showForm ? (
              <>
                <X className="size-4" strokeWidth={1.9} aria-hidden="true" />
                <span>Tutup Simulator</span>
              </>
            ) : (
              <>
                <Plus className="size-4" strokeWidth={1.9} aria-hidden="true" />
                <span>Tambah Pesan Uji</span>
              </>
            )}
          </button>
        </div>
      </header>

      <OrderSimulatorDrawer
        isOpen={showForm}
        isMockMode={isMockMode}
        onClose={() => setShowForm(false)}
        onSuccessRefresh={refreshWorkspace}
      />

      {isLoading ? (
        <OrdersSkeleton />
      ) : (
        <>
          <div data-tour="orders-analytics">
            <OrdersAnalyticsBoard
              chats={chats}
              activeFilter={filter}
              onSelectFilter={setFilter}
            />
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[18px] border border-risk-border bg-risk-bg px-5 py-4 text-sm text-risk"
            >
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={refreshWorkspace}
                className="min-h-11 w-full sm:w-auto rounded-full bg-ink px-5 py-2 text-xs font-semibold text-white hover:bg-ink-hover whitespace-nowrap"
              >
                Muat Ulang
              </button>
            </div>
          )}

          <OrdersHistorySection
            totalChats={chats.length}
            filteredChats={filteredChats}
            filter={filter}
            sortBy={sortBy}
            searchQuery={searchQuery}
            filterCounts={filterCounts}
            isLoading={isLoading}
            hasActiveFilters={hasActiveFilters}
            onFilterChange={setFilter}
            onSortChange={setSortBy}
            onSearchChange={setSearchQuery}
            onResetFilters={() => {
              setFilter('ALL')
              setSearchQuery('')
            }}
            onOpenReceipt={(id) => void openReceiptModal(id)}
          />
        </>
      )}

      <ReceiptPreviewModal
        chatId={modalChatId}
        loading={modalLoading}
        error={modalError}
        receipt={modalReceipt}
        closeBtnRef={closeBtnRef}
        onClose={closeReceiptModal}
        onRetry={(id) => void openReceiptModal(id)}
      />

      <OrdersMobileFab
        hidden={showForm}
        isOpen={fabMenuOpen}
        pendingCount={pendingCount}
        onToggle={() => setFabMenuOpen((prev) => !prev)}
        onClose={() => setFabMenuOpen(false)}
        onOpenSimulator={() => setShowForm(true)}
      />
    </div>
  )
}
