import type { CSSProperties } from 'react'
import { SkeletonBone as Bone } from './SkeletonBone'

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
