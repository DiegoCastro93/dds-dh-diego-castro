import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API, server } from '@/test/server'
import { ApiError, buildUrl, request } from './client'

describe('buildUrl', () => {
  it('une la base de VITE_API_URL con /v1, la ruta y la query, omitiendo valores vacíos', () => {
    expect(buildUrl('/hotels', { search: 'barú', page: 2, per_page: undefined, empty: '' })).toBe(
      `${API}/hotels?search=bar%C3%BA&page=2`,
    )
    expect(buildUrl('/cities')).toBe(`${API}/cities`)
  })
})

describe('request', () => {
  it('envía JSON y devuelve el cuerpo parseado', async () => {
    let received: { contentType: string | null; accept: string | null; body: unknown } | undefined

    server.use(
      http.post(`${API}/echo`, async ({ request: req }) => {
        received = { contentType: req.headers.get('Content-Type'), accept: req.headers.get('Accept'), body: await req.json() }
        return HttpResponse.json({ data: { ok: true } }, { status: 201 })
      }),
    )

    await expect(request('/echo', { method: 'POST', body: { name: 'Hotel' } })).resolves.toEqual({ data: { ok: true } })
    expect(received).toEqual({ contentType: 'application/json', accept: 'application/json', body: { name: 'Hotel' } })
  })

  it('devuelve undefined en una respuesta 204', async () => {
    server.use(http.delete(`${API}/hotels/1`, () => new HttpResponse(null, { status: 204 })))

    await expect(request('/hotels/1', { method: 'DELETE' })).resolves.toBeUndefined()
  })

  it('convierte un 422 en ApiError con los errores por campo', async () => {
    server.use(
      http.post(`${API}/hotels`, () =>
        HttpResponse.json(
          { message: 'Ya existe un hotel con ese NIT.', errors: { nit: ['Ya existe un hotel con ese NIT.'] } },
          { status: 422 },
        ),
      ),
    )

    const error = await request('/hotels', { method: 'POST', body: {} }).catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 422, isValidation: true, errors: { nit: ['Ya existe un hotel con ese NIT.'] } })
  })

  it('usa el mensaje del backend en un 404', async () => {
    await expect(request('/hotels/999')).rejects.toMatchObject({ status: 404, isNotFound: true, message: 'Recurso no encontrado.' })
  })

  it('oculta los detalles técnicos de un error 500', async () => {
    server.use(http.get(`${API}/cities`, () => HttpResponse.json({ message: 'SQLSTATE[08006] connection failed' }, { status: 500 })))

    await expect(request('/cities')).rejects.toMatchObject({
      status: 500,
      message: 'Ocurrió un error en el servidor. Inténtalo de nuevo en unos minutos.',
    })
  })

  it('avisa cuando no hay conexión con el servidor', async () => {
    server.use(http.get(`${API}/cities`, () => HttpResponse.error()))

    await expect(request('/cities')).rejects.toMatchObject({
      status: 0,
      message: 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
    })
  })
})
