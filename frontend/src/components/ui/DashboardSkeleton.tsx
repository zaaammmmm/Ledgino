import { SkeletonBone as Bone } from './SkeletonBone'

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
