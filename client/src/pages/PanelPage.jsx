import { useEffect, useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { getMe, logout } from '../api/auth.js'
import {
  generarEnlacePublico,
  listarPresupuestos,
} from '../api/presupuestos.js'
import { formatearEuros } from '../utils/euros.js'
import { formatearFecha } from '../utils/fechas.js'

const CARGANDO = 'Comprobando tu sesión…'
const ERROR_CARGA = 'No se ha podido cargar tu sesión. Inténtalo de nuevo.'
const ERROR_SALIDA = 'No se ha podido cerrar la sesión. Inténtalo de nuevo.'
const ERROR_PRESUPUESTOS =
  'No se han podido cargar tus presupuestos. Inténtalo de nuevo.'
const ERROR_ENLACE =
  'No se ha podido generar el enlace. Inténtalo de nuevo.'
const VACIO = 'Todavía no tienes presupuestos.'

export default function PanelPage() {
  const navigate = useNavigate()
  const [usuario, setUsuario] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [saliendo, setSaliendo] = useState(false)
  const [presupuestos, setPresupuestos] = useState(null)
  const [errorPresupuestos, setErrorPresupuestos] = useState('')
  const [generandoId, setGenerandoId] = useState(null)
  const [errorEnlace, setErrorEnlace] = useState('')

  useEffect(() => {
    let activo = true

    getMe()
      .then(async (datos) => {
        if (!activo) {
          return
        }

        setUsuario(datos)
        setCargando(false)

        try {
          const lista = await listarPresupuestos()
          if (activo) {
            setPresupuestos(lista)
          }
        } catch {
          if (activo) {
            setErrorPresupuestos(ERROR_PRESUPUESTOS)
          }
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

        setError(ERROR_CARGA)
        setCargando(false)
      })

    return () => {
      activo = false
    }
  }, [navigate])

  const compartirPorWhatsApp = async (presupuesto) => {
    setGenerandoId(presupuesto.id)
    setErrorEnlace('')

    try {
      const { url_publica: urlPublica } = await generarEnlacePublico(
        presupuesto.id,
      )
      const mensaje = `Hola ${presupuesto.cliente_nombre}, aquí tienes tu presupuesto (${formatearEuros(presupuesto.total_centimos)}): ${urlPublica}`

      window.open(
        `https://wa.me/?text=${encodeURIComponent(mensaje)}`,
        '_blank',
        'noopener,noreferrer',
      )
    } catch {
      setErrorEnlace(ERROR_ENLACE)
    } finally {
      setGenerandoId(null)
    }
  }

  const cerrarSesion = async () => {
    setSaliendo(true)
    setError('')

    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      setError(ERROR_SALIDA)
      setSaliendo(false)
    }
  }

  if (cargando) {
    return (
      <main className="auth">
        <p role="status">{CARGANDO}</p>
      </main>
    )
  }

  if (!usuario) {
    return (
      <main className="auth">
        <section className="auth-card" aria-labelledby="panel-error-titulo">
          <h1 id="panel-error-titulo">Panel</h1>
          <p className="alerta alerta-error" role="alert">
            {error || ERROR_CARGA}
          </p>
          <Link className="boton" to="/login">
            Volver a iniciar sesión
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className="auth">
      <section className="auth-card panel" aria-labelledby="panel-titulo">
        <div className="panel-encabezado">
          <h1 id="panel-titulo">Hola, {usuario.nombre_fiscal}</h1>
          <div className="panel-acciones">
            <Link className="boton boton-secundario" to="/tickets">
              Tickets
            </Link>
            <button
              type="button"
              className="boton-secundario boton-cerrar-sesion"
              onClick={cerrarSesion}
              disabled={saliendo}
            >
              {saliendo ? 'Saliendo…' : 'Cerrar sesión'}
            </button>
          </div>
        </div>

        {error ? (
          <p className="alerta alerta-error" role="alert">
            {error}
          </p>
        ) : null}

        <dl className="panel-datos">
          <div>
            <dt>Email</dt>
            <dd>{usuario.email}</dd>
          </div>
          <div>
            <dt>Nombre fiscal</dt>
            <dd>{usuario.nombre_fiscal}</dd>
          </div>
          <div>
            <dt>Teléfono</dt>
            <dd>{usuario.telefono}</dd>
          </div>
        </dl>

        <section className="panel-seccion" aria-labelledby="panel-presupuestos-titulo">
          <div className="panel-encabezado">
            <h2 id="panel-presupuestos-titulo">Mis presupuestos</h2>
            <Link className="boton" to="/nuevo-presupuesto">
              Nuevo presupuesto
            </Link>
          </div>

          {errorPresupuestos ? (
            <p className="alerta alerta-error" role="alert">
              {errorPresupuestos}
            </p>
          ) : null}

          {errorEnlace ? (
            <p className="alerta alerta-error" role="alert">
              {errorEnlace}
            </p>
          ) : null}

          {presupuestos === null && !errorPresupuestos ? (
            <p className="vacio" role="status">
              Cargando tus presupuestos…
            </p>
          ) : null}

          {presupuestos !== null && presupuestos.length === 0 ? (
            <p className="vacio">{VACIO}</p>
          ) : null}

          {presupuestos !== null && presupuestos.length > 0 ? (
            <ul className="panel-lista">
              {presupuestos.map((presupuesto) => (
                <li key={presupuesto.id}>
                  <div className="panel-whatsapp">
                    <Link
                      className="presupuesto-item presupuesto-item-enlace"
                      to={`/presupuestos/${presupuesto.id}`}
                      aria-label={`Ver presupuesto de ${presupuesto.cliente_nombre}`}
                    >
                      <div className="presupuesto-item-cabecera">
                        <p className="presupuesto-cliente">
                          {presupuesto.cliente_nombre}
                        </p>
                        <span
                          className={`estado estado-${presupuesto.estado}`}
                        >
                          {presupuesto.estado}
                        </span>
                      </div>
                      <p className="presupuesto-fecha">
                        {formatearFecha(presupuesto.fecha_creacion)}
                      </p>
                      <div className="presupuesto-pie">
                        <span className="presupuesto-conceptos">
                          {presupuesto.conceptos.length} conceptos
                        </span>
                        <p className="presupuesto-total">
                          {formatearEuros(presupuesto.total_centimos)}
                        </p>
                      </div>
                    </Link>
                    <button
                      type="button"
                      className="boton-whatsapp"
                      onClick={() => compartirPorWhatsApp(presupuesto)}
                      disabled={generandoId === presupuesto.id}
                      aria-label={`Compartir presupuesto de ${presupuesto.cliente_nombre} por WhatsApp`}
                    >
                      <MessageCircle aria-hidden="true" size={20} />
                      {generandoId === presupuesto.id
                        ? 'Generando enlace…'
                        : 'Compartir por WhatsApp'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      </section>
    </main>
  )
}
