import { Link, NavLink, Outlet } from 'react-router'

/** Estructura común: encabezado con la marca y el contenido de cada pantalla. */
export function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link to="/hoteles" className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-brand-700 text-lg font-bold text-white">D</span>
            <span className="leading-tight">
              <span className="block font-semibold text-slate-900">Decameron</span>
              <span className="block text-xs text-slate-500">Gestión de hoteles</span>
            </span>
          </Link>
          <nav aria-label="Principal">
            <NavLink
              to="/hoteles"
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-brand-50 text-brand-800' : 'text-slate-600 hover:bg-slate-100'}`
              }
            >
              Hoteles
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8">
        <Outlet />
      </main>
    </div>
  )
}
