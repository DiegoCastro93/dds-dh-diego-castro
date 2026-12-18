import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import { resetDb, server } from './server'

// jsdom no implementa <dialog>.showModal() ni close().
if (typeof HTMLDialogElement.prototype.showModal !== 'function') {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
}

// Una petición sin handler hace fallar el test en lugar de salir a la red.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

beforeEach(() => resetDb())

afterEach(() => {
  cleanup()
  server.resetHandlers()
})

afterAll(() => server.close())
