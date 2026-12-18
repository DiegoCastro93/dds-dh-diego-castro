import type { ComponentProps } from 'react'

export function Card({ className = '', ...props }: ComponentProps<'section'>) {
  return <section className={`rounded-xl border border-slate-200 bg-white shadow-sm ${className}`} {...props} />
}
