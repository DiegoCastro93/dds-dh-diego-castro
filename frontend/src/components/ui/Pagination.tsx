import type { PaginationMeta } from '@/api/types'
import { formatNumber } from '@/lib/format'
import { Button } from './Button'

interface PaginationProps {
  meta: PaginationMeta
  onPageChange: (page: number) => void
  /** Nombre en plural de lo que se lista, p. ej. "hoteles". */
  itemsLabel?: string
}

export function Pagination({ meta, onPageChange, itemsLabel = 'resultados' }: PaginationProps) {
  const { current_page: page, last_page: lastPage, from, to, total } = meta

  return (
    <nav aria-label="Paginación" className="flex items-center justify-between gap-4 border-t border-slate-200 px-6 py-3">
      <p className="text-sm text-slate-500">
        {total > 0 ? (
          <>
            Mostrando <span className="font-medium text-slate-700">{from}</span>–
            <span className="font-medium text-slate-700">{to}</span> de{' '}
            <span className="font-medium text-slate-700">{formatNumber(total)}</span> {itemsLabel}
          </>
        ) : (
          `0 ${itemsLabel}`
        )}
      </p>
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Anterior
        </Button>
        <span className="text-sm text-slate-600 tabular-nums">
          Página {page} de {Math.max(lastPage, 1)}
        </span>
        <Button variant="secondary" size="sm" disabled={page >= lastPage} onClick={() => onPageChange(page + 1)}>
          Siguiente
        </Button>
      </div>
    </nav>
  )
}
