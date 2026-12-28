import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  RefreshCw,
} from 'lucide-react'
import { AnimatedCounter } from '../ui/AnimatedCounter'

type ScenarioId = 'A' | 'B' | 'C'
const SCENARIO_ORDER: ScenarioId[] = ['A', 'B', 'C']

interface ScenarioSpec {
  id: ScenarioId
  tabLabel: string
  slotTag: string
  title: string
  initialCondition: string
  replanReason: string
  quotaTotal: number
  quotaRequested: number
  quotaAllocated: number
  heldBoxes: number
  receiptSample: {
    sender: string
    phoneMasked: string
    claimedAmount: string
    refCode: string
    bankResult: string
    statusTone: 'risk' | 'safe' | 'info'
  }
  outcomes: Array<{
    tier: 'HIGH' | 'MEDIUM' | 'VALID'
    badge: string
    detail: string
  }>
}

const SCENARIOS: Record<ScenarioId, ScenarioSpec> = {
  A: {
    id: 'A',
    tabLabel: 'Defisit Semu',
    slotTag: 'SABTU_PAGI · Kebuli Ayam',
    title: 'Stok 18 box terlihat kurang saat masuk permintaan 25 box',
    initialCondition:
      'Agen memeriksa mutasi seluruh struk lebih dulu dan menemukan 1 struk (8 box) tanpa catatan kredit bank.',
    replanReason:
      'Penolakan pelanggan ditunda sampai pencocokan bank selesai, sehingga 3 pesanan sah (17 box) terpenuhi penuh.',
    quotaTotal: 18,
    quotaRequested: 25,
    quotaAllocated: 17,
    heldBoxes: 8,
    receiptSample: {
      sender: 'Budi Santoso [SINTETIS]',
      phoneMasked: '62812****0101',
      claimedAmount: 'Rp 350.000',
      refCode: 'TRF-2027-FAKE01',
      bankResult: 'UNVERIFIED_MUTATION (tidak ada mutasi kredit)',
      statusTone: 'risk',
    },
    outcomes: [
      {
        tier: 'HIGH',
        badge: 'Risiko Tinggi · Selisih Mutasi',
        detail:
          'Pesanan 8 box ditahan 1-per-1 untuk verifikasi manual dan bundel PDF IASC.',
      },
      {
        tier: 'VALID',
        badge: 'Cocok · 17 / 18 Box Terisi',
        detail:
          'Semua pelanggan bermutasi valid dialokasikan penuh tanpa pemotongan kuota (sisa 1 box).',
      },
    ],
  },
  B: {
    id: 'B',
    tabLabel: 'Kuota Kurang',
    slotTag: 'MINGGU_PAGI · Dimsum Mentai',
    title: 'Seluruh permintaan 20 box valid, melebihi stok 15 box',
    initialCondition:
      'Tidak ada struk bermasalah; agen otomatis mencari slot pengganti MINGGU_SORE yang masih punya 12 box.',
    replanReason:
      'Agen mengalokasikan 15 box di slot utama dan menyiapkan tawaran jadwal ulang 5 box untuk disetujui pemilik.',
    quotaTotal: 15,
    quotaRequested: 20,
    quotaAllocated: 15,
    heldBoxes: 0,
    receiptSample: {
      sender: 'Rina Wijaya [SINTETIS]',
      phoneMasked: '62813****0422',
      claimedAmount: 'Rp 225.000',
      refCode: 'TRF-2027-VALID09',
      bankResult: 'VERIFIED · Diusulkan pindah ke MINGGU_SORE (5 box)',
      statusTone: 'info',
    },
    outcomes: [
      {
        tier: 'VALID',
        badge: 'Alokasi Penuh · 15 / 15 Box',
        detail: '15 box sah masuk persetujuan batch untuk kloter MINGGU_PAGI.',
      },
      {
        tier: 'MEDIUM',
        badge: 'Tawaran Jadwal Ulang · 5 Box',
        detail:
          'Pemilik dapat mengubah jumlah box atau menyunting pesan penawaran sebelum dikirim.',
      },
    ],
  },
  C: {
    id: 'C',
    tabLabel: 'Klaim Ganda',
    slotTag: 'KLOTER PO · Replay Receipt',
    title: 'Dua nomor mengirim kode referensi transfer yang sama',
    initialCondition:
      'Catatan mutasi bank hanya muncul satu kali sehingga klaim kedua otomatis tertahan.',
    replanReason:
      'Pengirim pertama tetap diproses normal; klaim ulang pengirim kedua masuk gerbang risiko tinggi.',
    quotaTotal: 18,
    quotaRequested: 14,
    quotaAllocated: 9,
    heldBoxes: 5,
    receiptSample: {
      sender: 'Nomor Kedua [SINTETIS]',
      phoneMasked: '62857****0884',
      claimedAmount: 'Rp 210.000',
      refCode: 'TRF-2027-DUP03',
      bankResult: 'DUPLICATE_CLAIM (sudah diklaim pesanan lebih dulu)',
      statusTone: 'risk',
    },
    outcomes: [
      {
        tier: 'VALID',
        badge: 'Pengirim Pertama · Sah',
        detail: 'Klaim pertama diteruskan ke persetujuan alokasi kuota.',
      },
      {
        tier: 'HIGH',
        badge: 'Risiko Tinggi · Klaim Ganda',
        detail:
          'Klaim kedua ditahan 1-per-1 agar satu transfer tidak memotong stok dua kali.',
      },
    ],
  },
}

