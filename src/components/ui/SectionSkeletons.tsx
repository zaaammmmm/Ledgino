import type { CSSProperties } from 'react'

function Bone({
  className = '',
  dark = false,
}: {
  className?: string
  dark?: boolean
}) {
  return (
    <span
      aria-hidden="true"
      className={`block ${dark ? 't-skeleton-dark' : 't-skeleton'} ${className}`}
    />
  )
}

export function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Memuat ringkasan dapur"
      className="space-y-4 lg:space-y-6"
    >
      {/* Mobile Cockpit Skeleton (< 1024px) */}
      <div className="lg:hidden rounded-[20px] border border-hairline bg-surface p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="space-y-2">
            <Bone className="h-6 w-36 rounded-full" />
            <Bone className="h-3.5 w-28 rounded-full" />
          </div>
          <Bone className="h-7 w-20 rounded-full" />
        </div>
        <div className="flex items-center justify-between gap-4 rounded-[16px] border border-hairline bg-canvas p-4">
          <div className="space-y-2 flex-1">
            <Bone className="h-3 w-28 rounded-full" />
            <Bone className="h-9 w-32 rounded-[10px]" />
            <Bone className="h-3.5 w-40 rounded-full" />
          </div>
          <Bone className="size-[68px] shrink-0 rounded-full" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Bone className="h-14 rounded-[14px]" />
          <Bone className="h-14 rounded-[14px]" />
        </div>
        <div className="flex gap-2">
          <Bone className="h-12 flex-1 rounded-full" />
          <Bone className="h-12 w-24 rounded-full" />
        </div>
      </div>

      {/* Desktop Hero + 3D Diorama Skeleton (lg+) */}
      <div className="hidden lg:grid grid-cols-12 items-center gap-6 border-b border-hairline pb-7">
        <div className="col-span-6 space-y-4">
          <Bone className="h-10 w-64 rounded-[12px]" />
          <Bone className="h-5 w-80 rounded-full" />
          <Bone className="h-24 w-full rounded-[18px]" />
        </div>
        <div className="col-span-6">
          <Bone className="h-[310px] w-full rounded-[22px]" />
        </div>
      </div>

      {/* Mobile Quota Card Skeleton (< 768px) */}
      <div className="md:hidden rounded-[20px] border border-hairline bg-surface p-4 space-y-4">
        <div className="flex items-center justify-between">
          <Bone className="h-4 w-28 rounded-full" />
          <Bone className="h-3.5 w-20 rounded-full" />
        </div>
        <div className="flex gap-2 overflow-hidden">
          <Bone className="h-12 w-36 shrink-0 rounded-full" />
          <Bone className="h-12 w-36 shrink-0 rounded-full" />
          <Bone className="h-12 w-32 shrink-0 rounded-full" />
        </div>
        <Bone className="h-24 w-full rounded-[14px]" />
      </div>

      {/* Desktop Stepped Pie + Cashflow Donut Skeleton (md+) */}
      <div className="hidden md:grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-[22px] border border-hairline bg-surface p-6 space-y-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-hairline pb-4">
            <Bone className="h-5 w-44 rounded-full" />
            <Bone className="h-9 w-24 rounded-full" />
          </div>
          <div className="grid grid-cols-12 items-center gap-6">
            <div className="col-span-6 flex flex-col items-center gap-3">
              <Bone className="size-48 rounded-full" />
              <div className="flex gap-2">
                <Bone className="h-8 w-24 rounded-full" />
                <Bone className="h-8 w-24 rounded-full" />
              </div>
            </div>
            <div className="col-span-6 space-y-2.5">
              <Bone className="h-16 w-full rounded-[16px]" />
              <Bone className="h-16 w-full rounded-[16px]" />
              <Bone className="h-16 w-full rounded-[16px]" />
            </div>
          </div>
        </div>

        <div className="rounded-[22px] border border-hairline bg-surface p-6 space-y-5 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-hairline pb-4">
            <Bone className="h-5 w-40 rounded-full" />
            <Bone className="h-6 w-20 rounded-full" />
          </div>
          <div className="flex items-center gap-5">
            <Bone className="size-36 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2.5">
              <Bone className="h-16 w-full rounded-[14px]" />
              <Bone className="h-16 w-full rounded-[14px]" />
            </div>
          </div>
          <Bone className="h-16 w-full rounded-[16px]" />
        </div>
      </div>

      {/* Deep-Navy Command Console Skeleton */}
      <div className="rounded-[20px] sm:rounded-[22px] bg-night p-4 sm:p-7 space-y-4">
        <Bone dark className="h-3.5 w-36 rounded-full" />
        <Bone dark className="h-6 w-3/4 rounded-full" />
        <Bone dark className="h-12 w-full rounded-full" />
      </div>

      {/* Priority & Verified Split Skeleton */}
      <div className="grid grid-cols-1 gap-4 lg:gap-6 lg:grid-cols-12">
        <div className="rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface p-4 sm:p-6 space-y-3 lg:col-span-7">
          <Bone className="h-5 w-44 rounded-full" />
          <Bone className="h-20 w-full rounded-[16px]" />
          <Bone className="h-20 w-full rounded-[16px]" />
        </div>
        <div className="rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface p-4 sm:p-6 space-y-3 lg:col-span-5">
          <Bone className="h-5 w-40 rounded-full" />
          <Bone className="h-12 w-full rounded-[12px]" />
          <Bone className="h-12 w-full rounded-[12px]" />
        </div>
      </div>
    </div>
  )
}

