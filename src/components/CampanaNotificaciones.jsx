import { useCallback, useEffect, useRef, useState } from 'react'
import {
  marcarNotificacionLeida,
  marcarTodasLeidas,
  obtenerConteoNoLeidas,
  obtenerNotificaciones,
} from '../services/notificacion'
import {
  suscribirseNotificaciones,
  suscribirseReconexion,
} from '../services/stream'

function nombreActor(actor) {
  return `${actor?.name ?? ''} ${actor?.lastName ?? ''}`.trim() || 'Alguien'
}

function textoNotificacion(notificacion) {
  const mensaje =
    typeof notificacion.message === 'string' ? notificacion.message.trim() : ''
  if (mensaje) return mensaje

  const reaccion = {
    like: '👍',
    love: '❤️',
    haha: '😂',
    wow: '😮',
    sad: '😢',
    angry: '😡',
  }[notificacion.reaction] ?? notificacion.reaction
  const publicacion = notificacion.post?.title
    ? `“${notificacion.post.title}”`
    : 'una publicación'
  const comentario = notificacion.comment?.content
    ? `“${notificacion.comment.content}”`
    : 'un comentario'
  const muro = notificacion.post?.wall?.name
    ? ` en el muro “${notificacion.post.wall.name}”`
    : ''
  const conReaccion = reaccion ? `${reaccion} ` : ''

  switch (notificacion.type) {
    case 'post:new':
    case 'post:on-wall':
      return `publicó ${publicacion}${muro}`
    case 'comment:on-post':
      return `comentó en tu publicación ${publicacion}${muro}`
    case 'reaction:on-post':
      return `reaccionó con ${conReaccion}a tu publicación ${publicacion}${muro}`
    case 'reaction:on-comment':
      return `reaccionó con ${conReaccion}a tu comentario ${comentario}`
    case 'follow':
      return 'empezó a seguirte'
    default:
      return 'realizó una actividad en tu cuenta'
  }
}

