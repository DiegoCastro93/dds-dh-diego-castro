import { useRouteError } from 'react-router'
import { LinkButton } from '@/components/ui/Button'

/** Error inesperado al renderizar una pantalla. */
export function RouteErrorPage() {
  const error = useRouteError()

  console.error(error)

  return (
    <div className="mx-auto max-w-xl px-6 py-20 text-center">
      <h1 className="text-2xl font-semibold text-slate-900">Algo salió mal</h1>
      <p className="mt-2 text-slate-500">Ocurrió un error inesperado. Recarga la página o vuelve al listado.</p>
      <LinkButton to="/hoteles" className="mt-6">
        Ir al listado de hoteles
      </LinkButton>
    </div>
  )
}
