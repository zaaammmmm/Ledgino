import type { UmkmCategory } from '@/lib/umkmProfile'

export interface StockPresetItem {
  menuName: string
  category: string
  quotaTotal: string
  unitPrice: string
}

export const ONBOARDING_STOCK_PRESETS: Record<
  UmkmCategory,
  readonly StockPresetItem[]
> = {
  'F&B / Kuliner': [
    {
      menuName: 'Nasi Kebuli Ayam',
      category: 'Makanan',
      quotaTotal: '18',
      unitPrice: '45000',
    },
    {
      menuName: 'Dimsum Mentai',
      category: 'Camilan',
      quotaTotal: '20',
      unitPrice: '35000',
    },
    {
      menuName: 'Es Teh Tarik',
      category: 'Minuman',
      quotaTotal: '25',
      unitPrice: '15000',
    },
  ],
  'Fashion & Busana': [
    {
      menuName: 'Kemeja Linen Pria',
      category: 'Atasan',
      quotaTotal: '12',
      unitPrice: '165000',
    },
    {
      menuName: 'Celana Kulot Twill',
      category: 'Bawahan',
      quotaTotal: '10',
      unitPrice: '145000',
    },
    {
      menuName: 'Pashmina Silk',
      category: 'Hijab & Aksesoris',
      quotaTotal: '20',
      unitPrice: '65000',
    },
  ],
  'Kriya & Kerajinan': [
    {
      menuName: 'Vas Keramik Matte',
      category: 'Dekorasi',
      quotaTotal: '8',
      unitPrice: '120000',
    },
    {
      menuName: 'Hampers Lebaran',
      category: 'Souvenir & Hampers',
      quotaTotal: '15',
      unitPrice: '185000',
    },
    {
      menuName: 'Gantungan Kunci Kulit',
      category: 'Aksesoris',
      quotaTotal: '30',
      unitPrice: '45000',
    },
  ],
  'Sembako & Retail': [
    {
      menuName: 'Beras Pandan Wangi 5kg',
      category: 'Bahan Pokok',
      quotaTotal: '20',
      unitPrice: '78000',
    },
    {
      menuName: 'Sirup Markisa 500ml',
      category: 'Minuman & Kemasan',
      quotaTotal: '15',
      unitPrice: '32000',
    },
    {
      menuName: 'Minyak Goreng 2L',
      category: 'Kebutuhan Harian',
      quotaTotal: '24',
      unitPrice: '38000',
    },
  ],
  'Jasa & Layanan': [
    {
      menuName: 'Paket Laundry Express',
      category: 'Paket Layanan',
      quotaTotal: '15',
      unitPrice: '35000',
    },
    {
      menuName: 'Cuci Sepatu Deep Clean',
      category: 'Perawatan',
      quotaTotal: '10',
      unitPrice: '55000',
    },
    {
      menuName: 'Sesi Konsultasi Menu',
      category: 'Konsultasi',
      quotaTotal: '5',
      unitPrice: '150000',
    },
  ],
}
