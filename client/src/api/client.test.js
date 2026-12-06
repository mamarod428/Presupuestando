import { describe, expect, it } from 'vitest'
import { api } from './client.js'

describe('Cliente Axios', () => {
  it('apunta a /api y envía cookies', () => {
    expect(api.defaults.baseURL).toBe('/api')
    expect(api.defaults.withCredentials).toBe(true)
  })

  it('envía la cabecera CSRF exigida por el servidor', () => {
    expect(api.defaults.headers.common['X-Requested-With']).toBe(
      'XMLHttpRequest',
    )
  })
})
