import { createContext, useContext } from 'react'

export interface ToastApi {
  /** Muestra un aviso de éxito que desaparece solo. */
  success: (message: string) => void
}

export const ToastContext = createContext<ToastApi | null>(null)

export function useToast(): ToastApi {
  const context = useContext(ToastContext)

  if (!context) {
    throw new Error('useToast debe usarse dentro de <ToastProvider>.')
  }

  return context
}
