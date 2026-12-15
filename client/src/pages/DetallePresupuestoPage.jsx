import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getMe } from '../api/auth.js'
import { obtenerPresupuesto } from '../api/presupuestos.js'
import { actualizarPresupuestoTicket, listarTickets } from '../api/tickets.js'
import { formatearEuros } from '../utils/euros.js'
import { formatearFecha } from '../utils/fechas.js'

const CARGANDO = 'Cargando presupuesto…'
const ERROR_CARGA = 'No se ha podido cargar el presupuesto. Inténtalo de nuevo.'
const ERROR_NO_ENCONTRADO = 'No se ha encontrado este presupuesto.'
const ERROR_TICKETS =
  'No se han podido cargar los tickets disponibles. Inténtalo de nuevo.'
const ERROR_VINCULAR =
  'No se ha podido vincular el ticket. Inténtalo de nuevo.'
const ERROR_DESVINCULAR =
  'No se ha podido desvincular el ticket. Inténtalo de nuevo.'
const OK_VINCULAR = 'Ticket vinculado al presupuesto.'
const OK_DESVINCULAR = 'Ticket desvinculado del presupuesto.'
const SIN_TICKETS = 'Este presupuesto todavía no tiene tickets asociados.'
const SIN_TICKETS_DISPONIBLES = 'No hay tickets sin vincular disponibles.'

function es401(error) {
  return error?.response?.status === 401
}

