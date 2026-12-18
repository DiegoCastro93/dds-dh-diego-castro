import { formatNumber } from '@/lib/format'

interface CapacityBarProps {
  configured: number
  max: number
  /** Variante compacta para tablas. */
  compact?: boolean
}

/** Barra "configuradas / máximo" del hotel. */
export function CapacityBar({ configured, max, compact = false }: CapacityBarProps) {
  const percent = max > 0 ? Math.min(100, Math.round((configured / max) * 100)) : 0
  const full = configured >= max
  const label = `${formatNumber(configured)} / ${formatNumber(max)}`

  return (
    <div className={compact ? 'w-full max-w-40' : 'w-full'}>
      {compact && <span className="text-sm font-medium tabular-nums text-slate-700">{label}</span>}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={configured}
        aria-label={`Habitaciones configuradas: ${label}`}
        className={`overflow-hidden rounded-full bg-slate-200 ${compact ? 'mt-1 h-1.5' : 'h-2.5'}`}
      >
        <div
          className={`h-full rounded-full transition-[width] ${full ? 'bg-emerald-500' : 'bg-brand-500'}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
