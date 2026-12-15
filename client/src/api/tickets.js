import { api } from './client.js'

export async function listarTickets() {
  const { data } = await api.get('/tickets')
  return data.tickets
}

export async function subirTicket({ imagen }) {
  const formulario = new FormData()
  formulario.append('imagen', imagen, imagen.name)

  // Axios fija el Content-Type multipart con el boundary al enviar FormData.
  const { data } = await api.post('/tickets', formulario)
  return data.ticket
}

export async function eliminarTicket(id) {
  await api.delete(`/tickets/${id}`)
}

export async function actualizarPresupuestoTicket(ticketId, presupuestoId) {
  const { data } = await api.patch(`/tickets/${ticketId}`, {
    presupuesto_id: presupuestoId,
  })

  return data.ticket
}
