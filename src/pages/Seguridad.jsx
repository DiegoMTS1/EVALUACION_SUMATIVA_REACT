import { useEffect, useState } from 'react'
import { actualizarMiPerfil, cambiarMiContrasena, obtenerMiPerfil } from '../services/usuario'

const camposEditables = [
  { campo: 'name', etiqueta: 'Nombre', autocomplete: 'given-name' },
  { campo: 'lastName', etiqueta: 'Apellido', autocomplete: 'family-name' },
  { campo: 'rut', etiqueta: 'RUT', autocomplete: 'off' },
]

const inputClass =
  'w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-cft-carbon outline-none transition-colors focus:border-cft-naranja focus:ring-2 focus:ring-cft-naranja/20 disabled:opacity-60'

function Seguridad({ alExpirarSesion, alActualizarPerfil }) {
  const [perfil, setPerfil] = useState(null)
  const [estadoPerfil, setEstadoPerfil] = useState('cargando')
  const [intento, setIntento] = useState(0)
  const [cambios, setCambios] = useState({ name: '', lastName: '', rut: '' })
  const [guardandoPerfil, setGuardandoPerfil] = useState(false)
  const [errorPerfil, setErrorPerfil] = useState('')
  const [mensajePerfil, setMensajePerfil] = useState('')
  const [contrasenaActual, setContrasenaActual] = useState('')
  const [nuevaContrasena, setNuevaContrasena] = useState('')
  const [confirmacionContrasena, setConfirmacionContrasena] = useState('')
  const [cambiandoContrasena, setCambiandoContrasena] = useState(false)
  const [errorContrasena, setErrorContrasena] = useState('')
  const [mensajeContrasena, setMensajeContrasena] = useState('')

  useEffect(() => {
    let vigente = true

    obtenerMiPerfil()
      .then((usuario) => {
        if (!vigente) return
        setPerfil(usuario)
        setCambios({
          name: usuario.name || '',
          lastName: usuario.lastName || '',
          rut: usuario.rut || '',
        })
        setEstadoPerfil('listo')
      })
      .catch((error) => {
        if (!vigente) return
        if (error.status === 401) {
          alExpirarSesion?.()
          return
        }
        setEstadoPerfil(error.message)
      })

    return () => {
      vigente = false
    }
  }, [alExpirarSesion, intento])

  function reintentarPerfil() {
    setEstadoPerfil('cargando')
    setIntento((actual) => actual + 1)
  }

  async function guardarPerfil(evento) {
    evento.preventDefault()
    setGuardandoPerfil(true)
    setErrorPerfil('')
    setMensajePerfil('')

    const datos = {
      name: cambios.name.trim(),
      lastName: cambios.lastName.trim(),
      rut: cambios.rut.trim(),
    }

    try {
      const usuarioActualizado = await actualizarMiPerfil(datos)
      setPerfil((actual) => ({ ...actual, ...usuarioActualizado }))
      setCambios((actual) => ({ ...actual, ...usuarioActualizado }))
      alActualizarPerfil?.(usuarioActualizado)
      setMensajePerfil('Tus datos se actualizaron correctamente.')
    } catch (error) {
      if (error.status === 401) {
        alExpirarSesion?.()
        return
      }
      setErrorPerfil(error.message)
    } finally {
      setGuardandoPerfil(false)
    }
  }

  async function guardarContrasena(evento) {
    evento.preventDefault()
    setErrorContrasena('')
    setMensajeContrasena('')

    if (nuevaContrasena !== confirmacionContrasena) {
      setErrorContrasena('La nueva contraseña y su confirmación no coinciden.')
      return
    }

    setCambiandoContrasena(true)
    try {
      await cambiarMiContrasena({
        currentPassword: contrasenaActual,
        newPassword: nuevaContrasena,
      })
      setContrasenaActual('')
      setNuevaContrasena('')
      setConfirmacionContrasena('')
      setMensajeContrasena('Tu contraseña se actualizó correctamente.')
    } catch (error) {
      setErrorContrasena(error.message)
    } finally {
      setCambiandoContrasena(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-sm font-semibold tracking-wide text-cft-naranja uppercase">
          Cuenta
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-cft-carbon">
          Seguridad y privacidad
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Administra tus datos personales y protege el acceso a tu cuenta.
        </p>
      </header>

      {estadoPerfil === 'cargando' ? (
        <p
          className="rounded-2xl border border-neutral-200 bg-white p-6 text-sm text-neutral-500"
          role="status"
        >
          Cargando tus datos…
        </p>
      ) : estadoPerfil !== 'listo' ? (
        <div
          className="rounded-2xl border border-red-200 bg-red-50 p-6"
          role="alert"
        >
          <p className="text-sm text-red-700">{estadoPerfil}</p>
          <button
            type="button"
            onClick={reintentarPerfil}
            className="mt-4 rounded-full bg-cft-naranja px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-cft-coral"
          >
            Reintentar
          </button>
        </div>
      ) : (
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-cft-carbon">
            Datos personales
          </h2>
          <p className="mt-1 text-sm text-neutral-500">
            Actualiza tu nombre, apellido o RUT. El correo no se puede cambiar.
          </p>

          <form onSubmit={guardarPerfil} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {camposEditables.map(({ campo, etiqueta, autocomplete }) => (
                <div key={campo}>
                  <label
                    htmlFor={`perfil-${campo}`}
                    className="mb-1.5 block text-sm font-medium text-neutral-700"
                  >
                    {etiqueta}
                  </label>
                  <input
                    id={`perfil-${campo}`}
                    name={campo}
                    type="text"
                    autoComplete={autocomplete}
                    value={cambios[campo]}
                    onChange={(evento) =>
                      setCambios((actual) => ({
                        ...actual,
                        [campo]: evento.target.value,
                      }))
                    }
                    minLength={2}
                    required
                    disabled={guardandoPerfil}
                    className={inputClass}
                  />
                </div>
              ))}
            </div>

            <div>
              <label
                htmlFor="perfil-email"
                className="mb-1.5 block text-sm font-medium text-neutral-700"
              >
                Correo electrónico
              </label>
              <input
                id="perfil-email"
                type="email"
                value={perfil.email || ''}
                readOnly
                className={`${inputClass} cursor-not-allowed bg-neutral-100`}
              />
              <p className="mt-1 text-xs text-neutral-500">
                El correo asociado a tu cuenta no es editable.
              </p>
            </div>

            {errorPerfil && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {errorPerfil}
              </p>
            )}
            {mensajePerfil && (
              <p
                role="status"
                className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
              >
                {mensajePerfil}
              </p>
            )}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={guardandoPerfil}
                className="rounded-full bg-cft-naranja px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cft-coral disabled:cursor-wait disabled:opacity-60"
              >
                {guardandoPerfil ? 'Guardando…' : 'Guardar datos'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="rounded-2xl border border-cft-coral/50 bg-cft-durazno/10 p-6">
        <h2 className="text-lg font-bold text-cft-carbon">
          Cambiar contraseña
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600">
          Confirma tu contraseña actual y elige una nueva de al menos 6
          caracteres.
        </p>
        <form onSubmit={guardarContrasena} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="contrasena-actual"
              className="mb-1.5 block text-sm font-medium text-neutral-700"
            >
              Contraseña actual
            </label>
            <input
              id="contrasena-actual"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              value={contrasenaActual}
              onChange={(evento) => setContrasenaActual(evento.target.value)}
              required
              disabled={cambiandoContrasena}
              className={inputClass}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="contrasena-nueva"
                className="mb-1.5 block text-sm font-medium text-neutral-700"
              >
                Nueva contraseña
              </label>
              <input
                id="contrasena-nueva"
                name="newPassword"
                type="password"
                autoComplete="new-password"
                value={nuevaContrasena}
                onChange={(evento) => setNuevaContrasena(evento.target.value)}
                minLength={6}
                required
                disabled={cambiandoContrasena}
                className={inputClass}
              />
            </div>
            <div>
              <label
                htmlFor="contrasena-confirmacion"
                className="mb-1.5 block text-sm font-medium text-neutral-700"
              >
                Confirmar nueva contraseña
              </label>
              <input
                id="contrasena-confirmacion"
                name="confirmNewPassword"
                type="password"
                autoComplete="new-password"
                value={confirmacionContrasena}
                onChange={(evento) =>
                  setConfirmacionContrasena(evento.target.value)
                }
                minLength={6}
                required
                disabled={cambiandoContrasena}
                className={inputClass}
              />
            </div>
          </div>

          {errorContrasena && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {errorContrasena}
            </p>
          )}
          {mensajeContrasena && (
            <p
              role="status"
              className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
            >
              {mensajeContrasena}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={cambiandoContrasena}
              className="rounded-full bg-cft-naranja px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cft-coral disabled:cursor-wait disabled:opacity-60"
            >
              {cambiandoContrasena
                ? 'Actualizando…'
                : 'Cambiar contraseña'}
            </button>
          </div>
        </form>
        <p className="mt-5 border-t border-cft-coral/30 pt-4 text-sm leading-relaxed text-neutral-600">
          Tu contraseña nunca se muestra en el perfil. Cierra sesión al terminar
          si compartes este dispositivo.
        </p>
      </section>
    </div>
  )
}

export default Seguridad
