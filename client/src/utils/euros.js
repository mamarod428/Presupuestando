const FORMATO_EUROS = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
})

export function eurosACentimos(texto) {
  const euros = Number.parseFloat(String(texto ?? '').replace(',', '.'))

  if (!Number.isFinite(euros)) {
    return NaN
  }

  // Math.round evita sorpresas binarias como 0.1 * 100 = 10.000000000000002.
  return Math.round(euros * 100)
}

export function formatearEuros(centimos) {
  // Intl usa un espacio duro (U+00A0) antes del símbolo €; se sustituye por
  // un espacio normal para que el texto sea comparable en pruebas. El CSS
  // (white-space: nowrap) evita el salto de línea entre cifra y símbolo.
  return FORMATO_EUROS.format((centimos ?? 0) / 100).replace(
    /[\u00a0\u202f]/g,
    ' ',
  )
}
