import { api } from './client.js'

// El cuerpo de creación solo lleva cliente y conceptos: total_centimos y
// estado los calcula y fija el servidor (el zod .strict() del backend
// rechazaría cualquier campo extra con un 400).
export async function crearPresupuesto({
  cliente_nombre,
  cliente_telefono,
  conceptos,
}) {
  const { data } = await api.post('/presupuestos', {
    cliente_nombre,
    cliente_telefono,
    conceptos,
  })

  return data.presupuesto
}

export async function listarPresupuestos() {
  const { data } = await api.get('/presupuestos')
  return data.presupuestos
}

export async function obtenerPresupuesto(id) {
  const { data } = await api.get(`/presupuestos/${id}`)
  return data
}
