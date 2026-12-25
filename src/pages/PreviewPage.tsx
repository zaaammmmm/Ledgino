import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  FileCheck2,
  Info,
  RefreshCw,
  Terminal,
} from 'lucide-react'
import { PublicHeader } from '../components/PublicHeader'
import { apiFetch } from '../lib/http'
import type { PreviewShowcaseResponse } from '../types/api'

const FALLBACK_SHOWCASE: PreviewShowcaseResponse = {
  label: '[DATA SINTETIS DEMO]',
  scenario_title:
    'Skenario A — Lonjakan Pre-Order Kloter Pagi + Deteksi Struk Bermasalah',
  summary:
    'Tiga pesanan masuk bersamaan (total 25 box) untuk stok Kebuli Ayam tersisa 18 box. Satu pesanan melampirkan bukti transfer yang tidak tercatat pada mutasi kredit bank.',
  replan_highlight:
    'Permintaan awal 25 box melebihi stok 18 box. Menunda penolakan kuota untuk memverifikasi keabsahan mutasi seluruh struk terlebih dahulu, sehingga 18 box penuh dialokasikan ke pesanan tervalidasi dan pesanan bermasalah ditahan 1-per-1.',
  metrics: {
    steps_taken: 5,
    max_steps: 6,
    total_tokens: 1842,
    quota_total: 18,
    quota_allocated: 18,
    held_orders: 1,
  },
  sample_trace: [
    {
      seq: 1,
      timestamp: '2026-12-25T08:01:02Z',
      event_type: 'RUN_STARTED',
      step: 1,
      summary:
        'Memulai rekonsiliasi kloter pagi untuk target kuota Kebuli Ayam (18 box).',
    },
    {
      seq: 2,
      timestamp: '2026-12-25T08:01:04Z',
      event_type: 'TOOL_CALL',
      step: 2,
      tool_name: 'verify_bank_mutation',
      summary:
        'Memeriksa mutasi kredit bank terhadap 3 referensi struk pada antrean.',
    },
    {
      seq: 3,
      timestamp: '2026-12-25T08:01:06Z',
      event_type: 'REPLAN',
      step: 3,
      summary:
        'Re-plan adaptif: total permintaan 25 box > stok 18 box; memprioritaskan verifikasi mutasi sebelum memutuskan alokasi & reschedule.',
    },
    {
      seq: 4,
      timestamp: '2026-12-25T08:01:08Z',
      event_type: 'PROPOSAL_QUEUED',
      step: 4,
      tool_name: 'propose_fraud_hold_and_report',
      summary:
        'Mengantrekan penahanan risiko tinggi (1-per-1) untuk klaim mutasi tak terverifikasi.',
    },
    {
      seq: 5,
      timestamp: '2026-12-25T08:01:10Z',
      event_type: 'PROPOSAL_QUEUED',
      step: 5,
      tool_name: 'propose_confirm_and_allocate',
      summary:
        'Mengantrekan alokasi 18 box untuk 2 pesanan sah menuju gerbang persetujuan manusia.',
    },
  ],
  sample_fraud_comparison: {
    sender_display_name: 'Budi Santoso [SINTETIS]',
    sender_phone_masked: '62812****0101',
    claimed_amount_idr: 350000,
    claimed_reference_code: 'TRF-88219-DEMO',
    mutation_match_status: 'UNVERIFIED_MUTATION',
    discrepancy_evidence:
      'Nominal Rp 350.000 dengan kode referensi TRF-88219-DEMO tidak ditemukan pada mutasi kredit rekening toko dalam jendela waktu kloter.',
  },
  sample_audit_diff: {
    decision_type: 'APPROVED_WITH_EDIT',
    agent_original_payload: {
      allocated_qty: 10,
      kitchen_note: 'Kloter pagi standar',
    },
    human_final_payload: {
      allocated_qty: 8,
      kitchen_note: 'Kloter pagi, sambal dipisah',
    },
    human_edit_diff: {
      allocated_qty: '10 -> 8',
      kitchen_note: 'ditambahkan catatan sambal dipisah',
    },
  },
}

function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatJson(value: Record<string, unknown>): string {
  return JSON.stringify(value, null, 2)
}

