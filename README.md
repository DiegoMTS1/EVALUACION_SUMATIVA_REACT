# MiCompañero

Frontend en React + Vite para la comunidad de la clase: registro de estudiantes y listado de compañeros. Consume una API REST externa.

## Funcionalidades

- **Inicio** (`/`): página de bienvenida.
- **Mi perfil** (`/#/perfil`): se abre desde el menú del nombre/avatar, arriba a la derecha. Permite consultar nombre, apellido, RUT, correo, contadores y listas de seguidores y seguidos.
- **Seguridad y privacidad** (`/#/seguridad`): en el menú del nombre/avatar. Permite actualizar nombre, apellido y RUT (no el correo) y cambiar la contraseña verificando la actual.
- **Notificaciones**: campana en la barra superior con avisos en tiempo real e historial, incluyendo quién comentó o reaccionó y en qué publicación. Requiere que el backend soporte las rutas `/notifications` y emita eventos `notification:new`.
- **Mis compañeros** (`/#/mis-companeros`): lista los usuarios registrados (`GET /users`) con buscador por nombre, email o RUT.
- **Registrarme** (`/#/registrarme`): formulario de registro (`POST /auth/register`); al registrarse guarda `token` y `user` en `localStorage`.

## Instalación

```bash
git clone https://github.com/cayocft/mi-clase-react.git
cd mi-clase-react
npm install
```

## Variables de entorno

Opcionalmente, crea un archivo `.env` en la raíz para sobrescribir la URL de la API. Si no se define, se usa el backend del proyecto:

```env
VITE_API_URL=https://backend-react-fcsl.onrender.com/api-backend
```

## Ejecución

```bash
npm run dev       # desarrollo → http://localhost:5173/
npm run build     # build de producción → dist/
npm run preview   # previsualizar el build
npm run deploy    # publicar en GitHub Pages
```

Deploy: https://cayocft.github.io/mi-clase-react/

## Stack

React 19 · React Router (HashRouter) · Tailwind CSS 4 · Vite 8
