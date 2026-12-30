import { useEffect, useState } from 'react'
import { ArrowRight, ChevronDown, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandMark } from '../components/BrandMark'
import { apiFetch } from '../lib/http'
import type { AgentTraceEvent, PreviewShowcaseResponse } from '../types/api'

const FALLBACK_SHOWCASE: PreviewShowcaseResponse = {
  label: '[DATA SINTETIS DEMO]',
  scenario_title:
    'Skenario A: Defisit semu Sabtu Pagi & penyaringan struk bermasalah',
  summary:
    'Stok Nasi Kebuli Ayam kloter Sabtu Pagi tersisa 18 box sementara 4 chat masuk dengan total 25 box. Satu pesanan (8 box) melampirkan foto struk yang tidak tercatat di mutasi kredit bank.',
  replan_highlight:
    'Permintaan awal 25 box melebihi stok 18 box. Agen menunda pemotongan kuota untuk mencocokkan seluruh mutasi bank lebih dulu, sehingga 17 box pembeli sah aman penuh (sisa 1 box) dan klaim 8 box ditahan 1-per-1.',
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
        'Menahan 1 pesanan (8 box) tanpa mutasi bank ke gerbang verifikasi 1-per-1.',
    },
    {
      seq: 5,
      timestamp: '2026-12-25T08:01:10Z',
      event_type: 'PROPOSAL_QUEUED',
      step: 5,
      tool_name: 'propose_confirm_and_allocate',
      summary:
        'Mengantrekan alokasi 17 box untuk 3 pesanan sah menuju persetujuan pemilik.',
    },
  ],
  sample_fraud_comparison: {
    sender_display_name: 'Budi Santoso [SINTETIS]',
    sender_phone_masked: '62812****0101',
    claimed_amount_idr: 350000,
    claimed_reference_code: 'TRF-88219-DEMO',
    mutation_match_status: 'UNVERIFIED_MUTATION',
    discrepancy_evidence:
      'Nominal Rp 350.000 dengan referensi TRF-88219-DEMO tidak ditemukan pada mutasi kredit rekening usaha sepanjang jendela waktu kloter.',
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

const EVENT_LABELS: Record<AgentTraceEvent['event_type'], string> = {
  RUN_STARTED: 'Mulai Rekonsiliasi',
  THINKING: 'Analisis Antrean',
  REPLAN: 'Re-plan Adaptif',
  TOOL_CALL: 'Panggil Alat Cek',
  TOOL_RESULT: 'Hasil Pemeriksaan',
  PROPOSAL_QUEUED: 'Usulan ke Pemilik',
  RUN_FINISHED: 'Rekonsiliasi Selesai',
  RUN_FAILED: 'Pemeriksaan Terhenti',
}

const MATCH_STATUS_LABELS: Record<string, string> = {
  UNVERIFIED_MUTATION: 'Mutasi Tidak Ditemukan',
  AMOUNT_MISMATCH: 'Nominal Tidak Cocok',
  DUPLICATE_CLAIM: 'Klaim Referensi Ganda',
  MATCHED: 'Mutasi Cocok',
}

const DECISION_LABELS: Record<string, string> = {
  APPROVED_WITH_EDIT: 'Disetujui dengan Koreksi',
  APPROVED_AS_PROPOSED: 'Disetujui Sesuai Usulan',
  HELD_FOR_INVESTIGATION: 'Ditahan untuk Tinjauan',
  REJECTED: 'Ditolak Pemilik',
}

const PAYLOAD_FIELD_LABELS: Record<string, string> = {
  allocated_qty: 'Jumlah Kuota',
  offered_qty: 'Kuota Ditawarkan',
  kitchen_note: 'Catatan Dapur',
  po_slot: 'Kloter Masak',
  reply_draft: 'Draf Balasan',
}

function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount)
}

function cleanDisplayName(raw: string): string {
  return raw.replace(/\[.*?\]/g, '').trim()
}

function formatClock(iso: string): string {
  const match = iso.match(/T(\d{2}:\d{2}:\d{2})/)
  return match ? match[1] : iso
}

function formatPayloadValue(key: string, value: unknown): string {
  if (value === null || value === undefined) return '—'
  if (key.includes('qty') && typeof value === 'number') return `${value} box`
  return String(value)
}

