import { LinkButton } from '@/components/ui/Button'

interface NotFoundPageProps {
  title?: string
  message?: string
}

/** Página 404; también se usa cuando un hotel no existe. */
export function NotFoundPage({
  title = 'Página no encontrada',
  message = 'La dirección que buscas no existe o fue movida.',
}: NotFoundPageProps) {
  return (
    <div className="py-20 text-center">
      <p className="text-sm font-semibold text-brand-700">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-slate-900">{title}</h1>
      <p className="mt-2 text-slate-500">{message}</p>
      <LinkButton to="/hoteles" className="mt-6">
        Ir al listado de hoteles
      </LinkButton>
    </div>
  )
}

export function HotelNotFound() {
  return <NotFoundPage title="Hotel no encontrado" message="El hotel no existe o fue eliminado." />
}
