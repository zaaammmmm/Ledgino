import type { UmkmCategory } from '@/lib/umkmProfile'
import type { CreateStockRequest, KitchenStock } from '@/types/api'
import { apiFetch } from '@/lib/http'

export const CUSTOM_STOCKS_KEY = 'ledgino_custom_stocks_v1'
export const OTHER_STOCK_CATEGORY = '__OTHER__'

export const STOCK_CATEGORY_TEMPLATES: Record<UmkmCategory, readonly string[]> =
  {
    'F&B / Kuliner': ['Makanan', 'Minuman', 'Camilan'],
    'Fashion & Busana': ['Atasan', 'Bawahan', 'Hijab & Aksesoris'],
    'Kriya & Kerajinan': ['Dekorasi', 'Souvenir & Hampers', 'Aksesoris'],
    'Sembako & Retail': [
      'Bahan Pokok',
      'Minuman & Kemasan',
      'Kebutuhan Harian',
    ],
    'Jasa & Layanan': ['Paket Layanan', 'Perawatan', 'Konsultasi'],
  }

export const STOCK_DAY_OPTIONS = [
  { value: 'SENIN', label: 'Senin' },
  { value: 'SELASA', label: 'Selasa' },
  { value: 'RABU', label: 'Rabu' },
  { value: 'KAMIS', label: 'Kamis' },
  { value: 'JUMAT', label: 'Jumat' },
  { value: 'SABTU', label: 'Sabtu' },
  { value: 'MINGGU', label: 'Minggu' },
] as const

export const STOCK_SESSION_OPTIONS = [
  { value: 'PAGI', label: 'Pagi' },
  { value: 'SIANG', label: 'Siang' },
  { value: 'SORE', label: 'Sore' },
] as const

export function getStockCategoryTemplates(
  businessCategory: UmkmCategory,
): readonly string[] {
  return STOCK_CATEGORY_TEMPLATES[businessCategory]
}

export function resolveStockCategoryValue(
  choice: string,
  customCategory: string,
): string {
  if (choice === OTHER_STOCK_CATEGORY) {
    return customCategory.trim()
  }
  return choice.trim()
}

export interface InitialStockDraft {
  categoryChoice: string
  customCategory: string
  menuName: string
  daySlot: string
  sessionSlot: string
  quotaTotal: string
  unitPrice: string
}

export function createDefaultStockDraft(
  category: UmkmCategory,
): InitialStockDraft {
  return {
    categoryChoice:
      getStockCategoryTemplates(category)[0] ?? OTHER_STOCK_CATEGORY,
    customCategory: '',
    menuName: '',
    daySlot: 'SABTU',
    sessionSlot: 'PAGI',
    quotaTotal: '15',
    unitPrice: '45000',
  }
}

export function draftFromKitchenStock(
  stock: KitchenStock,
  businessCategory: UmkmCategory,
): InitialStockDraft {
  const templates = getStockCategoryTemplates(businessCategory)
  const isTemplate = templates.includes(stock.category)
  const [rawDay = 'SABTU', rawSession = 'PAGI'] = stock.po_slot.split('_')
  const validDay = STOCK_DAY_OPTIONS.some((o) => o.value === rawDay)
    ? rawDay
    : 'SABTU'
  const validSession = STOCK_SESSION_OPTIONS.some((o) => o.value === rawSession)
    ? rawSession
    : 'PAGI'

  return {
    categoryChoice: isTemplate ? stock.category : OTHER_STOCK_CATEGORY,
    customCategory: isTemplate ? '' : stock.category,
    menuName: stock.menu_name,
    daySlot: validDay,
    sessionSlot: validSession,
    quotaTotal: String(stock.quota_total),
    unitPrice: String(stock.unit_price_idr),
  }
}

export interface CreateStockInput {
  menuName: string
  category: string
  daySlot: string
  sessionSlot: string
  quotaTotal: number | string
  unitPriceIdr: number | string
}

export function buildKitchenStock(input: CreateStockInput): KitchenStock {
  const cleanName = input.menuName.trim()
  const qty = Math.max(1, Math.round(Number(input.quotaTotal) || 1))
  const price = Math.max(1, Math.round(Number(input.unitPriceIdr) || 1))
  const cleanCategory = input.category.trim() || 'Produk Utama'
  const poSlot = `${input.daySlot}_${input.sessionSlot}`
  const skuPrefix =
    cleanName
      .replace(/[^A-Za-z0-9]/g, '')
      .slice(0, 6)
      .toUpperCase() || 'STK'
  const uniqueSuffix = Math.random().toString(36).slice(2, 6)

  return {
    id: `stk-custom-${Date.now()}-${uniqueSuffix}`,
    sku_code: `${skuPrefix}-${input.daySlot.slice(0, 2)}${input.sessionSlot.slice(0, 1)}`,
    menu_name: cleanName,
    category: cleanCategory,
    po_slot: poSlot,
    unit_price_idr: price,
    quota_total: qty,
    quota_allocated: 0,
    quota_remaining: qty,
    updated_at: new Date().toISOString(),
  }
}

export function loadCustomStocks(): KitchenStock[] {
  try {
    const raw = localStorage.getItem(CUSTOM_STOCKS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as KitchenStock[]) : []
  } catch {
    return []
  }
}

export function saveCustomStocks(stocks: KitchenStock[]): void {
  try {
    localStorage.setItem(CUSTOM_STOCKS_KEY, JSON.stringify(stocks))
  } catch {
    // Ignore storage quota errors
  }
}

export function appendCustomStocks(newStocks: KitchenStock[]): KitchenStock[] {
  if (newStocks.length === 0) return loadCustomStocks()
  const existing = loadCustomStocks()
  const existingIds = new Set(existing.map((s) => s.id))
  const uniqueIncoming = newStocks.filter((s) => !existingIds.has(s.id))
  const next = [...uniqueIncoming, ...existing]
  saveCustomStocks(next)
  return next
}

export function toCreateStockRequest(stock: KitchenStock): CreateStockRequest {
  return {
    sku_code: stock.sku_code,
    menu_name: stock.menu_name,
    category: stock.category,
    po_slot: stock.po_slot,
    unit_price_idr: Math.max(1, Math.round(stock.unit_price_idr)),
    quota_total: Math.max(1, Math.round(stock.quota_total)),
  }
}

export async function createStockApi(
  stock: KitchenStock,
): Promise<KitchenStock> {
  return apiFetch<KitchenStock>('/api/stocks', {
    method: 'POST',
    body: JSON.stringify(toCreateStockRequest(stock)),
  })
}
