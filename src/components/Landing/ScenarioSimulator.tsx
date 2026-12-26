import { useState } from 'react'
import { AlertTriangle, CheckCircle2, RefreshCw, Wrench } from 'lucide-react'

type ScenarioId = 'A' | 'B' | 'C'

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
    tabLabel: 'Skenario A · Sabtu Pagi',
    slotTag: 'SABTU_PAGI · Kebuli Ayam',
    title: 'Defisit Semu & Penyaringan Struk Tidak Cocok',
    initialCondition:
      'Stok tersisa 18 box, masuk 4 chat dengan total permintaan 25 box (defisit awal 7 box).',
    replanReason:
      'Agen tidak langsung menolak pelanggan terakhir. Verifikasi mutasi dijalankan lebih dulu terhadap seluruh struk, menemukan 1 pesanan 8 box dengan bukti transfer tidak tercatat di bank_mutations.',
    steps: [
      {
        tool: 'check_kitchen_inventory',
        note: 'Stok SABTU_PAGI: 18 box tersedia.',
      },
      {
        tool: 'inspect_receipt_image',
        note: 'Ekstrak nominal & referensi dari cache JSON 4 pesan.',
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
    tabLabel: 'Skenario B · Minggu Pagi',
    slotTag: 'MINGGU_PAGI · Dimsum Mentai',
    title: 'Defisit Kuota Valid & Fallback Slot Pengganti',
    initialCondition:
      'Stok tersisa 15 box, seluruh pesanan masuk sebesar 20 box memiliki mutasi bank 100% valid.',
    replanReason:
      'Setelah memastikan tidak ada struk bermasalah, agen memanggil find_fallback_slot_or_menu dan menemukan slot MINGGU_SORE masih memiliki sisa 12 box.',
    steps: [
      {
        tool: 'verify_bank_mutation',
        note: 'Seluruh 20 box terverifikasi cocok di mutasi kredit bank.',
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
        detail: '15 box dialokasikan ke slot MINGGU_PAGI via batch approval.',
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
    tabLabel: 'Skenario C · Replay Receipt',
    slotTag: 'KLOTER PO · Klaim Ganda',
    title: 'Deteksi Klaim Ulang Kode Referensi Transfer',
    initialCondition:
      'Dua nomor pengirim berbeda mengunggah foto bukti bayar dengan kode referensi bank identik.',
    replanReason:
      'Pencocokan SQL menemukan mutasi hanya tercatat satu kali. Pengirim pertama diproses normal, sedangkan pengirim kedua diklasifikasikan DUPLICATE_CLAIM dan dipisahkan ke gerbang risiko tinggi.',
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
  const scenario = SCENARIOS[selected]

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="Pilih Skenario Simulasi Adaptive Re-Planning"
        className="flex flex-wrap gap-2"
      >
        {(['A', 'B', 'C'] as const).map((id) => {
          const item = SCENARIOS[id]
          const isActive = selected === id
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`scenario-panel-${id}`}
              id={`scenario-tab-${id}`}
              onClick={() => setSelected(id)}
              className={`min-h-11 cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                isActive
                  ? 'bg-[#0C324A] text-white'
                  : 'border border-[#0C324A]/20 bg-white text-[#0C324A] hover:bg-[#EBF3F8]'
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
        className="rounded-[24px] border border-[#0C324A]/15 bg-white overflow-hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0C324A]/12 bg-[#FEF1D5] px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-[#0C324A]">
              {scenario.title}
            </h3>
            <p className="mt-0.5 text-sm text-[#355872]">
              {scenario.initialCondition}
            </p>
          </div>
          <span className="rounded bg-[#0C324A] px-2.5 py-1 font-mono text-xs font-medium text-[#FEF1D5]">
            {scenario.slotTag}
          </span>
        </div>

        <div className="border-b border-[#679CBC]/35 bg-[#EBF3F8] px-6 py-4 text-sm text-[#0C324A]">
          <p className="inline-flex items-center gap-2 font-semibold">
            <RefreshCw className="size-4 shrink-0 text-[#0C324A]" aria-hidden="true" />
            Perubahan Rencana Adaptif (Adaptive Re-Planning)
          </p>
          <p className="mt-1 leading-relaxed">{scenario.replanReason}</p>
        </div>

        <div className="grid grid-cols-1 divide-y lg:grid-cols-12 lg:divide-y-0 lg:divide-x divide-[#0C324A]/12">
          <div className="p-6 lg:col-span-6 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#355872]">
              Urutan Pemanggilan Tool
            </p>
            <ol className="space-y-2.5">
              {scenario.steps.map((step, index) => (
                <li
                  key={step.tool}
                  className="flex items-start gap-3 text-sm text-[#0C324A]"
                >
                  <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded bg-[#F8F9FA] border border-[#0C324A]/15 font-mono text-xs font-medium tabular-nums">
                    {index + 1}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#0C324A]">
                      <Wrench className="size-3.5 text-[#355872]" aria-hidden="true" />
                      {step.tool}
                    </p>
                    <p className="text-sm text-[#355872]">{step.note}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="p-6 lg:col-span-6 space-y-3 bg-[#F8F9FA]/60">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#355872]">
              Luaran Antrean Persetujuan (HITL)
            </p>
            <div className="space-y-3">
              {scenario.outcomes.map((outcome) => (
                <div
                  key={outcome.badge}
                  className={`rounded-[12px] p-4 text-sm ${
                    outcome.tier === 'HIGH'
                      ? 'bg-[#7A070B] text-white'
                      : outcome.tier === 'MEDIUM'
                        ? 'border border-[#679CBC]/50 bg-[#EBF3F8] text-[#0C324A]'
                        : 'border border-[#166534]/30 bg-white text-[#0C324A]'
                  }`}
                >
                  <p className="inline-flex items-center gap-1.5 font-mono text-xs font-medium">
                    {outcome.tier === 'HIGH' ? (
                      <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <CheckCircle2
                        className={`size-3.5 shrink-0 ${
                          outcome.tier === 'VALID'
                            ? 'text-[#166534]'
                            : 'text-[#0C324A]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    {outcome.badge}
                  </p>
                  <p
                    className={`mt-1 leading-relaxed ${
                      outcome.tier === 'HIGH'
                        ? 'text-[#FEF1D5]'
                        : 'text-[#355872]'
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