export function ScenarioSimulator() {
  const [selected, setSelected] = useState<ScenarioId>('A')
  const tabRefs = useRef<Record<ScenarioId, HTMLButtonElement | null>>({
    A: null,
    B: null,
    C: null,
  })
  const scenario = SCENARIOS[selected]
  const fillPercent = Math.min(
    100,
    Math.round((scenario.quotaAllocated / scenario.quotaTotal) * 100),
  )
  const remainingBoxes = Math.max(
    0,
    scenario.quotaTotal - scenario.quotaAllocated,
  )

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % SCENARIO_ORDER.length
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + SCENARIO_ORDER.length) % SCENARIO_ORDER.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = SCENARIO_ORDER.length - 1
    }

    if (nextIndex !== null) {
      event.preventDefault()
      const nextId = SCENARIO_ORDER[nextIndex]
      setSelected(nextId)
      tabRefs.current[nextId]?.focus()
    }
  }

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Pilih skenario contoh rekonsiliasi"
        className="inline-flex flex-wrap gap-2 rounded-[14px] border border-hairline bg-surface p-1.5"
      >
        {SCENARIO_ORDER.map((id, index) => {
          const item = SCENARIOS[id]
          const isActive = selected === id
          return (
            <button
              key={id}
              ref={(el) => {
                tabRefs.current[id] = el
              }}
              type="button"
              role="tab"
              tabIndex={isActive ? 0 : -1}
              aria-selected={isActive}
              aria-controls={`scenario-panel-${id}`}
              id={`scenario-tab-${id}`}
              onClick={() => setSelected(id)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
              className={`min-h-11 rounded-[10px] px-4 py-2 text-sm font-semibold transition-colors duration-150 ${
                isActive
                  ? 'bg-accent text-white'
                  : 'text-ink-muted hover:bg-subtle hover:text-ink'
              }`}
            >
              {item.tabLabel}
            </button>
          )
        })}
      </div>

      <div
        key={scenario.id}
        role="tabpanel"
        id={`scenario-panel-${scenario.id}`}
        aria-labelledby={`scenario-tab-${scenario.id}`}
        className="animate-tab-swap overflow-hidden rounded-[14px] border border-hairline bg-surface"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline px-6 py-5">
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-ink">{scenario.title}</h3>
            <p className="text-sm text-ink-muted">{scenario.initialCondition}</p>
          </div>
          <span className="rounded-[6px] border border-hairline bg-subtle px-2.5 py-1 text-xs font-semibold text-ink">
            {scenario.slotTag}
          </span>
        </div>

        {/* Quota bar visual */}
        <div className="border-b border-hairline bg-canvas px-6 py-5 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 tabular-nums">
            <p className="text-sm font-semibold text-ink">
              Kapasitas Kuota Dapur:{' '}
              <AnimatedCounter value={scenario.quotaAllocated} /> /{' '}
              {scenario.quotaTotal} box teralokasi
            </p>
            <p className="text-xs font-semibold text-ink-muted">
              Permintaan awal {scenario.quotaRequested} box · Sisa{' '}
              <AnimatedCounter value={remainingBoxes} className="text-safe" />{' '}
              box
            </p>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-subtle">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ width: `${fillPercent}%` }}
            />
          </div>
          <div className="flex items-start gap-2 rounded-[10px] border border-info-border bg-info-bg px-3.5 py-2.5 text-sm text-info">
            <RefreshCw
              className="mt-0.5 size-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <p>{scenario.replanReason}</p>
          </div>
        </div>

        {/* Side-by-side receipt sample & HITL outcomes */}
        <div className="grid grid-cols-1 divide-y divide-hairline lg:grid-cols-12 lg:divide-y-0 lg:divide-x">
          <div className="p-6 lg:col-span-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-ink">
                Cuplikan Pencocokan Struk vs Bank
              </h4>
              <span className="rounded-[6px] bg-subtle px-2 py-0.5 text-xs font-semibold text-ink-muted">
                [DATA SINTETIS DEMO]
              </span>
            </div>

            <dl className="space-y-2.5 rounded-[10px] border border-hairline bg-canvas p-4 text-sm">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-ink-muted">Pengirim</dt>
                <dd className="font-semibold text-ink text-right">
                  {scenario.receiptSample.sender}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-ink-muted">Nomor</dt>
                <dd className="font-mono text-xs text-ink">
                  {scenario.receiptSample.phoneMasked}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-ink-muted">Klaim Struk</dt>
                <dd className="font-semibold tabular-nums text-ink">
                  {scenario.receiptSample.claimedAmount}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-ink-muted">Kode Referensi</dt>
                <dd className="font-mono text-xs text-ink">
                  {scenario.receiptSample.refCode}
                </dd>
              </div>
              <div className="border-t border-hairline pt-2.5">
                <dt className="text-xs font-semibold text-ink-muted">
                  Hasil Pencocokan Bank
                </dt>
                <dd
                  className={`mt-1 text-xs font-semibold ${
                    scenario.receiptSample.statusTone === 'risk'
                      ? 'text-risk'
                      : scenario.receiptSample.statusTone === 'info'
                        ? 'text-info'
                        : 'text-safe'
                  }`}
                >
                  {scenario.receiptSample.bankResult}
                </dd>
              </div>
            </dl>
          </div>

          <div className="p-6 lg:col-span-6 space-y-3">
            <h4 className="text-sm font-semibold text-ink">
              Keputusan Siap Disetujui Pemilik
            </h4>
            <div className="space-y-3">
              {scenario.outcomes.map((outcome) => (
                <div
                  key={outcome.badge}
                  className={`rounded-[10px] border p-4 text-sm ${
                    outcome.tier === 'HIGH'
                      ? 'border-risk-border bg-risk-bg text-risk'
                      : outcome.tier === 'MEDIUM'
                        ? 'border-wait-border bg-wait-bg text-wait'
                        : 'border-safe-border bg-safe-bg text-safe'
                  }`}
                >
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    {outcome.tier === 'HIGH' ? (
                      <AlertTriangle
                        className="size-4 shrink-0"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    ) : outcome.tier === 'MEDIUM' ? (
                      <Clock3
                        className="size-4 shrink-0"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    ) : (
                      <CheckCircle2
                        className="size-4 shrink-0"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    )}
                    <span>{outcome.badge}</span>
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink">
                    {outcome.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
