import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { exampleHotel, makeHotel } from '@/test/fixtures'
import { renderApp } from '@/test/render'
import { API, db, resetDb, server } from '@/test/server'

describe('Lista de hoteles', () => {
  it('muestra nombre, ciudad, NIT y "configuradas / máximo"', async () => {
    renderApp('/hoteles')

    const row = (await screen.findByRole('link', { name: 'DECAMERON CARTAGENA' })).closest('tr')!

    expect(within(row).getByText('Cartagena')).toBeInTheDocument()
    expect(within(row).getByText('12345678-9')).toBeInTheDocument()
    expect(within(row).getByText('42 / 42')).toBeInTheDocument()
    expect(within(row).getByRole('link', { name: 'Editar DECAMERON CARTAGENA' })).toHaveAttribute('href', '/hoteles/1/editar')
  })

  it('redirige la raíz al listado', async () => {
    const { router } = renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Hoteles' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/hoteles')
  })

  it('busca por nombre en la API y guarda la búsqueda en la URL', async () => {
    resetDb([exampleHotel(), makeHotel({ id: 2, name: 'Decameron Barú', nit: '900123456-1' })])
    const searches: (string | null)[] = []
    server.events.on('request:start', ({ request }) => {
      const url = new URL(request.url)
      if (url.pathname.endsWith('/hotels')) searches.push(url.searchParams.get('search'))
    })
    const { user, router } = renderApp('/hoteles')
    await screen.findByText('Decameron Barú')

    await user.type(screen.getByRole('searchbox', { name: 'Buscar hotel por nombre' }), 'barú')

    await waitFor(() => expect(screen.queryByText('DECAMERON CARTAGENA')).not.toBeInTheDocument())
    expect(screen.getByText('Decameron Barú')).toBeInTheDocument()
    expect(searches).toContain('barú')
    // Con la espera de 300 ms no se consulta la API por cada letra.
    expect(searches).not.toContain('b')
    expect(router.state.location.search).toBe('?search=bar%C3%BA')
  })

  it('avisa cuando la búsqueda no encuentra hoteles', async () => {
    const { user } = renderApp('/hoteles')
    await screen.findByText('DECAMERON CARTAGENA')

    await user.type(screen.getByRole('searchbox'), 'Santa Marta')

    expect(await screen.findByText('No hay hoteles que coincidan con "Santa Marta".')).toBeInTheDocument()
  })

  it('pagina el listado', async () => {
    resetDb(Array.from({ length: 12 }, (_, index) => makeHotel({ id: index + 1, name: `Hotel ${String(index + 1).padStart(2, '0')}`, nit: `1000${index}-1` })))
    const { user } = renderApp('/hoteles')

    expect(await screen.findByText('Hotel 01')).toBeInTheDocument()
    expect(screen.getByText('Página 1 de 2')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Siguiente' }))

    expect(await screen.findByText('Hotel 11')).toBeInTheDocument()
    expect(screen.queryByText('Hotel 01')).not.toBeInTheDocument()
  })

  it('pide confirmación antes de eliminar un hotel', async () => {
    const { user } = renderApp('/hoteles')
    await user.click(await screen.findByRole('button', { name: 'Eliminar DECAMERON CARTAGENA' }))

    const dialog = screen.getByRole('dialog', { name: '¿Eliminar este hotel?' })
    expect(dialog).toHaveTextContent('junto con sus 42 habitaciones configuradas')

    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(db.hotels).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Eliminar DECAMERON CARTAGENA' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }))

    expect(await screen.findByText('Hotel "DECAMERON CARTAGENA" eliminado.')).toBeInTheDocument()
    expect(await screen.findByText('Aún no hay hoteles registrados.')).toBeInTheDocument()
    expect(db.hotels).toHaveLength(0)
  })

  it('muestra un error con opción de reintentar si la API falla', async () => {
    server.use(http.get(`${API}/hotels`, () => HttpResponse.json({ message: 'Error' }, { status: 500 }), { once: true }))
    const { user } = renderApp('/hoteles')

    expect(await screen.findByText('No se pudo cargar la información.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('DECAMERON CARTAGENA')).toBeInTheDocument()
  })
})
