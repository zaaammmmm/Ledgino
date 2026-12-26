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
    'Skenario A — Defisit Semu Sabtu Pagi & Penyaringan Struk Bermasalah',
  summary:
    'Stok Nasi Kebuli Ayam slot SABTU_PAGI tersisa 18 box sementara 4 chat masuk dengan total 25 box. Satu pesanan (8 box) melampirkan struk editan yang tidak tercatat di mutasi kredit bank.',
  replan_highlight:
    'Permintaan awal 25 box melebihi stok 18 box. Menunda penolakan kuota untuk memverifikasi keabsahan mutasi seluruh struk terlebih dahulu, sehingga 17 box valid dialokasikan penuh (sisa 1 box) dan pesanan 8 box ditahan 1-per-1.',
  metrics: {
    steps_taken: 5,
    max_steps: 6,
    total_tokens: 1842,
    quota_total: 18,
    quota_allocated: 17,
    held_orders: 1,
  },
  sample_trace: [
    {
      seq: 1,
      timestamp: '2026-12-25T08:01:02Z',
      event_type: 'RUN_STARTED',
      step: 1,
      summary:
        'Memulai rekonsiliasi kloter SABTU_PAGI untuk stok Kebuli Ayam (18 box).',
    },
    {
      seq: 2,
      timestamp: '2026-12-25T08:01:04Z',
      event_type: 'TOOL_CALL',
      step: 2,
      tool_name: 'verify_bank_mutation',
      summary:
        'Memeriksa mutasi kredit bank terhadap 4 referensi struk pada antrean.',
    },
    {
      seq: 3,
      timestamp: '2026-12-25T08:01:06Z',
      event_type: 'REPLAN',
      step: 3,
      summary:
        'Re-plan adaptif: permintaan 25 box > stok 18 box; tunda pemotongan kuota hingga seluruh struk dicocokkan dengan mutasi bank.',
    },
    {
      seq: 4,
      timestamp: '2026-12-25T08:01:08Z',
      event_type: 'PROPOSAL_QUEUED',
      step: 4,
      tool_name: 'propose_fraud_hold_and_report',
      summary:
        'Menahan 1 pesanan (8 box) berstatus UNVERIFIED_MUTATION ke High-Risk Hard Gate.',
    },
    {
      seq: 5,
      timestamp: '2026-12-25T08:01:10Z',
      event_type: 'PROPOSAL_QUEUED',
      step: 5,
      tool_name: 'propose_confirm_and_allocate',
      summary:
        'Mengantrekan alokasi 17 box untuk 3 pesanan sah menuju Medium-Risk Batch Gate.',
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
      allocated_qty: 7,
      kitchen_note: 'Kloter Sabtu Pagi standar',
    },
    human_final_payload: {
      allocated_qty: 6,
      kitchen_note: 'Kloter Sabtu Pagi, sambal dipisah',
    },
    human_edit_diff: {
      allocated_qty: '7 -> 6',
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
    <div className="min-h-dvh bg-[#F8F9FA] text-[#0C324A] flex flex-col">
      <PublicHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-6 lg:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#0C324A]/15 pb-5">
          <div className="min-w-0 space-y-2.5">
            <h1 className="text-[clamp(1.75rem,1.25rem+2vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.02em] text-[#0C324A]">
              Showcase Rekonsiliasi &amp; Audit HITL
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded border border-[#0C324A]/20 bg-white px-2.5 py-1 font-semibold text-[#0C324A]">
                Mode Tinjauan Baca-Saja · Tanpa Login
              </span>
              <span className="rounded bg-[#0C324A] px-2.5 py-1 font-mono font-medium text-[#FEF1D5]">
                {data.label}
              </span>
              <span className="rounded bg-[#FEF1D5] px-2.5 py-1 font-mono text-[#0C324A]">
                {liveData
                  ? 'Sumber: /api/preview/showcase (Live)'
                  : 'Sumber: Cuplikan Statis Lokal'}
              </span>
            </div>
          </div>

          <Link
            to="/login"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-[#C11720] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7A070B]"
          >
            Masuk dengan Akun Demo Juri
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {isLoading && (
          <div
            aria-live="polite"
            className="rounded-[12px] border border-[#0C324A]/15 bg-white px-4 py-3 text-sm font-medium text-[#355872]"
          >
            Memeriksa data live dari /api/preview/showcase...
          </div>
        )}

        {!isLoading && offlineError && (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#679CBC]/50 bg-[#EBF3F8] px-5 py-3.5 text-sm font-medium text-[#0C324A]"
          >
            <div className="flex min-w-0 items-start gap-2.5">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p className="leading-relaxed">{offlineError}</p>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#0C324A]/20 bg-white px-4 py-2 text-xs font-semibold text-[#0C324A] transition-colors hover:bg-[#FEF1D5]"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Muat Ulang Server
            </button>
          </div>
        )}

        <section className="overflow-hidden rounded-[24px] border border-[#0C324A]/15 bg-white">
          <div className="space-y-2 p-6 sm:p-8">
            <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#0C324A]">
              {data.scenario_title}
            </h2>
            <p className="max-w-[70ch] text-sm sm:text-base leading-relaxed text-[#355872]">
              {data.summary}
            </p>
          </div>

          <div className="border-y border-[#679CBC]/40 bg-[#EBF3F8] px-6 py-5 sm:px-8 text-sm sm:text-base text-[#0C324A]">
            <p className="inline-flex items-center gap-2 font-bold">
              <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
              Sorotan Perubahan Rencana Adaptif (Adaptive Re-Planning)
            </p>
            <p className="mt-1.5 leading-relaxed">{data.replan_highlight}</p>
          </div>

          <dl className="grid grid-cols-2 divide-y sm:grid-cols-4 sm:divide-y-0 sm:divide-x divide-[#0C324A]/12 bg-[#FEF1D5]/70 tabular-nums">
            <div className="p-5 sm:p-6">
              <dt className="text-xs font-medium text-[#355872]">
                Langkah Agen
              </dt>
              <dd className="mt-1 text-xl font-bold text-[#0C324A]">
                {data.metrics.steps_taken} / {data.metrics.max_steps}
              </dd>
            </div>
            <div className="p-5 sm:p-6">
              <dt className="text-xs font-medium text-[#355872]">Total Token</dt>
              <dd className="mt-1 text-xl font-bold text-[#0C324A]">
                {data.metrics.total_tokens.toLocaleString('id-ID')}
              </dd>
            </div>
            <div className="p-5 sm:p-6">
              <dt className="text-xs font-medium text-[#355872]">
                Alokasi Kuota
              </dt>
              <dd className="mt-1 text-xl font-bold text-[#166534]">
                {data.metrics.quota_allocated} / {data.metrics.quota_total} box
              </dd>
            </div>
            <div className="p-5 sm:p-6">
              <dt className="text-xs font-medium text-[#355872]">
                Pesanan Ditahan
              </dt>
              <dd className="mt-1 text-xl font-bold text-[#7A070B]">
                {data.metrics.held_orders}
              </dd>
            </div>
          </dl>
        </section>

        <section className="overflow-hidden rounded-[24px] border border-[#0C324A]/15 bg-white">
          <div className="flex items-center gap-2.5 border-b border-[#0C324A]/12 bg-[#0C324A] px-6 py-4 text-white">
            <Terminal className="size-4 text-[#FEF1D5]" aria-hidden="true" />
            <h2 className="text-base font-bold text-white">
              Jejak Penalaran &amp; Pemanggilan Tool Agen
            </h2>
          </div>

          <ol className="divide-y divide-[#0C324A]/12">
            {data.sample_trace.map((item) => {
              const isReplan = item.event_type === 'REPLAN'
              return (
                <li
                  key={item.seq}
                  className={`px-6 py-4 text-sm ${
                    isReplan
                      ? 'bg-[#EBF3F8] text-[#0C324A]'
                      : 'bg-white text-[#0C324A]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium tabular-nums">
                      #{item.seq} · Langkah {item.step} · {item.event_type}
                      {item.tool_name ? ` (${item.tool_name})` : ''}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-[#355872]">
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
          <article className="min-w-0 overflow-hidden rounded-[24px] border border-[#7A070B]/40 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#7A070B] px-6 py-4 text-white">
              <h2 className="inline-flex items-center gap-2 text-sm font-bold text-white">
                <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                [RISIKO TINGGI: SELISIH MUTASI]
              </h2>
              <span className="rounded bg-white/15 px-2.5 py-0.5 font-mono text-xs font-medium text-[#FEF1D5]">
                {data.sample_fraud_comparison.mutation_match_status}
              </span>
            </div>
            <dl className="divide-y divide-[#0C324A]/12 px-6 text-sm">
              <div className="py-4">
                <dt className="text-xs font-medium text-[#355872]">Pengirim</dt>
                <dd className="mt-1 font-semibold text-[#0C324A]">
                  {data.sample_fraud_comparison.sender_display_name} (
                  <span className="font-mono font-normal">
                    {data.sample_fraud_comparison.sender_phone_masked}
                  </span>
                  )
                </dd>
              </div>
              <div className="py-4">
                <dt className="text-xs font-medium text-[#355872]">
                  Klaim Nominal &amp; Referensi Struk
                </dt>
                <dd className="mt-1 font-semibold tabular-nums text-[#0C324A]">
                  {formatIdr(data.sample_fraud_comparison.claimed_amount_idr)} ·{' '}
                  <span className="font-mono text-xs">
                    {data.sample_fraud_comparison.claimed_reference_code}
                  </span>
                </dd>
              </div>
              <div className="py-4">
                <dt className="text-xs font-medium text-[#355872]">
                  Bukti Ketidaksesuaian Mutasi Bank
                </dt>
                <dd className="mt-1 leading-relaxed text-[#7A070B]">
                  {data.sample_fraud_comparison.discrepancy_evidence}
                </dd>
              </div>
            </dl>
          </article>

          <article className="min-w-0 overflow-hidden rounded-[24px] bg-[#0C324A] text-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 px-6 py-4">
              <h2 className="inline-flex items-center gap-2 text-sm font-bold text-white">
                <FileCheck2
                  className="size-4 text-[#FEF1D5]"
                  aria-hidden="true"
                />
                Contoh Audit Keputusan Manusia (HITL)
              </h2>
              <span className="rounded bg-[#166534] px-2.5 py-0.5 font-mono text-xs font-medium text-white">
                {data.sample_audit_diff.decision_type}
              </span>
            </div>
            <div className="space-y-4 p-6 text-xs">
              <div>
                <p className="mb-1.5 font-semibold text-[#FEF1D5]/80">
                  Usulan Awal Agen
                </p>
                <pre className="overflow-x-auto rounded-[12px] bg-white/10 p-3.5 font-mono text-white">
                  {formatJson(data.sample_audit_diff.agent_original_payload)}
                </pre>
              </div>
              <div>
                <p className="mb-1.5 font-semibold text-[#FEF1D5]">
                  Keputusan Akhir Manusia
                </p>
                <pre className="overflow-x-auto rounded-[12px] border border-[#679CBC]/50 bg-white/10 p-3.5 font-mono text-white">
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
