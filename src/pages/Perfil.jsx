import { useEffect, useState } from 'react'
import { obtenerAmigos, obtenerMiPerfil, obtenerSeguidores } from '../services/usuario'

function Perfil({ alExpirarSesion }) {
  const [perfil, setPerfil] = useState(null)
  const [estado, setEstado] = useState('cargando')
  const [intento, setIntento] = useState(0)
  const [listasSeguimiento, setListasSeguimiento] = useState({
    seguidores: { usuarios: [], cargando: true, error: '' },
    siguiendo: { usuarios: [], cargando: true, error: '' },
  })

  useEffect(() => {
    let vigente = true

    obtenerMiPerfil()
      .then((usuario) => {
        if (!vigente) return
        setPerfil(usuario)
        setEstado('listo')
      })
      .catch((error) => {
        if (!vigente) return
        if (error.status === 401) {
          alExpirarSesion?.()
          return
        }
        setEstado(error.message)
      })

    return () => {
      vigente = false
    }
  }, [alExpirarSesion, intento])

  useEffect(() => {
    if (!perfil) return
    let vigente = true

    async function cargarLista(clave, obtenerUsuarios) {
      try {
        const usuarios = await obtenerUsuarios()
        if (!vigente) return
        setListasSeguimiento((actuales) => ({
          ...actuales,
          [clave]: { usuarios, cargando: false, error: '' },
        }))
      } catch (error) {
        if (!vigente) return
        if (error.status === 401) {
          alExpirarSesion?.()
          return
        }
        setListasSeguimiento((actuales) => ({
          ...actuales,
          [clave]: { usuarios: [], cargando: false, error: error.message },
        }))
      }
    }

    cargarLista('seguidores', () => obtenerSeguidores(perfil.followers))
    cargarLista('siguiendo', obtenerAmigos)

    return () => {
      vigente = false
    }
  }, [alExpirarSesion, perfil])

  function reintentar() {
    setEstado('cargando')
    setIntento((actual) => actual + 1)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-sm font-semibold tracking-wide text-cft-naranja uppercase">
          Cuenta
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-cft-carbon">
          Mi perfil
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Consulta tus datos personales y actividad en la comunidad.
        </p>
      </header>

      {estado === 'cargando' ? (
        <p
          className="rounded-2xl border border-neutral-200 bg-white p-6 text-sm text-neutral-500"
          role="status"
        >
          Cargando tu perfil…
        </p>
      ) : estado !== 'listo' ? (
        <div
          className="rounded-2xl border border-red-200 bg-red-50 p-6"
          role="alert"
        >
          <p className="text-sm text-red-700">{estado}</p>
          <button
            type="button"
            onClick={reintentar}
            className="mt-4 rounded-full bg-cft-naranja px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-cft-coral"
          >
            Reintentar
          </button>
        </div>
      ) : (
        <>
          <section
            aria-labelledby="datos-personales"
            className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm"
          >
            <h2
              id="datos-personales"
              className="text-lg font-bold text-cft-carbon"
            >
              Datos personales
            </h2>
            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              {[
                ['Nombre', perfil.name],
                ['Apellido', perfil.lastName],
                ['RUT', perfil.rut],
                ['Correo electrónico', perfil.email],
              ].map(([etiqueta, valor]) => (
                <div key={etiqueta} className="min-w-0">
                  <dt className="text-sm text-neutral-500">{etiqueta}</dt>
                  <dd className="mt-1 break-words text-base font-medium text-cft-carbon">
                    {valor || 'No disponible'}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section
            aria-label="Actividad de seguimiento"
            className="grid gap-4 sm:grid-cols-2"
          >
            {[
              [
                'Seguidores',
                perfil.followersCount ?? perfil.followers?.length,
              ],
              [
                'Siguiendo',
                perfil.followingCount ?? perfil.following?.length,
              ],
            ].map(([etiqueta, lista]) => (
              <article
                key={etiqueta}
                className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm"
              >
                <p className="text-sm font-medium text-neutral-500">
                  {etiqueta}
                </p>
                <p className="mt-2 text-3xl font-bold text-cft-naranja">
                  {typeof lista === 'number' ? lista : '—'}
                </p>
              </article>
            ))}
          </section>

          <section
            aria-label="Seguidores y personas que sigues"
            className="grid gap-4 sm:grid-cols-2"
          >
            {[
              {
                clave: 'seguidores',
                titulo: 'Seguidores',
                vacio: 'Aún no tienes seguidores.',
                cantidad:
                  perfil.followersCount ?? perfil.followers?.length,
              },
              {
                clave: 'siguiendo',
                titulo: 'Siguiendo',
                vacio: 'Aún no sigues a nadie.',
                cantidad:
                  perfil.followingCount ?? perfil.following?.length,
              },
            ].map(({ clave, titulo, vacio, cantidad }) => {
              const lista = listasSeguimiento[clave]
              return (
                <article
                  key={clave}
                  aria-labelledby={`titulo-${clave}`}
                  className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm"
                >
                  <header className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
                    <h2
                      id={`titulo-${clave}`}
                      className="font-bold text-cft-carbon"
                    >
                      {titulo}
                    </h2>
                    <span className="rounded-full bg-cft-durazno/20 px-2.5 py-1 text-xs font-semibold text-cft-naranja">
                      {typeof cantidad === 'number'
                        ? cantidad
                        : lista.usuarios.length}
                    </span>
                  </header>

                  <div className="max-h-72 overflow-y-auto p-2">
                    {lista.cargando ? (
                      <p
                        role="status"
                        className="px-3 py-6 text-center text-sm text-neutral-500"
                      >
                        Cargando…
                      </p>
                    ) : lista.error ? (
                      <p
                        role="alert"
                        className="px-3 py-6 text-center text-sm text-red-600"
                      >
                        {lista.error}
                      </p>
                    ) : lista.usuarios.length === 0 ? (
                      <p className="px-3 py-6 text-center text-sm text-neutral-500">
                        {vacio}
                      </p>
                    ) : (
                      <ul className="divide-y divide-neutral-100">
                        {lista.usuarios.map((usuario, indice) => {
                          const iniciales = `${usuario.name?.[0] ?? ''}${
                            usuario.lastName?.[0] ?? ''
                          }`.toUpperCase()
                          return (
                            <li
                              key={usuario.id ?? `${usuario.name}-${indice}`}
                              className="flex items-center gap-3 px-3 py-2.5"
                            >
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cft-naranja to-cft-coral text-xs font-bold text-white">
                                {iniciales || '?'}
                              </span>
                              <span className="min-w-0 truncate text-sm font-medium text-cft-carbon">
                                {`${usuario.name ?? ''} ${
                                  usuario.lastName ?? ''
                                }`.trim() || 'Usuario'}
                              </span>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </div>
                </article>
              )
            })}
          </section>

        </>
      )}
    </div>
  )
}

export default Perfil
