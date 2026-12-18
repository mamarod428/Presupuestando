import { api } from './client.js'

// El cuerpo de creación solo lleva nombre, cliente y conceptos:
// total_centimos y estado los calcula y fija el servidor (el zod .strict()
// del backend rechazaría cualquier campo extra con un 400).
export async function crearPresupuesto({
  nombre,
  cliente_nombre,
  cliente_telefono,
  conceptos,
}) {
  const { data } = await api.post('/presupuestos', {
    nombre,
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

// Genera el enlace público temporal de solo lectura (RF-04). El token solo
// se devuelve en esta respuesta; sirve para construir el mensaje de WhatsApp.
export async function generarEnlacePublico(id) {
  const { data } = await api.post(`/presupuestos/${id}/enlace`)
  return data
}

// Vista pública sin sesión (RF-04): un 404 o un 410 llegan como error de
// Axios con `response.status`, que la página traduce a su pantalla.
export async function obtenerPresupuestoPublico(token) {
  const { data } = await api.get(`/presupuestos/public/${token}`)
  return data
}
