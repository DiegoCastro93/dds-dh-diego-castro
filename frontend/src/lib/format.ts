const integer = new Intl.NumberFormat('es-CO')

/** Formatea un entero con separadores de miles en español de Colombia. */
export function formatNumber(value: number): string {
  return integer.format(value)
}

/** "1 habitación" / "5 habitaciones". */
export function pluralizeRooms(count: number): string {
  return `${formatNumber(count)} ${count === 1 ? 'habitación' : 'habitaciones'}`
}