export default function DetallePresupuestoPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [presupuesto, setPresupuesto] = useState(null)
  const [ticketsAsociados, setTicketsAsociados] = useState(null)
  const [ticketsDisponibles, setTicketsDisponibles] = useState(null)
  const [ticketSeleccionado, setTicketSeleccionado] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [errorTickets, setErrorTickets] = useState('')
  const [aviso, setAviso] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [desvinculandoId, setDesvinculandoId] = useState('')

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    setErrorTickets('')

    try {
      await getMe()
      const detalle = await obtenerPresupuesto(id)

      setPresupuesto(detalle.presupuesto)
      setTicketsAsociados(detalle.tickets)

      try {
        const todos = await listarTickets()
        // Solo tickets sin presupuesto (no vinculados a ningún presupuesto).
        setTicketsDisponibles(
          todos.filter((ticket) => ticket.presupuesto_id === null),
        )
      } catch (falloTickets) {
        if (es401(falloTickets)) {
          navigate('/login', { replace: true })
          return
        }

        setTicketsDisponibles([])
        setErrorTickets(ERROR_TICKETS)
      }
    } catch (fallo) {
      if (es401(fallo)) {
        navigate('/login', { replace: true })
        return
      }

      if (fallo?.response?.status === 404) {
        setError(ERROR_NO_ENCONTRADO)
      } else {
        setError(ERROR_CARGA)
      }
    } finally {
      setCargando(false)
    }
  }, [id, navigate])

  useEffect(() => {
    cargar()
  }, [cargar])

  const vincular = async (event) => {
    event.preventDefault()
    setAviso('')
    setErrorTickets('')

    if (!ticketSeleccionado) {
      return
    }

    setGuardando(true)

    try {
      const ticket = await actualizarPresupuestoTicket(ticketSeleccionado, id)
      setTicketsAsociados((actual) => [ticket, ...(actual ?? [])])
      setTicketsDisponibles((actual) =>
        (actual ?? []).filter((item) => item.id !== ticketSeleccionado),
      )
      setTicketSeleccionado('')
      setAviso(OK_VINCULAR)
    } catch (fallo) {
      if (es401(fallo)) {
        navigate('/login', { replace: true })
        return
      }

      setErrorTickets(ERROR_VINCULAR)
    } finally {
      setGuardando(false)
    }
  }

  const desvincular = async (ticketId) => {
    setAviso('')
    setErrorTickets('')
    setDesvinculandoId(ticketId)

    try {
      const ticket = await actualizarPresupuestoTicket(ticketId, null)
      setTicketsAsociados((actual) =>
        (actual ?? []).filter((item) => item.id !== ticketId),
      )
      // Solo vuelve al selector si no tiene presupuesto (lo acaba de quedar libre).
      if (ticket.presupuesto_id === null) {
        setTicketsDisponibles((actual) => [ticket, ...(actual ?? [])])
      }
      setAviso(OK_DESVINCULAR)
    } catch (fallo) {
      if (es401(fallo)) {
        navigate('/login', { replace: true })
        return
      }

      setErrorTickets(ERROR_DESVINCULAR)
    } finally {
      setDesvinculandoId('')
    }
  }

  if (cargando) {
    return (
      <main className="auth">
        <p role="status">{CARGANDO}</p>
      </main>
    )
  }

  if (!presupuesto) {
    return (
      <main className="auth">
        <section className="auth-card" aria-labelledby="detalle-error-titulo">
          <h1 id="detalle-error-titulo">Presupuesto</h1>
          <p className="alerta alerta-error" role="alert">
            {error || ERROR_CARGA}
          </p>
          <Link className="boton" to="/panel">
            Volver al panel
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className="auth">
      <section className="auth-card detalle-presupuesto" aria-labelledby="detalle-titulo">
        <div className="detalle-encabezado">
          <div className="detalle-encabezado-texto">
            <Link className="enlace-volver" to="/panel">
              ← Volver al panel
            </Link>
            <h1 id="detalle-titulo">{presupuesto.cliente_nombre}</h1>
            <p className="detalle-fecha">
              Creado el {formatearFecha(presupuesto.fecha_creacion)}
            </p>
          </div>
          <span className={`estado estado-${presupuesto.estado}`}>
            {presupuesto.estado}
          </span>
        </div>

        {error ? (
          <p className="alerta alerta-error" role="alert">
            {error}
          </p>
        ) : null}

        <dl className="detalle-datos">
          <div>
            <dt>Cliente</dt>
            <dd>{presupuesto.cliente_nombre}</dd>
          </div>
          <div>
            <dt>Teléfono</dt>
            <dd>{presupuesto.cliente_telefono}</dd>
          </div>
        </dl>

        <section className="detalle-seccion" aria-labelledby="conceptos-titulo">
          <h2 id="conceptos-titulo">Conceptos</h2>
          <ul className="detalle-conceptos">
            {presupuesto.conceptos.map((concepto, indice) => (
              <li key={`${concepto.descripcion}-${indice}`} className="detalle-concepto">
                <div className="detalle-concepto-principal">
                  <p className="detalle-concepto-descripcion">{concepto.descripcion}</p>
                  <p className="detalle-concepto-cantidad">
                    {concepto.cantidad} × {formatearEuros(concepto.precio_unitario_centimos)}
                  </p>
                </div>
                <p className="detalle-concepto-importe">
                  {formatearEuros(concepto.cantidad * concepto.precio_unitario_centimos)}
                </p>
              </li>
            ))}
          </ul>
          <p className="detalle-total" aria-label="Total del presupuesto">
            <span>Total</span>
            <strong>{formatearEuros(presupuesto.total_centimos)}</strong>
          </p>
        </section>

        <section className="detalle-seccion" aria-labelledby="tickets-titulo">
          <div className="detalle-seccion-encabezado">
            <h2 id="tickets-titulo">Tickets</h2>
            <Link className="enlace-secundario" to="/tickets">
              Subir ticket nuevo
            </Link>
          </div>

          {aviso ? (
            <p className="alerta alerta-exito" role="status">
              {aviso}
            </p>
          ) : null}

          {errorTickets ? (
            <p className="alerta alerta-error" role="alert">
              {errorTickets}
            </p>
          ) : null}

          {ticketsAsociados && ticketsAsociados.length === 0 ? (
            <p className="vacio">{SIN_TICKETS}</p>
          ) : null}

          {ticketsAsociados && ticketsAsociados.length > 0 ? (
            <ul className="detalle-tickets">
              {ticketsAsociados.map((ticket) => (
                <li key={ticket.id} className="detalle-ticket">
                  <img
                    className="detalle-ticket-imagen"
                    src={ticket.url_imagen}
                    alt={`Ticket del ${formatearFecha(ticket.fecha_subida)}`}
                    loading="lazy"
                  />
                  <div className="detalle-ticket-info">
                    <p className="detalle-ticket-fecha">
                      {formatearFecha(ticket.fecha_subida)}
                    </p>
                    <button
                      type="button"
                      className="boton-secundario boton-desvincular"
                      onClick={() => desvincular(ticket.id)}
                      disabled={guardando || desvinculandoId === ticket.id}
                      aria-label={`Desvincular ticket del ${formatearFecha(ticket.fecha_subida)}`}
                    >
                      {desvinculandoId === ticket.id ? 'Quitando…' : 'Quitar'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}

          <form className="detalle-vincular" onSubmit={vincular}>
            <label className="campo" htmlFor="ticket-disponible">
              <span>Vincular un ticket sin presupuesto</span>
              <select
                id="ticket-disponible"
                className="campo-select"
                value={ticketSeleccionado}
                onChange={(event) => setTicketSeleccionado(event.target.value)}
                disabled={guardando || (ticketsDisponibles?.length ?? 0) === 0}
              >
                <option value="">
                  {(ticketsDisponibles?.length ?? 0) === 0
                    ? SIN_TICKETS_DISPONIBLES
                    : 'Selecciona un ticket'}
                </option>
                {(ticketsDisponibles ?? []).map((ticket) => (
                  <option key={ticket.id} value={ticket.id}>
                    Ticket del {formatearFecha(ticket.fecha_subida)}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              className="boton"
              disabled={guardando || !ticketSeleccionado}
            >
              {guardando ? 'Vinculando…' : 'Vincular ticket'}
            </button>
          </form>
          <p className="detalle-ayuda">
            Solo se muestran tickets que todavía no están vinculados a ningún
            presupuesto.
          </p>
        </section>
      </section>
    </main>
  )
}
