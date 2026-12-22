# Cambios de contrato REST — US-10 (Impacto en `frontend-app`)

Este documento detalla los cambios introducidos en **US-10** que deberán contemplarse al adaptar los servicios HTTP del frontend Angular (`frontend-app`).

## 1. Migración de rutas a `/api/*`

Se eliminaron las rutas legacy sin prefijo `/api`. El endpoint `GET /health` se conserva en la raíz (`200 { "status": "ok" }`).

| Recurso | Ruta anterior | Ruta actual |
| :--- | :--- | :--- |
| Categorías | `/news/category` | `/api/categories` |
| Editoriales | `/editorial` | `/api/editorials` |
| Noticias | `/news` | `/api/news` |
| Usuarios | `/users` | `/api/users` |
| Healthcheck | `/health` | `/health` *(sin cambios)* |

## 2. Estandarización de respuestas JSON exitosas (`{ message, data }`)

Todas las respuestas exitosas (2xx) devuelven ahora `{ message, data }`, y las consultas de colecciones garantizan que `data` sea siempre un array:

| Endpoint | Clave anterior | Formato actual |
| :--- | :--- | :--- |
| `GET /api/categories` | `{ message, categories }` | `200 { message, data: [...] }` |
| `GET /api/editorials` | `{ message, editoriales }` | `200 { message, data: [...] }` |
| `GET /api/news` | `{ message, news }` | `200 { message, data: [...] }` |
| `GET /api/users` | `{ message, data }` | `200 { message, data: [...] }` |
| `GET /api/*/:id` | `{ message, data }` | `200 { message, data: { ... } }` |
| `POST /api/*` | `{ message, data }` | `201 { message, data: { ... } }` |
| `PUT /api/*/:id` | `{ message, data }` | `200 { message, data: { ... } }` |
| `DELETE /api/*/:id` | `{ message }` | `200 { message, data: null }` |

> **Impacto en Angular:** los servicios que accedían a `res.categories`, `res.editoriales` o `res.news` deben actualizarse para leer `res.data`.

## 3. Estandarización de errores HTTP (`{ message, errors? }`)

| Código | Causa | Formato de respuesta |
| :--- | :--- | :--- |
| `400` | `:id` con formato ObjectId inválido, body inválido según Zod o JSON malformado | `{ message, errors?: [{ path, message }] }` |
| `404` | Recurso, entidad relacionada o ruta inexistente (incluye `GET /api/users/:id`, que antes devolvía `500`) | `{ message }` |
| `409` | Violación de unicidad (`name`, `nombreFantasia`, `titulo` o error `11000` de MongoDB) | `{ message }` |
| `500` | Error interno inesperado (sin exponer stack traces) | `{ message: "Internal server error" }` |
| `501` | `PUT /api/users/:id` (pendiente de implementación en US-11) | `{ message: "Not implemented" }` |

## 4. Validación estricta de entradas con Zod

- Campos desconocidos se filtran automáticamente (reemplazando `sanitizeUserInput`).
- Campos requeridos no pueden enviarse vacíos ni omitirse en `POST`.
- `PUT /:id` requiere al menos un campo válido en el body (`{}` devuelve `400`).
- En `POST/PUT /api/news`, `category` y `editorial` aceptan un ObjectId válido (24 hex) o pueden omitirse. Enviar `null` o un string vacío `""` devuelve `400`. Desvincular relaciones queda fuera de alcance de US-10.
- En `POST /api/users`, `Mail` debe tener formato de email válido.
