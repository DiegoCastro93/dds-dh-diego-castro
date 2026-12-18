import { useId, type ComponentProps, type ReactNode } from 'react'

const controlClasses =
  'block w-full rounded-lg border bg-white px-3 text-sm text-slate-900 shadow-sm transition-colors ' +
  'placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 ' +
  'disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500'

const validClasses = 'border-slate-300 focus:border-brand-600 focus:outline-brand-600/30'
const invalidClasses = 'border-red-500 focus:border-red-600 focus:outline-red-600/30'

interface FieldChromeProps {
  label: string
  /** Mensaje de error (validación del front o 422 del backend). */
  error?: string
  /** Texto de ayuda bajo el campo. */
  hint?: ReactNode
}

/** Ids y atributos ARIA que enlazan el control con su ayuda y su error. */
function useFieldIds({ error, hint }: Omit<FieldChromeProps, 'label'>) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined

  return {
    id,
    hintId,
    errorId,
    aria: {
      'aria-invalid': error ? true : undefined,
      'aria-describedby': [errorId, hintId].filter(Boolean).join(' ') || undefined,
    },
  }
}

function FieldMessages({ error, hint, hintId, errorId }: Omit<FieldChromeProps, 'label'> & { hintId?: string; errorId?: string }) {
  return (
    <>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-red-600">
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      )}
    </>
  )
}

type TextFieldProps = FieldChromeProps & Omit<ComponentProps<'input'>, 'id'>

/** Input con etiqueta, ayuda y error accesibles. */
export function TextField({ label, error, hint, className = '', ...props }: TextFieldProps) {
  const { id, hintId, errorId, aria } = useFieldIds({ error, hint })

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <input id={id} className={`${controlClasses} h-10 ${error ? invalidClasses : validClasses}`} {...aria} {...props} />
      <FieldMessages error={error} hint={hint} hintId={hintId} errorId={errorId} />
    </div>
  )
}

type SelectFieldProps = FieldChromeProps & Omit<ComponentProps<'select'>, 'id'>

/** Select con etiqueta, ayuda y error accesibles. */
export function SelectField({ label, error, hint, className = '', children, ...props }: SelectFieldProps) {
  const { id, hintId, errorId, aria } = useFieldIds({ error, hint })

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <select id={id} className={`${controlClasses} h-10 pr-8 ${error ? invalidClasses : validClasses}`} {...aria} {...props}>
        {children}
      </select>
      <FieldMessages error={error} hint={hint} hintId={hintId} errorId={errorId} />
    </div>
  )
}
