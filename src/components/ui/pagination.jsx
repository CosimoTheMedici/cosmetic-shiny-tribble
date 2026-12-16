import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { Select } from './index'
import { Button } from './button'

export default function Pagination({
  page, pages, total, limit, onPageChange, onLimitChange,
  sizes = [10, 20, 50, 100],
}) {
  if (!total) return null
  const from = (page - 1) * limit + 1
  const to = Math.min(page * limit, total)
  const nav = (label, Icon, target, disabled) => (
    <Button type="button" variant="outline" size="sm" aria-label={label}
      disabled={disabled} onClick={() => onPageChange(target)}>
      <Icon size={15} />
    </Button>
  )

  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-border">
      <p className="text-sm text-muted-foreground">
        Showing {from}–{to} of {total}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Select aria-label="Rows per page" className="h-9 w-28 py-1" value={limit}
          onChange={e => onLimitChange(Number(e.target.value))}>
          {sizes.map(n => <option key={n} value={n}>{n} / page</option>)}
        </Select>
        {nav('First page', ChevronsLeft, 1, page <= 1)}
        {nav('Previous page', ChevronLeft, page - 1, page <= 1)}
        <span className="text-sm tabular-nums min-w-16 text-center">{page} / {pages}</span>
        {nav('Next page', ChevronRight, page + 1, page >= pages)}
        {nav('Last page', ChevronsRight, pages, page >= pages)}
      </div>
    </div>
  )
}
