import { apiFetch } from './api'

export async function obtenerNotificaciones({ limit = 20, cursor } = {}) {
  const parametros = new URLSearchParams({ limit: String(Math.min(limit, 50)) })
  if (cursor) parametros.set('cursor', cursor)

  return apiFetch(
    `/notifications?${parametros}`,
    {},
    'No se pudieron cargar las notificaciones',
  )
}

export async function obtenerConteoNoLeidas() {
  return apiFetch(
    '/notifications/unread-count',
    {},
    'No se pudo obtener el conteo de notificaciones',
  )
}

export async function marcarNotificacionLeida(notificacionId) {
  return apiFetch(
    `/notifications/${encodeURIComponent(notificacionId)}/read`,
    { method: 'PUT' },
    'No se pudo marcar la notificación como leída',
  )
}

export async function marcarTodasLeidas() {
  return apiFetch(
    '/notifications/read-all',
    { method: 'PUT' },
    'No se pudieron marcar las notificaciones como leídas',
  )
}