function fechaNotificacion(valor) {
  if (!valor) return ''
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return ''
  return fecha.toLocaleString('es-CL', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

function CampanaNotificaciones({ alExpirarSesion }) {
  const [abierta, setAbierta] = useState(false)
  const [notificaciones, setNotificaciones] = useState([])
  const [noLeidas, setNoLeidas] = useState(0)
  const [cargando, setCargando] = useState(false)
  const [cursorSiguiente, setCursorSiguiente] = useState(null)
  const [cargandoMas, setCargandoMas] = useState(false)
  const [error, setError] = useState('')
  const [actualizandoId, setActualizandoId] = useState(null)
  const [marcandoTodas, setMarcandoTodas] = useState(false)
  const contenedorRef = useRef(null)
  const idsNotificacionesRef = useRef(new Set())

  const cargarConteo = useCallback(async () => {
    try {
      const datos = await obtenerConteoNoLeidas()
      setNoLeidas(datos.unreadCount ?? 0)
      setError('')
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setError(e.message)
    }
  }, [alExpirarSesion])

  const cargarNotificaciones = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const datos = await obtenerNotificaciones()
      const lista = Array.isArray(datos.notifications)
        ? datos.notifications
        : []
      idsNotificacionesRef.current = new Set(
        lista.map((notificacion) => notificacion.id).filter(Boolean),
      )
      setNotificaciones(lista)
      setNoLeidas(
        datos.unreadCount ??
          lista.filter((notificacion) => !notificacion.read).length,
      )
      setCursorSiguiente(datos.nextCursor ?? null)
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setError(e.message)
    } finally {
      setCargando(false)
    }
  }, [alExpirarSesion])

  async function cargarMas() {
    if (!cursorSiguiente || cargandoMas) return
    setCargandoMas(true)
    setError('')
    try {
      const datos = await obtenerNotificaciones({ cursor: cursorSiguiente })
      const lista = Array.isArray(datos.notifications)
        ? datos.notifications
        : []
      for (const notificacion of lista) {
        if (notificacion.id) idsNotificacionesRef.current.add(notificacion.id)
      }
      setNotificaciones((actuales) => {
        const idsActuales = new Set(actuales.map((notificacion) => notificacion.id))
        return [
          ...actuales,
          ...lista.filter((notificacion) => !idsActuales.has(notificacion.id)),
        ]
      })
      setNoLeidas(datos.unreadCount ?? noLeidas)
      setCursorSiguiente(datos.nextCursor ?? null)
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setError(e.message)
    } finally {
      setCargandoMas(false)
    }
  }

  useEffect(() => {
    const cargarConteoInicial = setTimeout(cargarConteo, 0)

    const quitarNotificacion = suscribirseNotificaciones((notificacion) => {
      if (!notificacion) return
      if (
        notificacion.id &&
        idsNotificacionesRef.current.has(notificacion.id)
      ) {
        return
      }
      if (notificacion.id) {
        idsNotificacionesRef.current.add(notificacion.id)
      }
      setNotificaciones((actuales) => [notificacion, ...actuales].slice(0, 20))
      if (!notificacion.read) {
        setNoLeidas((actual) => actual + 1)
      }
      setError('')
    })

    const quitarReconexion = suscribirseReconexion(() => {
      cargarConteo()
      if (abierta) cargarNotificaciones()
    })

    return () => {
      clearTimeout(cargarConteoInicial)
      quitarNotificacion()
      quitarReconexion()
    }
  }, [abierta, cargarConteo, cargarNotificaciones])

  useEffect(() => {
    if (!abierta) return

    function cerrarAlHacerClickFuera(evento) {
      if (!contenedorRef.current?.contains(evento.target)) {
        setAbierta(false)
      }
    }

    function cerrarConEscape(evento) {
      if (evento.key === 'Escape') setAbierta(false)
    }

    document.addEventListener('pointerdown', cerrarAlHacerClickFuera)
    document.addEventListener('keydown', cerrarConEscape)
    return () => {
      document.removeEventListener('pointerdown', cerrarAlHacerClickFuera)
      document.removeEventListener('keydown', cerrarConEscape)
    }
  }, [abierta])

  function alternarPanel() {
    const abrir = !abierta
    setAbierta(abrir)
    if (abrir) cargarNotificaciones()
  }

  async function marcarLeida(notificacion) {
    if (notificacion.read || actualizandoId) return
    setActualizandoId(notificacion.id)
    setError('')
    try {
      const datos = await marcarNotificacionLeida(notificacion.id)
      const actualizada = datos.notification ?? {
        ...notificacion,
        read: true,
      }
      setNotificaciones((actuales) =>
        actuales.map((actual) =>
          actual.id === notificacion.id ? actualizada : actual,
        ),
      )
      setNoLeidas((actual) => Math.max(0, actual - 1))
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setError(e.message)
    } finally {
      setActualizandoId(null)
    }
  }

  async function marcarTodas() {
    if (marcandoTodas || noLeidas === 0) return
    setMarcandoTodas(true)
    setError('')
    try {
      await marcarTodasLeidas()
      setNotificaciones((actuales) =>
        actuales.map((notificacion) => ({ ...notificacion, read: true })),
      )
      setNoLeidas(0)
    } catch (e) {
      if (e.status === 401) {
        alExpirarSesion?.()
        return
      }
      setError(e.message)
    } finally {
      setMarcandoTodas(false)
    }
  }

  return (
    <div ref={contenedorRef} className="relative">
      <button
        type="button"
        onClick={alternarPanel}
        aria-label={
          noLeidas > 0
            ? `Notificaciones, ${noLeidas} sin leer`
            : 'Notificaciones'
        }
        aria-expanded={abierta}
        aria-controls="panel-notificaciones"
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-cft-carbon focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cft-naranja"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.8}
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9a6 6 0 0 0-12 0v.75a8.967 8.967 0 0 1-2.31 6.022 23.848 23.848 0 0 0 5.454 1.31m5.713 0a24.255 24.255 0 0 1-5.713 0m5.713 0a3 3 0 1 1-5.713 0"
          />
        </svg>
        {noLeidas > 0 && (
          <span className="absolute top-0 right-0 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white">
            {noLeidas > 99 ? '99+' : noLeidas}
          </span>
        )}
      </button>

      <section
        id="panel-notificaciones"
        aria-label="Notificaciones"
        hidden={!abierta}
        className="absolute top-full right-0 z-50 mt-2 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl"
      >
        <header className="flex items-center justify-between gap-3 border-b border-neutral-100 px-4 py-3">
          <div>
            <h2 className="font-bold text-cft-carbon">Notificaciones</h2>
            <p className="text-xs text-neutral-500">
              {noLeidas} sin leer
            </p>
          </div>
          <button
            type="button"
            onClick={marcarTodas}
            disabled={marcandoTodas || noLeidas === 0}
            className="text-xs font-semibold text-cft-naranja transition-colors hover:text-cft-coral disabled:cursor-not-allowed disabled:text-neutral-400"
          >
            {marcandoTodas ? 'Actualizando…' : 'Marcar todas leídas'}
          </button>
        </header>

        {error && (
          <div className="border-b border-red-100 bg-red-50 px-4 py-3">
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
            <button
              type="button"
              onClick={cargarNotificaciones}
              className="mt-2 text-xs font-semibold text-red-700 underline"
            >
              Reintentar
            </button>
          </div>
        )}

        <div className="max-h-[min(70vh,28rem)] overflow-y-auto">
          {cargando ? (
            <p role="status" className="px-4 py-8 text-center text-sm text-neutral-500">
              Cargando notificaciones…
            </p>
          ) : notificaciones.length === 0 && !error ? (
            <p className="px-4 py-8 text-center text-sm text-neutral-500">
              Aún no tienes notificaciones.
            </p>
          ) : notificaciones.length > 0 ? (
            <ul className="divide-y divide-neutral-100">
              {notificaciones.map((notificacion, indice) => (
                <li key={notificacion.id ?? `${notificacion.type}-${indice}`}>
                  <button
                    type="button"
                    onClick={() => marcarLeida(notificacion)}
                    disabled={actualizandoId === notificacion.id}
                    className={`w-full px-4 py-3 text-left transition-colors hover:bg-neutral-50 disabled:cursor-wait ${
                      notificacion.read ? 'bg-white' : 'bg-cft-durazno/10'
                    }`}
                  >
                    <span className="flex items-start gap-3">
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          notificacion.read
                            ? 'bg-neutral-300'
                            : 'bg-cft-naranja'
                        }`}
                      >
                        <span className="sr-only">
                          {notificacion.read ? 'Leída' : 'Sin leer'}
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm leading-relaxed text-neutral-700">
                          <strong className="font-semibold text-cft-carbon">
                            {nombreActor(notificacion.actor)}
                          </strong>{' '}
                          {textoNotificacion(notificacion)}
                        </span>
                        {notificacion.comment?.content && (
                          <span className="mt-1 block truncate text-xs italic text-neutral-500">
                            “{notificacion.comment.content}”
                          </span>
                        )}
                        <time className="mt-1 block text-xs text-neutral-400">
                          {fechaNotificacion(notificacion.createdAt)}
                        </time>
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {!cargando && !error && cursorSiguiente && (
            <button
              type="button"
              onClick={cargarMas}
              disabled={cargandoMas}
              className="w-full border-t border-neutral-100 px-4 py-3 text-center text-sm font-semibold text-cft-naranja transition-colors hover:bg-neutral-50 disabled:cursor-wait disabled:opacity-60"
            >
              {cargandoMas ? 'Cargando…' : 'Ver notificaciones anteriores'}
            </button>
          )}
        </div>
      </section>
    </div>
  )
}

export default CampanaNotificaciones