export function PreviewPage() {
  const [liveData, setLiveData] = useState<PreviewShowcaseResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isOffline, setIsOffline] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  function handleRetry() {
    setIsLoading(true)
    setIsOffline(false)
    setReloadKey((k) => k + 1)
  }

  useEffect(() => {
    document.title = 'Tinjauan Juri (Baca-Saja) | Ledgino'
    let cancelled = false

    apiFetch<PreviewShowcaseResponse>('/api/preview/showcase')
      .then((res) => {
        if (cancelled) return
        setLiveData(res)
        setIsOffline(false)
      })
      .catch(() => {
        if (cancelled) return
        setLiveData(null)
        setIsOffline(true)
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
  const quotaTotal = Math.max(1, data.metrics.quota_total)
  const quotaAllocated = Math.min(quotaTotal, data.metrics.quota_allocated)
  const quotaRemaining = Math.max(0, quotaTotal - quotaAllocated)

  const fraud = data.sample_fraud_comparison
  const fraudStatusLabel =
    MATCH_STATUS_LABELS[fraud.mutation_match_status] ??
    fraud.mutation_match_status

  const audit = data.sample_audit_diff
  const decisionLabel =
    DECISION_LABELS[audit.decision_type] ?? audit.decision_type

  const payloadKeys = Array.from(
    new Set([
      ...Object.keys(audit.agent_original_payload),
      ...Object.keys(audit.human_final_payload),
    ]),
  )

  return (
    <div className="dashboard-style-surface min-h-dvh bg-canvas text-ink">
      {/* Minimalist Judge Utility Bar (no marketing nav links) */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to="/"
              className="inline-flex min-h-11 shrink-0 items-center no-underline"
            >
              <BrandMark tone="light" size="sm" />
            </Link>
            <span
              aria-hidden="true"
              className="hidden h-4 w-px shrink-0 bg-hairline sm:inline-block"
            />
            <span className="hidden truncate text-xs font-semibold text-ink-muted sm:inline-block">
              Tinjauan Juri · Baca-Saja
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              role="status"
              aria-live="polite"
              className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold md:inline-flex ${
                liveData
                  ? 'border-safe-border bg-safe-bg text-safe'
                  : 'border-hairline bg-surface text-ink-muted'
              }`}
            >
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${
                  liveData ? 'bg-safe' : 'bg-accent'
                }`}
              />
              <span>
                {isLoading
                  ? 'Memeriksa API...'
                  : liveData
                    ? 'Live API'
                    : 'Cuplikan Lokal'}
              </span>
            </span>

            {!isLoading && isOffline && (
              <button
                type="button"
                onClick={handleRetry}
                aria-label="Coba sambungkan ulang ke server live"
                className="t-press inline-flex min-h-10 items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 text-xs font-semibold text-ink hover:border-ink"
              >
                <RefreshCw
                  className="size-3.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Coba Live</span>
              </button>
            )}

            <Link
              to="/login"
              className="t-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white no-underline hover:bg-ink-hover sm:text-sm"
            >
              <span>Masuk Aplikasi</span>
              <ArrowRight
                className="size-3.5"
                strokeWidth={2}
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </header>

      {/* Judge Audit Dossier (single utilitarian column, zero marketing bloat) */}
      <main className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6 lg:py-8">
        {/* Dossier Summary & 1-Row KPI Ledger */}
        <section
          aria-labelledby="dossier-title"
          className="space-y-4 rounded-[20px] border border-hairline bg-surface p-5 sm:p-6"
        >
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-accent">
              Lembar Audit Rekonsiliasi · Tanpa Login
            </p>
            <h1
              id="dossier-title"
              className="font-display text-xl font-bold leading-snug tracking-[-0.025em] text-ink sm:text-2xl"
            >
              {data.scenario_title}
            </h1>
            <p className="max-w-[74ch] text-sm leading-relaxed text-ink-muted">
              {data.summary}
            </p>
          </div>

          <dl className="grid grid-cols-2 divide-y divide-hairline overflow-hidden rounded-[14px] border border-hairline bg-canvas tabular-nums sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="p-3.5 sm:p-4">
              <dt className="text-[11px] font-semibold text-ink-muted">
                Kuota Aman
              </dt>
              <dd className="mt-1 font-display text-lg font-bold text-safe sm:text-xl">
                {quotaAllocated} / {quotaTotal} box
              </dd>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                Sisa {quotaRemaining} box · 0 bocor
              </p>
            </div>

            <div className="p-3.5 sm:p-4">
              <dt className="text-[11px] font-semibold text-ink-muted">
                Struk Ditahan
              </dt>
              <dd className="mt-1 font-display text-lg font-bold text-risk sm:text-xl">
                {data.metrics.held_orders} pesanan
              </dd>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                8 box tidak terpotong
              </p>
            </div>

            <div className="p-3.5 sm:p-4">
              <dt className="text-[11px] font-semibold text-ink-muted">
                Langkah Agen
              </dt>
              <dd className="mt-1 font-display text-lg font-bold text-ink sm:text-xl">
                {data.metrics.steps_taken} / {data.metrics.max_steps}
              </dd>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                Re-plan adaptif aktif
              </p>
            </div>

            <div className="p-3.5 sm:p-4">
              <dt className="text-[11px] font-semibold text-ink-muted">
                Total Token
              </dt>
              <dd className="mt-1 font-display text-lg font-bold text-ink sm:text-xl">
                {data.metrics.total_tokens.toLocaleString('id-ID')}
              </dd>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                1 siklus kloter
              </p>
            </div>
          </dl>
        </section>

        {/* Bukti 01: Perbandingan Struk vs Mutasi Bank */}
        <section
          aria-labelledby="evidence-fraud-heading"
          className="overflow-hidden rounded-[20px] border border-hairline bg-surface"
        >
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-3.5">
            <h2
              id="evidence-fraud-heading"
              className="text-sm font-bold tracking-[-0.01em] text-ink"
            >
              01 · Perbandingan Struk vs Mutasi Bank
            </h2>
            <span className="rounded-full border border-risk-border bg-risk-bg px-3 py-0.5 text-[11px] font-semibold text-risk">
              {fraudStatusLabel}
            </span>
          </header>

          <div className="grid grid-cols-1 divide-y divide-hairline sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <div className="space-y-2 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-muted">
                Klaim Foto Struk
              </p>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-bold text-ink">
                  {cleanDisplayName(fraud.sender_display_name)}
                </p>
                <span className="font-mono text-xs text-ink-muted tabular-nums">
                  {fraud.sender_phone_masked}
                </span>
              </div>
              <p className="font-display text-2xl font-bold tracking-[-0.025em] text-ink tabular-nums">
                {formatIdr(fraud.claimed_amount_idr)}
              </p>
              <p className="font-mono text-xs text-ink-muted">
                Ref: {fraud.claimed_reference_code}
              </p>
            </div>

            <div className="space-y-2 bg-risk-bg/55 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-risk">
                Catatan Mutasi Rekening
              </p>
              <p className="font-display text-2xl font-bold tracking-[-0.025em] text-risk tabular-nums">
                Rp 0 ditemukan
              </p>
              <p className="text-xs leading-relaxed text-ink sm:text-[13px]">
                {fraud.discrepancy_evidence}
              </p>
              <p className="pt-1 text-xs font-semibold text-risk">
                Tindakan: Ditahan ke gerbang tinjau 1-per-1 pemilik (kuota dapur
                utuh).
              </p>
            </div>
          </div>
        </section>

        {/* Bukti 02: Re-plan Adaptif & Jejak Penalaran Agen */}
        <section
          aria-labelledby="evidence-trace-heading"
          className="overflow-hidden rounded-[20px] border border-hairline bg-surface"
        >
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-3.5">
            <h2
              id="evidence-trace-heading"
              className="text-sm font-bold tracking-[-0.01em] text-ink"
            >
              02 · Re-plan Adaptif &amp; Jejak Penalaran Agen
            </h2>
            <span className="rounded-full border border-hairline bg-canvas px-3 py-0.5 text-[11px] font-semibold text-ink-muted tabular-nums">
              {data.sample_trace.length} langkah
            </span>
          </header>

          <div className="border-b border-accent/20 bg-accent-soft/35 px-5 py-3.5 text-xs leading-relaxed text-ink sm:text-[13px]">
            <strong className="font-semibold text-accent">
              Keputusan Re-plan:
            </strong>{' '}
            {data.replan_highlight}
          </div>

          <ol className="divide-y divide-hairline">
            {data.sample_trace.map((item) => {
              const isReplan = item.event_type === 'REPLAN'
              const label = EVENT_LABELS[item.event_type] ?? item.event_type

              return (
                <li
                  key={item.seq}
                  className={`flex items-start gap-3.5 px-5 py-3.5 ${
                    isReplan ? 'bg-accent-soft/20' : ''
                  }`}
                >
                  <span
                    className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${
                      isReplan
                        ? 'bg-accent text-white'
                        : 'border border-hairline bg-canvas text-ink-muted'
                    }`}
                  >
                    {item.step}
                  </span>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-xs font-bold ${
                            isReplan ? 'text-accent' : 'text-ink'
                          }`}
                        >
                          {label}
                        </span>
                        {item.tool_name && (
                          <span className="rounded-full border border-hairline bg-canvas px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                            {item.tool_name}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                        {formatClock(item.timestamp)}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-ink-muted sm:text-[13px]">
                      {item.summary}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>

        {/* Bukti 03: Audit Keputusan Pemilik (HITL Diff) */}
        <section
          aria-labelledby="evidence-audit-heading"
          className="overflow-hidden rounded-[20px] border border-hairline bg-surface"
        >
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-3.5">
            <h2
              id="evidence-audit-heading"
              className="text-sm font-bold tracking-[-0.01em] text-ink"
            >
              03 · Audit Keputusan Pemilik (HITL)
            </h2>
            <span className="rounded-full border border-safe-border bg-safe-bg px-3 py-0.5 text-[11px] font-semibold text-safe">
              {decisionLabel}
            </span>
          </header>

          <div className="divide-y divide-hairline">
            <div className="hidden grid-cols-12 gap-4 bg-canvas px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-muted sm:grid">
              <span className="col-span-3">Field</span>
              <span className="col-span-4">Usulan Awal Agen</span>
              <span className="col-span-5 text-accent">
                Keputusan Akhir Pemilik
              </span>
            </div>

            {payloadKeys.map((key) => {
              const before = formatPayloadValue(
                key,
                audit.agent_original_payload[key],
              )
              const after = formatPayloadValue(
                key,
                audit.human_final_payload[key],
              )
              const fieldLabel = PAYLOAD_FIELD_LABELS[key] ?? key

              return (
                <div
                  key={key}
                  className="grid grid-cols-1 gap-1.5 px-5 py-3.5 text-xs sm:grid-cols-12 sm:items-center sm:gap-4 sm:text-[13px]"
                >
                  <span className="font-semibold text-ink sm:col-span-3">
                    {fieldLabel}
                  </span>
                  <span className="text-ink-muted line-through decoration-ink/30 sm:col-span-4">
                    <span className="mr-1.5 font-normal no-underline sm:hidden">
                      Usulan:
                    </span>
                    {before}
                  </span>
                  <span className="font-semibold text-ink sm:col-span-5">
                    <span className="mr-1.5 font-normal text-accent sm:hidden">
                      Akhir:
                    </span>
                    {after}
                  </span>
                </div>
              )
            })}
          </div>

          <details className="group border-t border-hairline bg-canvas/70">
            <summary className="flex min-h-11 list-none items-center justify-between gap-2 px-5 py-2.5 text-xs font-semibold text-ink-muted hover:text-ink [&::-webkit-details-marker]:hidden">
              <span>Lihat payload JSON mentah</span>
              <ChevronDown
                className="size-4 shrink-0 transition-transform duration-200 group-open:rotate-180"
                strokeWidth={2}
                aria-hidden="true"
              />
            </summary>
            <div className="grid grid-cols-1 gap-3 border-t border-hairline p-4 text-[11px] sm:grid-cols-2 sm:p-5">
              <div>
                <span className="mb-1.5 block font-semibold text-ink-muted">
                  agent_original_payload
                </span>
                <pre className="whitespace-pre-wrap break-words rounded-[12px] border border-hairline bg-surface p-3 font-mono text-ink">
                  {JSON.stringify(audit.agent_original_payload, null, 2)}
                </pre>
              </div>
              <div>
                <span className="mb-1.5 block font-semibold text-accent">
                  human_final_payload
                </span>
                <pre className="whitespace-pre-wrap break-words rounded-[12px] border border-accent/25 bg-surface p-3 font-mono text-ink">
                  {JSON.stringify(audit.human_final_payload, null, 2)}
                </pre>
              </div>
            </div>
          </details>
        </section>
      </main>
    </div>
  )
}
