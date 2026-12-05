import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { useUiStore } from './store/uiStore.js'

afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
  useUiStore.setState({ aviso: '' })
})
