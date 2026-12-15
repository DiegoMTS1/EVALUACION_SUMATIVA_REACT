import { useEffect, useState } from 'react'
import { obtenerAmigos, obtenerMiPerfil, obtenerSeguidores } from '../services/usuario'

function iniciales(usuario) {
  const inicialesUsuario = [usuario?.name, usuario?.lastName]
    .map((nombre) => nombre?.trim()?.[0])
    .filter(Boolean)
    .join('')
    .toUpperCase()
  return inicialesUsuario || 'U'
}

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
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-cft-carbon">
          Mi perfil
        </h1>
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
            aria-label="Resumen del perfil"
            className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-4">
                <span
                  aria-hidden="true"
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cft-naranja to-cft-coral text-lg font-bold text-white"
                >
                  {iniciales(perfil)}
                </span>
                <h2 className="truncate text-2xl font-bold tracking-tight text-cft-carbon">
                  {`${perfil.name ?? ''} ${perfil.lastName ?? ''}`.trim() ||
                    'Usuario'}
                </h2>
              </div>
              <dl className="flex items-center gap-8 sm:gap-10">
                {[
                  [
                    'Seguidores',
                    perfil.followersCount ?? perfil.followers?.length,
                  ],
                  [
                    'Siguiendo',
                    perfil.followingCount ?? perfil.following?.length,
                  ],
                ].map(([etiqueta, cantidad]) => (
                  <div
                    key={etiqueta}
                    className="flex flex-col-reverse text-center"
                  >
                    <dt className="text-sm text-neutral-500">{etiqueta}</dt>
                    <dd className="text-xl font-bold text-cft-carbon">
                      {typeof cantidad === 'number' ? cantidad : '—'}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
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
                    <span className="text-sm font-semibold text-neutral-500">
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
                          const nombreUsuario =
                            `${usuario.name ?? ''} ${
                              usuario.lastName ?? ''
                            }`.trim() || 'Usuario'
                          return (
                            <li
                              key={usuario.id ?? `${usuario.name}-${indice}`}
                              className="flex items-center gap-3 px-3 py-2.5"
                            >
                              <span
                                aria-hidden="true"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cft-naranja to-cft-coral text-xs font-bold text-white"
                              >
                                {iniciales(usuario)}
                              </span>
                              <span className="min-w-0 truncate text-sm font-medium text-cft-carbon">
                                {nombreUsuario}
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
