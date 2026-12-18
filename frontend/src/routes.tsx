import { Navigate, type RouteObject } from 'react-router'
import { Layout } from '@/components/layout/Layout'
import { HotelCreatePage } from '@/pages/HotelCreatePage'
import { HotelDetailPage } from '@/pages/HotelDetailPage'
import { HotelEditPage } from '@/pages/HotelEditPage'
import { HotelListPage } from '@/pages/HotelListPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { RouteErrorPage } from '@/pages/RouteErrorPage'

/** Rutas de la app (la interfaz está en español; el código y la API, en inglés). */
export const routes: RouteObject[] = [
  {
    element: <Layout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <Navigate to="/hoteles" replace /> },
      { path: 'hoteles', element: <HotelListPage /> },
      { path: 'hoteles/nuevo', element: <HotelCreatePage /> },
      { path: 'hoteles/:id', element: <HotelDetailPage /> },
      { path: 'hoteles/:id/editar', element: <HotelEditPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
