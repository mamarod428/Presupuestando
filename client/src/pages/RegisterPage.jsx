import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { register as registerAccount } from '../api/auth.js'
import { useUiStore } from '../store/uiStore.js'

const CAMPOS = ['email', 'password', 'nombre_fiscal', 'telefono']
const ERROR_GENERICO = 'No se ha podido crear la cuenta. Inténtalo de nuevo.'

export default function RegisterPage() {
  const navigate = useNavigate()
  const mostrarAviso = useUiStore((state) => state.mostrarAviso)
  const {
    register: registerField,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({ mode: 'onTouched' })

  const enviar = async (datos) => {
    clearErrors()

    try {
      await registerAccount(datos)
      mostrarAviso('Cuenta creada. Ya puedes iniciar sesión.')
      navigate('/login', { replace: true })
    } catch (error) {
      const status = error?.response?.status

      if (status === 409) {
        setError('root', {
          message: 'Ya existe una cuenta con ese email',
        })
        return
      }

      const detalles = error?.response?.data?.detalles
      let hayErroresDeCampo = false

      for (const campo of CAMPOS) {
        if (detalles?.[campo]) {
          setError(campo, { message: detalles[campo] })
          hayErroresDeCampo = true
        }
      }

      if (detalles?.general) {
        setError('root', { message: detalles.general })
        hayErroresDeCampo = true
      }

      if (!hayErroresDeCampo) {
        setError('root', { message: ERROR_GENERICO })
      }
    }
  }

  return (
    <main className="auth">
      <section className="auth-card" aria-labelledby="registro-titulo">
        <h1 id="registro-titulo">Crear cuenta</h1>
        <p className="auth-intro">
          Registra tus datos para gestionar presupuestos y tickets.
        </p>

        <form onSubmit={handleSubmit(enviar)} noValidate>
          <div className="campo">
            <label htmlFor="registro-email">Email</label>
            <input
              id="registro-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              maxLength={254}
              aria-invalid={errors.email ? 'true' : 'false'}
              aria-describedby={
                errors.email ? 'registro-email-error' : undefined
              }
              {...registerField('email', {
                required: 'El email es obligatorio',
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: 'El email no es válido',
                },
              })}
            />
            {errors.email ? (
              <p className="campo-error" id="registro-email-error" role="alert">
                {errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="campo">
            <label htmlFor="registro-password">Contraseña</label>
            <input
              id="registro-password"
              type="password"
              autoComplete="new-password"
              maxLength={72}
              aria-invalid={errors.password ? 'true' : 'false'}
              aria-describedby={
                errors.password ? 'registro-password-error' : undefined
              }
              {...registerField('password', {
                required: 'La contraseña es obligatoria',
                minLength: {
                  value: 8,
                  message: 'La contraseña debe tener al menos 8 caracteres',
                },
                maxLength: {
                  value: 72,
                  message: 'La contraseña no puede superar los 72 caracteres',
                },
              })}
            />
            {errors.password ? (
              <p
                className="campo-error"
                id="registro-password-error"
                role="alert"
              >
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <div className="campo">
            <label htmlFor="registro-nombre-fiscal">Nombre fiscal</label>
            <input
              id="registro-nombre-fiscal"
              type="text"
              autoComplete="name"
              maxLength={120}
              aria-invalid={errors.nombre_fiscal ? 'true' : 'false'}
              aria-describedby={
                errors.nombre_fiscal
                  ? 'registro-nombre-fiscal-error'
                  : undefined
              }
              {...registerField('nombre_fiscal', {
                required: 'El nombre fiscal es obligatorio',
                minLength: {
                  value: 2,
                  message: 'El nombre fiscal debe tener al menos 2 caracteres',
                },
                maxLength: {
                  value: 120,
                  message: 'El nombre fiscal no puede superar los 120 caracteres',
                },
              })}
            />
            {errors.nombre_fiscal ? (
              <p
                className="campo-error"
                id="registro-nombre-fiscal-error"
                role="alert"
              >
                {errors.nombre_fiscal.message}
              </p>
            ) : null}
          </div>

          <div className="campo">
            <label htmlFor="registro-telefono">Teléfono</label>
            <input
              id="registro-telefono"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              maxLength={20}
              aria-invalid={errors.telefono ? 'true' : 'false'}
              aria-describedby={
                errors.telefono ? 'registro-telefono-error' : undefined
              }
              {...registerField('telefono', {
                required: 'El teléfono es obligatorio',
                pattern: {
                  value: /^\+?[0-9\s-]{6,20}$/,
                  message:
                    'El teléfono debe tener entre 6 y 20 dígitos, espacios o guiones',
                },
              })}
            />
            {errors.telefono ? (
              <p
                className="campo-error"
                id="registro-telefono-error"
                role="alert"
              >
                {errors.telefono.message}
              </p>
            ) : null}
          </div>

          {errors.root ? (
            <p className="alerta alerta-error" role="alert">
              {errors.root.message}
            </p>
          ) : null}

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creando cuenta…' : 'Crear cuenta'}
          </button>
        </form>

        <p className="auth-enlace">
          ¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link>
        </p>
      </section>
    </main>
  )
}
