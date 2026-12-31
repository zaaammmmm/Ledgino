import { useMemo, useState } from 'react'

export interface PaginationResult<T> {
  page: number
  totalPages: number
  totalItems: number
  startIndex: number
  endIndex: number
  pageItems: T[]
  setPage: (next: number) => void
}

export function usePagination<T>(
  items: T[],
  pageSize: number,
  resetKey?: string | number,
): PaginationResult<T> {
  const [state, setState] = useState<{
    key: string | number | undefined
    page: number
  }>({
    key: resetKey,
    page: 1,
  })

  const rawPage = state.key === resetKey ? state.page : 1
  const totalItems = items.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const page = Math.min(Math.max(1, rawPage), totalPages)

  const startIndex = totalItems === 0 ? 0 : (page - 1) * pageSize + 1
  const endIndex = Math.min(page * pageSize, totalItems)

  const pageItems = useMemo(
    () => items.slice((page - 1) * pageSize, page * pageSize),
    [items, page, pageSize],
  )

  function setPage(next: number) {
    const clamped = Math.min(Math.max(1, next), totalPages)
    setState({ key: resetKey, page: clamped })
  }

  return {
    page,
    totalPages,
    totalItems,
    startIndex,
    endIndex,
    pageItems,
    setPage,
  }
}
