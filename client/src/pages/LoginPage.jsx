import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { login } from '../api/auth.js'
import { useUiStore } from '../store/uiStore.js'

const ERROR_GENERICO = 'No se ha podido iniciar sesión. Inténtalo de nuevo.'

function mensajeDeError(error) {
  const status = error?.response?.status

  if (status === 401) {
    return 'Email o contraseña incorrectos'
  }

  if (status === 429) {
    return (
      error.response?.data?.error ||
      'Demasiados intentos. Espera unos minutos antes de volver a probar'
    )
  }

  return error?.response?.data?.error || ERROR_GENERICO
}

export default function LoginPage() {
  const navigate = useNavigate()
  const aviso = useUiStore((state) => state.aviso)
  const limpiarAviso = useUiStore((state) => state.limpiarAviso)
  const {
    register: registerField,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({ mode: 'onTouched' })

  useEffect(() => {
    return () => limpiarAviso()
  }, [limpiarAviso])

  const enviar = async (credenciales) => {
    clearErrors('root')

    try {
      await login(credenciales)
      navigate('/panel', { replace: true })
    } catch (error) {
      setError('root', { message: mensajeDeError(error) })
    }
  }

  return (
    <main className="auth">
      <section className="auth-card" aria-labelledby="login-titulo">
        <h1 id="login-titulo">Iniciar sesión</h1>
        <p className="auth-intro">Accede con tu cuenta de técnico.</p>

        {aviso ? (
          <p className="alerta alerta-exito" role="status">
            {aviso}
          </p>
        ) : null}

        <form onSubmit={handleSubmit(enviar)} noValidate>
          <div className="campo">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              maxLength={254}
              aria-invalid={errors.email ? 'true' : 'false'}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              {...registerField('email', {
                required: 'El email es obligatorio',
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: 'El email no es válido',
                },
              })}
            />
            {errors.email ? (
              <p className="campo-error" id="login-email-error" role="alert">
                {errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="campo">
            <label htmlFor="login-password">Contraseña</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              maxLength={72}
              aria-invalid={errors.password ? 'true' : 'false'}
              aria-describedby={
                errors.password ? 'login-password-error' : undefined
              }
              {...registerField('password', {
                required: 'La contraseña es obligatoria',
              })}
            />
            {errors.password ? (
              <p className="campo-error" id="login-password-error" role="alert">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          {errors.root ? (
            <p className="alerta alerta-error" role="alert">
              {errors.root.message}
            </p>
          ) : null}

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Entrando…' : 'Entrar'}
          </button>
        </form>

        <p className="auth-enlace">
          ¿No tienes cuenta? <Link to="/registro">Crear una cuenta</Link>
        </p>
      </section>
    </main>
  )
}
