import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react'

type ScenarioId = 'A' | 'B' | 'C'
const SCENARIO_ORDER: ScenarioId[] = ['A', 'B', 'C']

interface ScenarioSpec {
  id: ScenarioId
  tabLabel: string
  slotTag: string
  title: string
  initialCondition: string
  replanReason: string
  steps: Array<{ tool: string; note: string }>
  outcomes: Array<{
    tier: 'HIGH' | 'MEDIUM' | 'VALID'
    badge: string
    detail: string
  }>
}

const SCENARIOS: Record<ScenarioId, ScenarioSpec> = {
  A: {
    id: 'A',
    tabLabel: 'Skenario A: Defisit Semu',
    slotTag: 'SABTU_PAGI · Kebuli Ayam',
    title: 'Defisit semu dan penyaringan struk tidak cocok',
    initialCondition:
      'Stok tersisa 18 box, masuk 4 chat dengan total permintaan 25 box (defisit awal 7 box).',
    replanReason:
      'Agen tidak langsung menolak pelanggan terakhir. Sistem menjalankan verifikasi mutasi lebih dulu terhadap seluruh struk dan menemukan 1 pesanan 8 box tanpa catatan kredit di bank_mutations.',
    steps: [
      {
        tool: 'check_kitchen_inventory',
        note: 'Stok SABTU_PAGI: 18 box tersedia.',
      },
      {
        tool: 'inspect_receipt_image',
        note: 'Ekstrak nominal dan referensi dari cache JSON 4 pesan.',
      },
      {
        tool: 'verify_bank_mutation',
        note: '3 pesanan (17 box) VERIFIED; 1 pesanan (8 box) UNVERIFIED_MUTATION.',
      },
    ],
    outcomes: [
      {
        tier: 'HIGH',
        badge: '[RISIKO TINGGI: SELISIH MUTASI]',
        detail:
          'Pesanan 8 box ditahan 1-per-1 untuk verifikasi dan bundel PDF IASC.',
      },
      {
        tier: 'VALID',
        badge: 'ALOKASI VALID · 17 / 18 BOX',
        detail:
          'Seluruh 3 pelanggan sah terpenuhi tanpa pemotongan kuota (sisa 1 box).',
      },
    ],
  },
  B: {
    id: 'B',
    tabLabel: 'Skenario B: Reschedule Slot',
    slotTag: 'MINGGU_PAGI · Dimsum Mentai',
    title: 'Defisit kuota valid dan fallback slot pengganti',
    initialCondition:
      'Stok tersisa 15 box, seluruh pesanan masuk sebesar 20 box memiliki mutasi bank 100% valid.',
    replanReason:
      'Setelah memastikan tidak ada struk bermasalah, agen memanggil find_fallback_slot_or_menu dan menemukan slot MINGGU_SORE masih memiliki sisa 12 box.',
    steps: [
      {
        tool: 'verify_bank_mutation',
        note: 'Seluruh 20 box terverifikasi cocok pada mutasi kredit bank.',
      },
      {
        tool: 'find_fallback_slot_or_menu',
        note: 'Menemukan slot pengganti MINGGU_SORE dengan sisa 12 box.',
      },
      {
        tool: 'propose_reschedule_offer',
        note: 'Menyiapkan draf penawaran pindah slot untuk 5 box kelebihan kuota.',
      },
    ],
    outcomes: [
      {
        tier: 'VALID',
        badge: 'ALOKASI PENUH · 15 / 15 BOX',
        detail: '15 box dialokasikan ke slot MINGGU_PAGI lewat persetujuan batch.',
      },
      {
        tier: 'MEDIUM',
        badge: '[PERLU KONFIRMASI KUOTA]',
        detail:
          '5 box diajukan ke slot MINGGU_SORE; pemilik dapat menyunting jumlah atau draf balasan.',
      },
    ],
  },
  C: {
    id: 'C',
    tabLabel: 'Skenario C: Klaim Ulang Struk',
    slotTag: 'KLOTER PO · Replay Receipt',
    title: 'Deteksi klaim ulang kode referensi transfer',
    initialCondition:
      'Dua nomor pengirim berbeda mengunggah foto bukti bayar dengan kode referensi bank identik.',
    replanReason:
      'Pencocokan SQL menemukan mutasi hanya tercatat satu kali. Sistem memproses pengirim pertama seperti biasa dan menahan pengirim kedua sebagai DUPLICATE_CLAIM di gerbang risiko tinggi.',
    steps: [
      {
        tool: 'inspect_receipt_image',
        note: 'Dua pesan menghasilkan kode referensi transfer yang identik.',
      },
      {
        tool: 'verify_bank_mutation',
        note: 'Pengirim 1: VERIFIED; Pengirim 2: DUPLICATE_CLAIM.',
      },
      {
        tool: 'propose_fraud_hold_and_report',
        note: 'Menahan klaim kedua secara individual tanpa mengunci stok ganda.',
      },
    ],
    outcomes: [
      {
        tier: 'VALID',
        badge: 'PENGIRIM SAH · TERALOKASI',
        detail: 'Klaim pertama yang sah diteruskan ke persetujuan alokasi.',
      },
      {
        tier: 'HIGH',
        badge: '[RISIKO TINGGI: SELISIH MUTASI]',
        detail:
          'Klaim pengganda ditahan 1-per-1 dengan bukti DUPLICATE_CLAIM.',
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
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Pilih skenario simulasi Adaptive Re-Planning"
        className="flex flex-wrap gap-2"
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
              className={`min-h-11 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${
                isActive
                  ? 'bg-cream text-navy'
                  : 'border border-white/25 bg-navy-soft text-white hover:bg-white/15'
              }`}
            >
              {item.tabLabel}
            </button>
          )
        })}
      </div>

      <div
        role="tabpanel"
        id={`scenario-panel-${scenario.id}`}
        aria-labelledby={`scenario-tab-${scenario.id}`}
        className="overflow-hidden rounded-[24px] bg-cream text-navy"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/14 px-6 py-5 sm:px-8">
          <div className="space-y-1">
            <h3 className="text-lg sm:text-xl font-bold text-navy">
              {scenario.title}
            </h3>
            <p className="text-sm text-navy-muted">
              {scenario.initialCondition}
            </p>
          </div>
          <span className="rounded bg-navy px-2.5 py-1 text-xs font-semibold text-cream">
            {scenario.slotTag}
          </span>
        </div>

        <div className="border-b border-sky/45 bg-sky-tint px-6 py-4 sm:px-8 text-sm text-navy">
          <p className="inline-flex items-center gap-2 font-semibold">
            <RefreshCw className="size-4 shrink-0 text-navy" aria-hidden="true" />
            Perubahan Rencana Adaptif (Adaptive Re-Planning)
          </p>
          <p className="mt-1 leading-relaxed">{scenario.replanReason}</p>
        </div>

        <div className="grid grid-cols-1 divide-y divide-navy/14 bg-surface lg:grid-cols-12 lg:divide-y-0 lg:divide-x">
          <div className="space-y-3 p-6 sm:p-8 lg:col-span-6">
            <h4 className="text-sm font-semibold text-navy">
              Urutan pemanggilan tool
            </h4>
            <ol className="space-y-3">
              {scenario.steps.map((step, index) => (
                <li
                  key={step.tool}
                  className="flex items-start gap-3 text-sm text-navy"
                >
                  <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded border border-navy/14 bg-canvas font-mono text-xs font-medium tabular-nums">
                    {index + 1}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-mono text-xs font-medium text-navy">
                      {step.tool}
                    </p>
                    <p className="text-sm text-navy-muted">{step.note}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="space-y-3 bg-canvas/70 p-6 sm:p-8 lg:col-span-6">
            <h4 className="text-sm font-semibold text-navy">
              Luaran antrean persetujuan (HITL)
            </h4>
            <div className="space-y-3">
              {scenario.outcomes.map((outcome) => (
                <div
                  key={outcome.badge}
                  className={`rounded-[12px] p-4 text-sm ${
                    outcome.tier === 'HIGH'
                      ? 'bg-maroon text-white'
                      : outcome.tier === 'MEDIUM'
                        ? 'border border-sky/50 bg-sky-tint text-navy'
                        : 'border border-valid/30 bg-surface text-navy'
                  }`}
                >
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    {outcome.tier === 'HIGH' ? (
                      <AlertTriangle
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <CheckCircle2
                        className={`size-3.5 shrink-0 ${
                          outcome.tier === 'VALID' ? 'text-valid' : 'text-navy'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    {outcome.badge}
                  </p>
                  <p
                    className={`mt-1 leading-relaxed ${
                      outcome.tier === 'HIGH' ? 'text-cream' : 'text-navy-muted'
                    }`}
                  >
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
