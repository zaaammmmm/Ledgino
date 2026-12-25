import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../lib/http'
import type { PreviewShowcaseResponse } from '../types/api'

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
  const [data, setData] = useState<PreviewShowcaseResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  function handleRetry() {
    setIsLoading(true)
    setErrorMessage(null)
    setReloadKey((k) => k + 1)
  }

  useEffect(() => {
    document.title = 'Tinjauan Baca-Saja | Ledgino'
    let cancelled = false

    apiFetch<PreviewShowcaseResponse>('/api/preview/showcase')
      .then((res) => {
        if (cancelled) return
        setData(res)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setData(null)
        setErrorMessage(
          err instanceof Error
            ? `Gagal memuat data tinjauan dari /api/preview/showcase: ${err.message}`
            : 'Gagal memuat data tinjauan dari server.',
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

  return (
    <div className="min-h-dvh bg-[#FAF8F5] text-[#1C1917]">
      <header className="border-b-2 border-double border-[#78716C] bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-[#78716C] bg-[#FAF8F5] px-2 py-0.5 text-xs font-semibold text-[#57534E]">
                Mode Tinjauan Baca-Saja (Tanpa Login)
              </span>
              {data && (
                <span className="rounded border border-[#166534] bg-[#166534] px-2 py-0.5 text-xs font-semibold text-white">
                  {data.label}
                </span>
              )}
            </div>
            <h1 className="text-[clamp(1.375rem,1rem+1.5vw,1.875rem)] font-bold tracking-tight text-[#1C1917]">
              Ledgino — Showcase Rekonsiliasi &amp; Audit HITL
            </h1>
          </div>

          <nav
            aria-label="Aksi Tinjauan Publik"
            className="flex flex-wrap items-center gap-2"
          >
            <Link
              to="/"
              className="inline-flex min-h-11 items-center justify-center rounded border border-[#78716C] bg-white px-4 py-2 text-sm font-medium text-[#1C1917] hover:bg-[#FAF8F5]"
            >
              Beranda
            </Link>
            <Link
              to="/login"
              className="inline-flex min-h-11 items-center justify-center rounded bg-[#166534] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D]"
            >
              Masuk dengan Akun Demo Juri
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {isLoading && (
          <section
            aria-live="polite"
            className="rounded-md border border-[#78716C] bg-white p-6 text-sm text-[#57534E]"
          >
            Memuat cuplikan hasil rekonsiliasi dari /api/preview/showcase...
          </section>
        )}

        {!isLoading && errorMessage && (
          <section
            role="alert"
            className="space-y-4 rounded-md border border-[#991B1B] bg-[#FEF2F2] p-6 text-[#991B1B]"
          >
            <div className="space-y-1">
              <h2 className="text-base font-semibold">
                Data Tinjauan Belum Tersedia
              </h2>
              <p className="text-sm leading-relaxed">{errorMessage}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleRetry}
                className="min-h-11 cursor-pointer rounded border border-[#991B1B] bg-white px-4 py-2 text-sm font-medium text-[#991B1B] hover:bg-[#FEE2E2]"
              >
                Muat Ulang Tinjauan
              </button>
              <Link
                to="/login"
                className="inline-flex min-h-11 items-center justify-center rounded bg-[#166534] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D]"
              >
                Masuk dengan Akun Demo Juri
              </Link>
            </div>
          </section>
        )}

        {!isLoading && data && (
          <>
            <section className="space-y-4 rounded-md border border-[#78716C] bg-white p-6">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-[#1C1917]">
                  {data.scenario_title}
                </h2>
                <p className="text-sm leading-relaxed text-[#57534E]">
                  {data.summary}
                </p>
              </div>

              <div className="rounded border border-[#92400E]/40 bg-[#FFFBEB] p-4 text-sm text-[#92400E]">
                <p className="font-semibold">
                  Sorotan Perubahan Rencana Adaptif (Adaptive Re-Planning)
                </p>
                <p className="mt-1 leading-relaxed">{data.replan_highlight}</p>
              </div>

              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded border border-[#78716C]/50 bg-[#FAF8F5] p-3">
                  <dt className="text-xs text-[#57534E]">Langkah Agen</dt>
                  <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#1C1917]">
                    {data.metrics.steps_taken} / {data.metrics.max_steps}
                  </dd>
                </div>
                <div className="rounded border border-[#78716C]/50 bg-[#FAF8F5] p-3">
                  <dt className="text-xs text-[#57534E]">Total Token</dt>
                  <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#1C1917]">
                    {data.metrics.total_tokens.toLocaleString('id-ID')}
                  </dd>
                </div>
                <div className="rounded border border-[#78716C]/50 bg-[#FAF8F5] p-3">
                  <dt className="text-xs text-[#57534E]">Alokasi Kuota</dt>
                  <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#166534]">
                    {data.metrics.quota_allocated} / {data.metrics.quota_total}{' '}
                    box
                  </dd>
                </div>
                <div className="rounded border border-[#78716C]/50 bg-[#FAF8F5] p-3">
                  <dt className="text-xs text-[#57534E]">Pesanan Ditahan</dt>
                  <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#991B1B]">
                    {data.metrics.held_orders}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="space-y-4 rounded-md border border-[#78716C] bg-white p-6">
              <h2 className="border-b-2 border-double border-[#78716C] pb-2 text-base font-semibold text-[#1C1917]">
                Jejak Penalaran &amp; Pemanggilan Tool Agen
              </h2>
              <ol className="space-y-3">
                {data.sample_trace.map((item) => (
                  <li
                    key={item.seq}
                    className={`rounded border p-3 text-sm ${
                      item.event_type === 'REPLAN'
                        ? 'border-[#92400E] bg-[#FFFBEB] text-[#92400E]'
                        : 'border-[#78716C]/50 bg-[#FAF8F5] text-[#1C1917]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold tabular-nums">
                        #{item.seq} · Langkah {item.step} · {item.event_type}
                        {item.tool_name ? ` (${item.tool_name})` : ''}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-[#57534E]">
                        {item.timestamp}
                      </span>
                    </div>
                    <p className="mt-1 leading-relaxed">{item.summary}</p>
                  </li>
                ))}
              </ol>
            </section>

            <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <article className="min-w-0 space-y-3 rounded-md border border-[#991B1B] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#991B1B]/30 pb-2">
                  <h2 className="text-base font-semibold text-[#991B1B]">
                    [RISIKO TINGGI: SELISIH MUTASI]
                  </h2>
                  <span className="rounded bg-[#991B1B] px-2 py-0.5 font-mono text-xs font-semibold text-white">
                    {data.sample_fraud_comparison.mutation_match_status}
                  </span>
                </div>
                <dl className="space-y-2 text-sm">
                  <div>
                    <dt className="text-xs text-[#57534E]">Pengirim</dt>
                    <dd className="font-medium text-[#1C1917]">
                      {data.sample_fraud_comparison.sender_display_name} (
                      <span className="font-mono tabular-nums">
                        {data.sample_fraud_comparison.sender_phone_masked}
                      </span>
                      )
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#57534E]">
                      Klaim Nominal &amp; Referensi Struk
                    </dt>
                    <dd className="font-mono tabular-nums text-[#1C1917]">
                      {formatIdr(
                        data.sample_fraud_comparison.claimed_amount_idr,
                      )}{' '}
                      · Ref:{' '}
                      {data.sample_fraud_comparison.claimed_reference_code}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#57534E]">
                      Bukti Ketidaksesuaian Mutasi Bank
                    </dt>
                    <dd className="leading-relaxed text-[#991B1B]">
                      {data.sample_fraud_comparison.discrepancy_evidence}
                    </dd>
                  </div>
                </dl>
              </article>

              <article className="min-w-0 space-y-3 rounded-md border border-[#78716C] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#78716C]/40 pb-2">
                  <h2 className="text-base font-semibold text-[#1C1917]">
                    Contoh Audit Keputusan Manusia (HITL)
                  </h2>
                  <span className="rounded border border-[#78716C] bg-[#FAF8F5] px-2 py-0.5 font-mono text-xs font-semibold text-[#1C1917]">
                    {data.sample_audit_diff.decision_type}
                  </span>
                </div>
                <div className="space-y-3 text-xs">
                  <div>
                    <p className="mb-1 font-semibold text-[#57534E]">
                      Usulan Awal Agen
                    </p>
                    <pre className="overflow-x-auto rounded border border-[#78716C]/40 bg-[#FAF8F5] p-2.5 font-mono text-[#1C1917]">
                      {formatJson(
                        data.sample_audit_diff.agent_original_payload,
                      )}
                    </pre>
                  </div>
                  <div>
                    <p className="mb-1 font-semibold text-[#166534]">
                      Keputusan Akhir Manusia
                    </p>
                    <pre className="overflow-x-auto rounded border border-[#166534]/40 bg-[#FAF8F5] p-2.5 font-mono text-[#1C1917]">
                      {formatJson(data.sample_audit_diff.human_final_payload)}
                    </pre>
                  </div>
                </div>
              </article>
            </section>
          </>
        )}
      </main>
    </div>
  )
}
