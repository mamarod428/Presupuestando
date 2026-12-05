import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getMe, logout } from '../api/auth.js'

const CARGANDO = 'Comprobando tu sesión…'
const ERROR_CARGA = 'No se ha podido cargar tu sesión. Inténtalo de nuevo.'
const ERROR_SALIDA = 'No se ha podido cerrar la sesión. Inténtalo de nuevo.'

export default function PanelPage() {
  const navigate = useNavigate()
  const [usuario, setUsuario] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [saliendo, setSaliendo] = useState(false)

  useEffect(() => {
    let activo = true

    getMe()
      .then((datos) => {
        if (activo) {
          setUsuario(datos)
          setCargando(false)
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
        <h1 id="panel-titulo">Hola, {usuario.nombre_fiscal}</h1>
        <p className="auth-intro">Esta es tu sesión activa.</p>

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

        <button
          type="button"
          className="boton boton-secundario"
          onClick={cerrarSesion}
          disabled={saliendo}
        >
          {saliendo ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </button>
      </section>
    </main>
  )
}
