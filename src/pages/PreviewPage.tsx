import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PublicHeader } from '../components/PublicHeader'
import { AnimatedCounter } from '../components/ui/AnimatedCounter'
import { apiFetch } from '../lib/http'
import type { PreviewShowcaseResponse } from '../types/api'

const FALLBACK_SHOWCASE: PreviewShowcaseResponse = {
  label: '[DATA SINTETIS DEMO]',
  scenario_title:
    'Skenario A: Defisit semu Sabtu Pagi dan penyaringan struk bermasalah',
  summary:
    'Stok Nasi Kebuli Ayam slot SABTU_PAGI tersisa 18 box sementara 4 chat masuk dengan total 25 box. Satu pesanan (8 box) melampirkan struk yang tidak tercatat di mutasi kredit bank.',
  replan_highlight:
    'Permintaan awal 25 box melebihi stok 18 box. Agen menunda penolakan kuota untuk memverifikasi mutasi seluruh struk lebih dulu, sehingga 17 box valid dialokasikan penuh (sisa 1 box) dan pesanan 8 box ditahan 1-per-1.',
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
        'Re-plan adaptif: permintaan 25 box melebihi stok 18 box; tunda pemotongan kuota hingga seluruh struk dicocokkan dengan mutasi bank.',
    },
    {
      seq: 4,
      timestamp: '2026-12-25T08:01:08Z',
      event_type: 'PROPOSAL_QUEUED',
      step: 4,
      tool_name: 'propose_fraud_hold_and_report',
      summary:
        'Menahan 1 pesanan (8 box) berstatus UNVERIFIED_MUTATION ke gerbang verifikasi 1-per-1.',
    },
    {
      seq: 5,
      timestamp: '2026-12-25T08:01:10Z',
      event_type: 'PROPOSAL_QUEUED',
      step: 5,
      tool_name: 'propose_confirm_and_allocate',
      summary:
        'Mengantrekan alokasi 17 box untuk 3 pesanan sah menuju persetujuan batch.',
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
  const quotaPct = Math.min(
    100,
    Math.round(
      (data.metrics.quota_allocated / Math.max(1, data.metrics.quota_total)) *
        100,
    ),
  )

  return (
    <div className="min-h-dvh bg-canvas text-ink flex flex-col">
      <PublicHeader />

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-[6px] border border-hairline bg-surface px-2.5 py-1 font-semibold text-ink">
                Mode Baca-Saja · Tanpa Login
              </span>
              <span className="rounded-[6px] bg-subtle px-2.5 py-1 font-semibold text-ink-muted">
                {data.label}
              </span>
              <span className="rounded-[6px] border border-safe-border bg-safe-bg px-2.5 py-1 font-semibold text-safe">
                {liveData ? 'Live API' : 'Cuplikan Lokal'}
              </span>
            </div>
            <h1 className="text-[clamp(1.5rem,2.4vw,2rem)] font-bold leading-tight tracking-[-0.02em] text-ink">
              Tinjauan Hasil Rekonsiliasi &amp; Audit
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/"
              className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-input-border bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
            >
              Beranda
            </Link>
            <Link
              to="/login"
              className="inline-flex min-h-11 items-center justify-center rounded-[10px] bg-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              Coba Aplikasi Penuh
            </Link>
          </div>
        </div>

        {isLoading && (
          <div
            aria-live="polite"
            className="rounded-[10px] border border-hairline bg-surface px-4 py-3 text-sm text-ink-muted"
          >
            Memuat data dari /api/preview/showcase...
          </div>
        )}

        {!isLoading && offlineError && (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-info-border bg-info-bg px-5 py-3.5 text-sm text-info"
          >
            <p className="min-w-0 leading-relaxed">{offlineError}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[10px] border border-info-border bg-surface px-3.5 py-2 text-xs font-semibold text-info transition-colors hover:bg-canvas"
            >
              <RefreshCw className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              Muat Ulang Server
            </button>
          </div>
        )}

        {/* Summary KPI + Quota Progress */}
        <section className="rounded-[14px] border border-hairline bg-surface p-6 space-y-5">
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-ink">
              {data.scenario_title}
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted">
              {data.summary}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 tabular-nums">
            <div className="rounded-[10px] border border-hairline bg-canvas p-4">
              <dt className="text-xs font-medium text-ink-muted">Langkah Agen</dt>
              <dd className="mt-1 font-display text-2xl font-bold text-ink">
                {data.metrics.steps_taken} / {data.metrics.max_steps}
              </dd>
            </div>
            <div className="rounded-[10px] border border-hairline bg-canvas p-4">
              <dt className="text-xs font-medium text-ink-muted">Total Token</dt>
              <dd className="mt-1 font-display text-2xl font-bold text-ink">
                <AnimatedCounter value={data.metrics.total_tokens} />
              </dd>
            </div>
            <div className="rounded-[10px] border border-safe-border bg-safe-bg p-4">
              <dt className="text-xs font-medium text-safe">Kuota Terisi</dt>
              <dd className="mt-1 font-display text-2xl font-bold text-safe">
                {data.metrics.quota_allocated} / {data.metrics.quota_total}
              </dd>
            </div>
            <div className="rounded-[10px] border border-risk-border bg-risk-bg p-4">
              <dt className="text-xs font-medium text-risk">Ditahan</dt>
              <dd className="mt-1 font-display text-2xl font-bold text-risk">
                {data.metrics.held_orders}
              </dd>
            </div>
          </dl>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold tabular-nums text-ink-muted">
              <span>Penggunaan Kuota Slot Aktif</span>
              <span>{quotaPct}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-subtle">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ width: `${quotaPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-[10px] border border-info-border bg-info-bg p-4 text-sm text-info">
            <RefreshCw className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <div>
              <p className="font-semibold">Perubahan Rencana Adaptif</p>
              <p className="mt-1 text-ink leading-relaxed">
                {data.replan_highlight}
              </p>
            </div>
          </div>
        </section>

        {/* Receipt vs Bank Comparison Card */}
        <section className="rounded-[14px] border border-risk-border bg-risk-bg p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-lg font-semibold text-risk">
              <AlertTriangle className="size-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              Perbandingan Struk vs Catatan Bank
            </h2>
            <span className="rounded-[6px] bg-risk px-2.5 py-1 font-mono text-xs font-semibold text-white">
              {data.sample_fraud_comparison.mutation_match_status}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-[10px] border border-hairline bg-surface p-4 space-y-2 text-sm">
              <p className="text-xs font-semibold text-ink-muted">Klaim Struk</p>
              <p className="font-semibold text-ink">
                {data.sample_fraud_comparison.sender_display_name}
              </p>
              <p className="font-mono text-xs text-ink-muted">
                {data.sample_fraud_comparison.sender_phone_masked}
              </p>
              <p className="text-lg font-bold tabular-nums text-ink">
                {formatIdr(data.sample_fraud_comparison.claimed_amount_idr)}
              </p>
              <p className="font-mono text-xs text-ink-muted">
                Ref: {data.sample_fraud_comparison.claimed_reference_code}
              </p>
            </div>

            <div className="rounded-[10px] border border-risk-border bg-surface p-4 space-y-2 text-sm">
              <p className="text-xs font-semibold text-risk">Catatan Bank</p>
              <p className="leading-relaxed text-ink">
                {data.sample_fraud_comparison.discrepancy_evidence}
              </p>
            </div>
          </div>
        </section>

        {/* Chronological Agent Trace */}
        <section className="rounded-[14px] border border-hairline bg-surface p-6 space-y-4">
          <h2 className="text-lg font-semibold text-ink">
            Contoh Jejak Penalaran Agen
          </h2>
          <ol className="space-y-2.5">
            {data.sample_trace.map((item) => {
              const isReplan = item.event_type === 'REPLAN'
              return (
                <li
                  key={item.seq}
                  className={`rounded-[10px] border p-4 text-sm ${
                    isReplan
                      ? 'border-info-border bg-info-bg text-ink'
                      : 'border-hairline bg-canvas text-ink'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-medium text-ink">
                      #{item.seq} · Langkah {item.step} · {item.event_type}
                      {item.tool_name ? ` (${item.tool_name})` : ''}
                    </span>
                    <span className="font-mono text-ink-muted">
                      {item.timestamp}
                    </span>
                  </div>
                  <p className="mt-1.5 leading-relaxed">{item.summary}</p>
                </li>
              )
            })}
          </ol>
        </section>

        {/* Sample HITL Audit Diff */}
        <section className="rounded-[14px] border border-hairline bg-surface p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-lg font-semibold text-ink">
              <CheckCircle2 className="size-5 text-safe" strokeWidth={1.75} aria-hidden="true" />
              Contoh Audit Keputusan Manusia
            </h2>
            <span className="rounded-[6px] border border-safe-border bg-safe-bg px-2.5 py-1 font-mono text-xs font-semibold text-safe">
              {data.sample_audit_diff.decision_type}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
            <div className="space-y-1.5">
              <p className="font-semibold text-ink-muted">Usulan Awal Agen</p>
              <pre className="overflow-x-auto rounded-[10px] border border-hairline bg-canvas p-3.5 font-mono text-ink">
                {JSON.stringify(data.sample_audit_diff.agent_original_payload, null, 2)}
              </pre>
            </div>
            <div className="space-y-1.5">
              <p className="font-semibold text-ink">Keputusan Akhir Pemilik</p>
              <pre className="overflow-x-auto rounded-[10px] border border-accent/40 bg-accent-soft/45 p-3.5 font-mono text-ink">
                {JSON.stringify(data.sample_audit_diff.human_final_payload, null, 2)}
              </pre>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
