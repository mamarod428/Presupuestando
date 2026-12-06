import { create } from 'zustand'

// Solo estado de interfaz no sensible. El JWT vive en una cookie HttpOnly.
export const useUiStore = create((set) => ({
  aviso: '',
  mostrarAviso: (aviso) => set({ aviso }),
  limpiarAviso: () => set({ aviso: '' }),
}))