export function PreviewPage() {
  const [liveData, setLiveData] = useState<PreviewShowcaseResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [offlineError, setOfflineError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  function handleRetry() {
    setIsLoading(true)
    setOfflineError(null)
    setReloadKey((k) => k + 1)
  }

  useEffect(() => {
    document.title = 'Tinjauan Baca-Saja | Ledgino'
    let cancelled = false

    apiFetch<PreviewShowcaseResponse>('/api/preview/showcase')
      .then((res) => {
        if (cancelled) return
        setLiveData(res)
        setOfflineError(null)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setLiveData(null)
        setOfflineError(
          err instanceof Error
            ? `Server live belum tersambung (${err.message}). Menampilkan cuplikan contoh statis lokal.`
            : 'Server live belum tersambung. Menampilkan cuplikan contoh statis lokal.',
        )
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
      document.title = 'Ledgino'
    }
  }, [reloadKey])

  const data = liveData ?? FALLBACK_SHOWCASE

  return (
    <div className="min-h-dvh bg-[#f5f5f4] text-[#0d2e30] flex flex-col">
      <PublicHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-6 lg:py-12">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0 space-y-3">
            <h1 className="text-[clamp(1.85rem,1.25rem+2.2vw,3.1rem)] font-bold leading-[1.06] tracking-[-0.025em] text-[#0d2e30]">
              Showcase Rekonsiliasi &amp; Audit HITL
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-white px-3.5 py-1.5 font-semibold text-[#0d2e30]">
                Mode Tinjauan Baca-Saja · Tanpa Login
              </span>
              <span className="rounded-full bg-[#0d2e30] px-3.5 py-1.5 font-mono font-semibold text-white">
                {data.label}
              </span>
              <span className="rounded-full bg-[#e6e6e3] px-3.5 py-1.5 font-mono text-[#0d2e30]">
                {liveData
                  ? 'Sumber: /api/preview/showcase (Live)'
                  : 'Sumber: Cuplikan Statis Lokal'}
              </span>
            </div>
          </div>

          <Link
            to="/login"
            className="pill-bounce inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-[#0d2e30] px-6 py-3 text-sm font-semibold text-white hover:bg-[#092123]"
          >
            Masuk dengan Akun Demo Juri
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {isLoading && (
          <div
            aria-live="polite"
            className="rounded-full bg-white px-5 py-3 text-sm font-medium text-[#4f6364] shadow-[0_4px_20px_rgba(0,0,0,0.04)]"
          >
            Memeriksa data live dari /api/preview/showcase...
          </div>
        )}

        {!isLoading && offlineError && (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-[#f5d451] px-5 py-3.5 text-sm font-medium text-[#0d2e30]"
          >
            <div className="flex min-w-0 items-start gap-2.5">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p className="leading-relaxed">{offlineError}</p>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className="pill-bounce inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0d2e30] hover:bg-[#f5f5f4]"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Muat Ulang Server
            </button>
          </div>
        )}

        <section className="overflow-hidden rounded-[25px] lg:rounded-[35px] bg-white shadow-[0_8px_50px_rgba(0,0,0,0.04)]">
          <div className="space-y-2 p-6 sm:p-8">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[#0d2e30]">
              {data.scenario_title}
            </h2>
            <p className="max-w-[70ch] text-sm sm:text-base leading-relaxed text-[#4f6364]">
              {data.summary}
            </p>
          </div>

          <div className="bg-[#f5d451] px-6 py-5 sm:px-8 text-sm sm:text-base text-[#0d2e30]">
            <p className="inline-flex items-center gap-2 font-bold">
              <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
              Sorotan Perubahan Rencana Adaptif (Adaptive Re-Planning)
            </p>
            <p className="mt-1.5 leading-relaxed text-[#0d2e30]/90">
              {data.replan_highlight}
            </p>
          </div>

          <dl className="grid grid-cols-2 divide-y sm:grid-cols-4 sm:divide-y-0 sm:divide-x divide-[#627778]/20 bg-[#f5f5f4]/70">
            <div className="p-5 sm:p-6">
              <dt className="text-xs font-medium text-[#4f6364]">
                Langkah Agen
              </dt>
              <dd className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#0d2e30]">
                {data.metrics.steps_taken} / {data.metrics.max_steps}
              </dd>
            </div>
            <div className="p-5 sm:p-6">
              <dt className="text-xs font-medium text-[#4f6364]">Total Token</dt>
              <dd className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#0d2e30]">
                {data.metrics.total_tokens.toLocaleString('id-ID')}
              </dd>
            </div>
            <div className="p-5 sm:p-6">
              <dt className="text-xs font-medium text-[#4f6364]">
                Alokasi Kuota
              </dt>
              <dd className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#0a6630]">
                {data.metrics.quota_allocated} / {data.metrics.quota_total} box
              </dd>
            </div>
            <div className="p-5 sm:p-6">
              <dt className="text-xs font-medium text-[#4f6364]">
                Pesanan Ditahan
              </dt>
              <dd className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#991b1b]">
                {data.metrics.held_orders}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-[25px] lg:rounded-[35px] bg-[#e6e6e3] p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 px-2">
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-[#0d2e30] text-[#00b72b]">
              <Terminal className="size-4" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-semibold text-[#0d2e30]">
              Jejak Penalaran &amp; Pemanggilan Tool Agen
            </h2>
          </div>

          <ol className="space-y-2.5">
            {data.sample_trace.map((item) => {
              const isReplan = item.event_type === 'REPLAN'
              return (
                <li
                  key={item.seq}
                  className={`rounded-[15px] px-5 py-4 text-sm ${
                    isReplan
                      ? 'bg-[#f5d451] text-[#0d2e30]'
                      : 'bg-white text-[#0d2e30]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold tabular-nums">
                      #{item.seq} · Langkah {item.step} · {item.event_type}
                      {item.tool_name ? ` (${item.tool_name})` : ''}
                    </span>
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isReplan ? 'text-[#0d2e30]/80' : 'text-[#4f6364]'
                      }`}
                    >
                      {item.timestamp}
                    </span>
                  </div>
                  <p className="mt-1.5 leading-relaxed">{item.summary}</p>
                </li>
              )
            })}
          </ol>
        </section>

        <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <article className="min-w-0 overflow-hidden rounded-[25px] lg:rounded-[35px] bg-white shadow-[0_8px_50px_rgba(0,0,0,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#fef2f2] px-6 py-4">
              <h2 className="inline-flex items-center gap-2 text-sm font-bold text-[#991b1b]">
                <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                [RISIKO TINGGI: SELISIH MUTASI]
              </h2>
              <span className="rounded-full bg-[#991b1b] px-3 py-1 font-mono text-xs font-semibold text-white">
                {data.sample_fraud_comparison.mutation_match_status}
              </span>
            </div>
            <dl className="divide-y divide-[#627778]/20 px-6 text-sm">
              <div className="py-4">
                <dt className="text-xs font-medium text-[#4f6364]">Pengirim</dt>
                <dd className="mt-1 font-semibold text-[#0d2e30]">
                  {data.sample_fraud_comparison.sender_display_name} (
                  <span className="font-mono font-normal tabular-nums">
                    {data.sample_fraud_comparison.sender_phone_masked}
                  </span>
                  )
                </dd>
              </div>
              <div className="py-4">
                <dt className="text-xs font-medium text-[#4f6364]">
                  Klaim Nominal &amp; Referensi Struk
                </dt>
                <dd className="mt-1 font-mono font-semibold tabular-nums text-[#0d2e30]">
                  {formatIdr(data.sample_fraud_comparison.claimed_amount_idr)}{' '}
                  · Ref: {data.sample_fraud_comparison.claimed_reference_code}
                </dd>
              </div>
              <div className="py-4">
                <dt className="text-xs font-medium text-[#4f6364]">
                  Bukti Ketidaksesuaian Mutasi Bank
                </dt>
                <dd className="mt-1 leading-relaxed text-[#991b1b]">
                  {data.sample_fraud_comparison.discrepancy_evidence}
                </dd>
              </div>
            </dl>
          </article>

          <article className="min-w-0 overflow-hidden rounded-[25px] lg:rounded-[35px] bg-[#0d2e30] text-white">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white/10 px-6 py-4">
              <h2 className="inline-flex items-center gap-2 text-sm font-bold text-white">
                <FileCheck2
                  className="size-4 text-[#00b72b]"
                  aria-hidden="true"
                />
                Contoh Audit Keputusan Manusia (HITL)
              </h2>
              <span className="rounded-full bg-[#00b72b] px-3 py-1 font-mono text-xs font-semibold text-[#0d2e30]">
                {data.sample_audit_diff.decision_type}
              </span>
            </div>
            <div className="space-y-4 p-6 text-xs">
              <div>
                <p className="mb-1.5 font-semibold text-[#c6d2d3]">
                  Usulan Awal Agen
                </p>
                <pre className="overflow-x-auto rounded-[15px] bg-white/10 p-3.5 font-mono text-white">
                  {formatJson(data.sample_audit_diff.agent_original_payload)}
                </pre>
              </div>
              <div>
                <p className="mb-1.5 font-semibold text-[#00b72b]">
                  Keputusan Akhir Manusia
                </p>
                <pre className="overflow-x-auto rounded-[15px] bg-white/10 p-3.5 font-mono text-white ring-1 ring-inset ring-[#00b72b]/40">
                  {formatJson(data.sample_audit_diff.human_final_payload)}
                </pre>
              </div>
            </div>
          </article>
        </section>
      </main>
    </div>
  )
}
