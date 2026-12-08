import { describe, expect, it } from 'vitest'
import { eurosACentimos, formatearEuros } from './euros.js'

describe('euros y céntimos', () => {
  it('convierte texto en euros a céntimos exactos', () => {
    expect(eurosACentimos('12,50')).toBe(1250)
    expect(eurosACentimos('12.50')).toBe(1250)
    expect(eurosACentimos('12')).toBe(1200)
    expect(eurosACentimos('0,1')).toBe(10)
    expect(eurosACentimos(0.1)).toBe(10)
    expect(eurosACentimos('')).toBeNaN()
    expect(eurosACentimos('no-es-un-precio')).toBeNaN()
  })

  it('formatea céntimos como euros en es-ES', () => {
    expect(formatearEuros(3490)).toContain('34,90')
    expect(formatearEuros(0)).toContain('0,00')
    expect(formatearEuros(null)).toContain('0,00')
  })
})