export function OrdersSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Memuat daftar pesanan"
      className="space-y-4 lg:space-y-6"
    >
      {/* Mobile Analytics Card (< 768px) */}
      <div className="md:hidden rounded-[20px] border border-hairline bg-surface p-4 space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <Bone className="h-14 rounded-[14px]" />
          <Bone className="h-14 rounded-[14px]" />
        </div>
        <div className="flex gap-2 overflow-hidden pt-2 border-t border-hairline">
          {Array.from({ length: 5 }).map((_, i) => (
            <Bone key={i} className="h-[74px] w-[68px] shrink-0 rounded-[14px]" />
          ))}
        </div>
      </div>

      {/* Desktop 7-Day Bar Chart + Money Summary (md+) */}
      <div className="hidden md:grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-[22px] border border-hairline bg-surface p-6 space-y-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-hairline pb-4">
            <Bone className="h-5 w-40 rounded-full" />
            <div className="flex gap-2">
              <Bone className="size-9 rounded-full" />
              <Bone className="size-9 rounded-full" />
            </div>
          </div>
          <div className="grid grid-cols-7 items-end gap-3 h-44 pt-4">
            {[28, 45, 22, 65, 38, 52, 92].map((h, i) => (
              <div key={i} className="flex flex-col items-center gap-2 h-full justify-end">
                <span
                  style={{ height: `${h}%` }}
                  className="t-skeleton w-full max-w-[36px] rounded-t-[10px]"
                />
                <Bone className="h-3 w-8 rounded-full" />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[22px] border border-hairline bg-surface p-6 space-y-4 lg:col-span-5">
          <Bone className="h-5 w-40 rounded-full" />
          <Bone className="h-24 w-full rounded-[16px]" />
          <Bone className="h-16 w-full rounded-[16px]" />
          <Bone className="h-16 w-full rounded-[16px]" />
        </div>
      </div>

      {/* Order History Rows */}
      <div className="rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface overflow-hidden">
        <div className="border-b border-hairline p-4 sm:p-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Bone className="h-5 w-48 rounded-full" />
          <div className="flex gap-2">
            <Bone className="h-11 w-full sm:w-44 rounded-full" />
            <Bone className="h-11 w-32 rounded-full" />
          </div>
        </div>
        <div className="divide-y divide-hairline">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              style={{ '--stagger-i': idx } as CSSProperties}
              className="t-stagger-item p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Bone className="size-10 shrink-0 rounded-full" />
                  <div className="space-y-1.5">
                    <Bone className="h-4 w-32 rounded-full" />
                    <Bone className="h-3 w-24 rounded-full" />
                  </div>
                </div>
                <div className="space-y-1.5 flex flex-col items-end">
                  <Bone className="h-4 w-24 rounded-full" />
                  <Bone className="h-5 w-20 rounded-full" />
                </div>
              </div>
              <Bone className="h-3.5 w-5/6 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function StockBankSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Memuat jadwal loyang dan mutasi bank"
      className="space-y-4 lg:space-y-6"
    >
      {/* Mobile Passbook Skeleton (< 1024px) */}
      <div className="lg:hidden overflow-hidden rounded-[20px] border border-hairline bg-surface">
        <div className="bg-night px-4 py-4 flex items-center justify-between">
          <div className="space-y-2">
            <Bone dark className="h-3 w-28 rounded-full" />
            <Bone dark className="h-6 w-36 rounded-full" />
          </div>
          <Bone dark className="h-6 w-20 rounded-full" />
        </div>
        <div className="grid grid-cols-2 divide-x divide-hairline">
          <div className="p-3.5 space-y-1.5">
            <Bone className="h-3 w-24 rounded-full" />
            <Bone className="h-4 w-28 rounded-full" />
          </div>
          <div className="p-3.5 space-y-1.5">
            <Bone className="h-3 w-24 rounded-full" />
            <Bone className="h-4 w-28 rounded-full" />
          </div>
        </div>
      </div>

      {/* Calendar + Desktop Bank Aside */}
      <div className="grid grid-cols-1 gap-4 lg:gap-6 lg:grid-cols-12">
        <div className="rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface p-4 sm:p-6 space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-hairline pb-4">
            <Bone className="h-5 w-40 rounded-full" />
            <div className="flex gap-2">
              <Bone className="size-9 rounded-full" />
              <Bone className="size-9 rounded-full" />
            </div>
          </div>
          <div className="flex gap-2 overflow-hidden sm:grid sm:grid-cols-4 md:grid-cols-7">
            {Array.from({ length: 7 }).map((_, i) => (
              <Bone key={i} className="h-32 min-w-[78px] sm:min-w-0 rounded-[16px]" />
            ))}
          </div>
          <Bone className="h-16 w-full rounded-[16px]" />
          <Bone className="h-16 w-full rounded-[16px]" />
        </div>

        <div className="hidden lg:block rounded-[22px] bg-night p-6 space-y-4 lg:col-span-5">
          <Bone dark className="h-3.5 w-36 rounded-full" />
          <Bone dark className="h-9 w-48 rounded-[10px]" />
          <Bone dark className="h-16 w-full rounded-[16px]" />
          <Bone dark className="h-16 w-full rounded-[16px]" />
        </div>
      </div>

      {/* Bank Mutation Rows */}
      <div className="rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface overflow-hidden">
        <div className="border-b border-hairline p-4 sm:p-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Bone className="h-5 w-44 rounded-full" />
          <div className="flex gap-2">
            <Bone className="h-11 w-40 rounded-full" />
            <Bone className="h-11 w-52 rounded-full" />
          </div>
        </div>
        <div className="divide-y divide-hairline">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              style={{ '--stagger-i': idx } as CSSProperties}
              className="t-stagger-item flex items-start justify-between gap-3 px-4 py-4 sm:px-6"
            >
              <div className="flex items-start gap-3">
                <Bone className="size-10 shrink-0 rounded-full" />
                <div className="space-y-1.5">
                  <Bone className="h-4 w-44 rounded-full" />
                  <Bone className="h-3 w-32 rounded-full" />
                </div>
              </div>
              <div className="space-y-1.5 flex flex-col items-end">
                <Bone className="h-4 w-24 rounded-full" />
                <Bone className="h-5 w-16 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function ApprovalsSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Memuat antrean putusan"
      className="space-y-4 lg:space-y-6"
    >
      {/* Visual Queue Bar Skeleton */}
      <div className="rounded-[20px] border border-hairline bg-surface p-4 space-y-3">
        <Bone className="h-2.5 w-full rounded-full" />
        <div className="grid grid-cols-2 gap-2">
          <Bone className="h-12 rounded-[14px]" />
          <Bone className="h-12 rounded-[14px]" />
        </div>
      </div>

      {/* High-Risk Card Skeleton */}
      <div className="space-y-3">
        <Bone className="h-5 w-44 rounded-full" />
        <div className="overflow-hidden rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface">
          <div className="flex items-center justify-between border-b border-hairline px-4 py-3.5 sm:px-6">
            <Bone className="h-5 w-32 rounded-full" />
            <Bone className="h-6 w-28 rounded-full" />
          </div>
          <div className="p-4 sm:p-6 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Bone className="h-24 rounded-[14px]" />
              <Bone className="h-24 rounded-[14px]" />
            </div>
            <Bone className="h-16 w-full rounded-[14px]" />
            <div className="flex flex-col sm:flex-row gap-2">
              <Bone className="h-12 flex-1 rounded-full" />
              <Bone className="h-12 w-full sm:w-28 rounded-full" />
            </div>
          </div>
        </div>
      </div>

      {/* Medium-Risk Card Skeleton */}
      <div className="space-y-3">
        <Bone className="h-5 w-36 rounded-full" />
        <div className="overflow-hidden rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface">
          <div className="flex items-center justify-between border-b border-hairline px-4 py-3.5 sm:px-6">
            <Bone className="h-5 w-32 rounded-full" />
            <Bone className="h-7 w-24 rounded-full" />
          </div>
          <div className="p-4 sm:p-6 space-y-4">
            <Bone className="h-20 w-full rounded-[16px]" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Bone className="h-12 w-full rounded-[14px]" />
              <Bone className="h-16 w-full rounded-[14px]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function ReportsSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Memuat laporan dapur"
      className="space-y-4 lg:space-y-6"
    >
      {/* 2x2 Mobile / 4-Col Desktop Summary Cards */}
      <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            style={{ '--stagger-i': idx } as CSSProperties}
            className="t-stagger-item rounded-[18px] sm:rounded-[20px] border border-hairline bg-surface p-4 space-y-3"
          >
            <Bone className="size-9 rounded-[12px]" />
            <div className="space-y-1.5">
              <Bone className="h-3.5 w-24 rounded-full" />
              <Bone className="h-6 w-20 rounded-full" />
              <Bone className="h-3 w-28 rounded-full" />
            </div>
          </div>
        ))}
      </div>

      {/* Output Tabs Panel Skeleton */}
      <div className="rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface overflow-hidden">
        <div className="border-b border-hairline p-4 sm:p-5 flex items-center justify-between gap-2">
          <Bone className="h-5 w-36 rounded-full" />
          <Bone className="h-10 w-32 rounded-full" />
        </div>
        <div className="p-4 sm:p-6 space-y-3">
          <Bone className="h-24 w-full rounded-[16px]" />
          <Bone className="h-24 w-full rounded-[16px]" />
        </div>
      </div>
    </div>
  )
}

export function ReceiptModalSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Memuat foto bukti transfer"
      className="space-y-4"
    >
      <Bone className="aspect-4/3 w-full rounded-[14px]" />
      <div className="space-y-2 rounded-[16px] border border-hairline bg-canvas p-4">
        <div className="flex justify-between">
          <Bone className="h-3.5 w-24 rounded-full" />
          <Bone className="h-4 w-24 rounded-full" />
        </div>
        <div className="flex justify-between">
          <Bone className="h-3.5 w-28 rounded-full" />
          <Bone className="h-4 w-32 rounded-full" />
        </div>
        <div className="flex justify-between">
          <Bone className="h-3.5 w-24 rounded-full" />
          <Bone className="h-4 w-28 rounded-full" />
        </div>
      </div>
    </div>
  )
}
