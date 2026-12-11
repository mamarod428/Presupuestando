import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  eliminarTicket,
  listarTickets,
  subirTicket,
} from '../api/tickets.js'
import { comprimirImagen } from '../utils/compressImage.js'
import { formatearFecha } from '../utils/fechas.js'

const CARGANDO = 'Cargando tus tickets…'
const ERROR_CARGA = 'No se han podido cargar tus tickets. Inténtalo de nuevo.'
const ERROR_IMAGEN =
  'No se ha podido preparar la imagen. Usa una foto JPEG, PNG o WebP.'
const ERROR_SUBIDA = 'No se ha podido subir el ticket. Inténtalo de nuevo.'
const ERROR_BORRADO = 'No se ha podido borrar el ticket. Inténtalo de nuevo.'
const VACIO = 'Todavía no has subido ningún ticket.'

function mensajeDeError(fallo, porDefecto) {
  return fallo?.response?.data?.error || porDefecto
}

export default function TicketsPage() {
  const navigate = useNavigate()
  const [tickets, setTickets] = useState(null)
  const [errorCarga, setErrorCarga] = useState('')
  const [errorAccion, setErrorAccion] = useState('')
  const [aviso, setAviso] = useState('')
  const [subiendo, setSubiendo] = useState(false)
  const [borrandoId, setBorrandoId] = useState(null)

  useEffect(() => {
    let activo = true

    listarTickets()
      .then((lista) => {
        if (activo) {
          setTickets(lista)
        }
      })
      .catch((fallo) => {
        if (!activo) {
          return
        }

        if (fallo?.response?.status === 401) {
          navigate('/login', { replace: true })
          return
        }

        setErrorCarga(ERROR_CARGA)
      })

    return () => {
      activo = false
    }
  }, [navigate])

  const manejarArchivo = async (event) => {
    const archivo = event.target.files?.[0]
    event.target.value = ''

    if (!archivo) {
      return
    }

    setErrorAccion('')
    setAviso('')
    setSubiendo(true)

    let comprimida

    try {
      comprimida = await comprimirImagen(archivo)
    } catch {
      setErrorAccion(ERROR_IMAGEN)
      setSubiendo(false)
      return
    }

    try {
      const ticket = await subirTicket({ imagen: comprimida })
      setTickets((actuales) => [ticket, ...(actuales ?? [])])
      setErrorCarga('')
      setAviso('Ticket subido correctamente.')
    } catch (fallo) {
      if (fallo?.response?.status === 401) {
        navigate('/login', { replace: true })
        return
      }

      setErrorAccion(mensajeDeError(fallo, ERROR_SUBIDA))
    } finally {
      setSubiendo(false)
    }
  }

  const borrar = async (ticketId) => {
    if (!window.confirm('¿Eliminar este ticket?')) {
      return
    }

    setErrorAccion('')
    setAviso('')
    setBorrandoId(ticketId)

    try {
      await eliminarTicket(ticketId)
      setTickets((actuales) =>
        (actuales ?? []).filter((ticket) => ticket.id !== ticketId),
      )
      setAviso('Ticket eliminado.')
    } catch (fallo) {
      if (fallo?.response?.status === 401) {
        navigate('/login', { replace: true })
        return
      }

      setErrorAccion(mensajeDeError(fallo, ERROR_BORRADO))
    } finally {
      setBorrandoId(null)
    }
  }

  return (
    <main className="auth">
      <section
        className="auth-card panel tickets"
        aria-labelledby="tickets-titulo"
      >
        <div className="panel-encabezado">
          <h1 id="tickets-titulo">Tickets</h1>
          <Link className="boton boton-secundario" to="/panel">
            Volver al panel
          </Link>
        </div>

        <p className="auth-intro">
          Haz una foto o elige una imagen de la galería. La comprimimos antes de
          subirla.
        </p>

        <section
          className="tickets-subida"
          aria-labelledby="tickets-subida-titulo"
        >
          <h2 id="tickets-subida-titulo">Añadir un ticket</h2>
          <label className="boton tickets-selector" htmlFor="ticket-imagen">
            {subiendo ? 'Preparando y subiendo…' : 'Elegir imagen'}
          </label>
          <input
            id="ticket-imagen"
            className="tickets-input-archivo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={manejarArchivo}
            disabled={subiendo}
          />
        </section>

        {subiendo ? (
          <p className="tickets-estado" role="status">
            Preparando y subiendo la imagen…
          </p>
        ) : null}

        {aviso ? (
          <p className="alerta alerta-exito" role="status">
            {aviso}
          </p>
        ) : null}

        {errorCarga ? (
          <p className="alerta alerta-error" role="alert">
            {errorCarga}
          </p>
        ) : null}

        {errorAccion ? (
          <p className="alerta alerta-error" role="alert">
            {errorAccion}
          </p>
        ) : null}

        {tickets === null && !errorCarga ? (
          <p className="vacio" role="status">
            {CARGANDO}
          </p>
        ) : null}

        {tickets !== null && tickets.length === 0 ? (
          <p className="vacio">{VACIO}</p>
        ) : null}

        {tickets !== null && tickets.length > 0 ? (
          <ul className="tickets-lista">
            {tickets.map((ticket) => {
              const fecha = formatearFecha(ticket.fecha_subida)

              return (
                <li key={ticket.id} className="ticket-item">
                  <a
                    className="ticket-miniatura"
                    href={ticket.url_imagen}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <img
                      src={ticket.url_imagen}
                      alt={`Ticket del ${fecha}`}
                      loading="lazy"
                      width="64"
                      height="64"
                    />
                  </a>

                  <div className="ticket-datos">
                    <p className="ticket-fecha">{fecha}</p>
                    {ticket.presupuesto_id ? (
                      <p className="ticket-presupuesto">
                        Asociado a un presupuesto
                      </p>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    className="boton-secundario ticket-borrar"
                    onClick={() => borrar(ticket.id)}
                    disabled={borrandoId === ticket.id}
                    aria-label={`Eliminar ticket del ${fecha}`}
                  >
                    {borrandoId === ticket.id ? 'Borrando…' : 'Eliminar'}
                  </button>
                </li>
              )
            })}
          </ul>
        ) : null}
      </section>
    </main>
  )
}
