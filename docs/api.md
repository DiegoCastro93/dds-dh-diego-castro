# Referencia de la API REST

API JSON del sistema de gestión de hoteles. La consume el frontend (`frontend/src/api/`), pero se puede usar desde cualquier cliente HTTP.

- **URL base (local, DDEV):** `https://decameron-api.ddev.site/api/v1`
- **URL base (producción, Laravel Cloud):** `https://dds-dh-diego-castro-production-3xfhfn.laravel.cloud/api/v1` (ver [Despliegue](../README.md#despliegue))
- **Formato:** JSON. En `POST`, `PUT` y `PATCH` se envía `Content-Type: application/json`.
- **Autenticación:** ninguna (no se requiere).
- **Idioma:** los mensajes de error vienen en español.

Los ejemplos de este documento son respuestas reales de la API en el entorno local; los `id` y las fechas pueden cambiar en tu instalación. Para probarlos desde una terminal:

```bash
API=https://decameron-api.ddev.site/api/v1
# o, contra producción:
# API=https://dds-dh-diego-castro-production-3xfhfn.laravel.cloud/api/v1
```

> Si `curl` se queja del certificado, corre una vez `mkcert -install` (ver el [README](../README.md#problemas-comunes)) o agrega `-k` a los comandos.

## Resumen

| Método | Ruta | Descripción | Respuesta |
|---|---|---|---|
| GET | [`/cities`](#get-cities) | Catálogo de ciudades | 200 |
| GET | [`/room-types`](#get-room-types) | Tipos de habitación con sus acomodaciones permitidas | 200 |
| GET | [`/accommodations`](#get-accommodations) | Catálogo de acomodaciones | 200 |
| GET | [`/hotels`](#get-hotels) | Lista paginada, con búsqueda por nombre | 200 |
| POST | [`/hotels`](#post-hotels) | Crea un hotel | 201 · 422 |
| GET | [`/hotels/{hotel}`](#get-hotelshotel) | Detalle con habitaciones y total configurado | 200 · 404 |
| PUT | [`/hotels/{hotel}`](#put-hotelshotel) | Edita un hotel | 200 · 404 · 422 |
| DELETE | [`/hotels/{hotel}`](#delete-hotelshotel) | Elimina un hotel y sus habitaciones | 204 · 404 |
| GET | [`/hotels/{hotel}/rooms`](#get-hotelshotelrooms) | Habitaciones del hotel | 200 · 404 |
| POST | [`/hotels/{hotel}/rooms`](#post-hotelshotelrooms) | Agrega habitaciones | 201 · 404 · 422 |
| PUT | [`/hotels/{hotel}/rooms/{room}`](#put-hotelshotelroomsroom) | Edita un registro de habitaciones | 200 · 404 · 422 |
| DELETE | [`/hotels/{hotel}/rooms/{room}`](#delete-hotelshotelroomsroom) | Elimina un registro de habitaciones | 204 · 404 |

Los catálogos son de solo lectura: se cargan con seeders y no tienen endpoints para crear, editar ni borrar.

## Convenciones

### Códigos HTTP

| Código | Cuándo |
|---|---|
| 200 OK | Lectura o edición correcta. |
| 201 Created | Hotel o habitaciones creados. |
| 204 No Content | Eliminación correcta (sin cuerpo). |
| 404 Not Found | El hotel no existe, o el registro de habitaciones no pertenece a ese hotel. |
| 422 Unprocessable Content | Los datos no cumplen una validación o una regla de negocio. |

### Errores

Los errores usan la forma estándar de Laravel. Un **422** trae `message` (el primer error y cuántos más hay) y `errors`, con la lista de mensajes de cada campo:

```json
{
  "message": "Ya existe un hotel con ese nombre. (y 2 errores más)",
  "errors": {
    "name": [
      "Ya existe un hotel con ese nombre."
    ],
    "nit": [
      "El NIT debe tener entre 5 y 10 dígitos, un guion y un dígito de verificación (ej. 12345678-9)."
    ],
    "max_rooms": [
      "El campo número máximo de habitaciones debe ser al menos 1."
    ]
  }
}
```

Un **404** trae solo `message`:

```json
{
  "message": "Recurso no encontrado."
}
```

Toda ruta bajo `/api` responde JSON, aunque la petición no incluya `Accept: application/json`; nunca redirige a una página HTML.

### Paginación

`GET /hotels` usa la paginación estándar de Laravel: los resultados van en `data`, los enlaces a otras páginas en `links` y los totales en `meta` (`current_page`, `last_page`, `per_page`, `total`, …). Ver el [ejemplo](#get-hotels).

### CORS

Solo se aceptan peticiones del navegador desde los orígenes de la variable `FRONTEND_URL` del backend (varios, separados por coma; en local, `http://localhost:5173`). Métodos permitidos: `GET`, `POST`, `PUT`, `PATCH`, `DELETE` y `OPTIONS`. No se usan cookies ni credenciales.

## Catálogos

### `GET /cities`

Ciudades ordenadas alfabéticamente (31 en los seeders, incluidos los destinos Decameron: Cartagena, San Andrés, Santa Marta, Barú y Quimbaya).

```bash
curl "$API/cities"
```

`200 OK` (se muestran las 3 primeras):

```json
{
  "data": [
    {
      "id": 1,
      "name": "Armenia"
    },
    {
      "id": 2,
      "name": "Barranquilla"
    },
    {
      "id": 3,
      "name": "Barú"
    }
  ]
}
```

### `GET /room-types`

Tipos de habitación con las acomodaciones que admite cada uno. El frontend usa esta respuesta para filtrar el select de acomodación.

```bash
curl "$API/room-types"
```

`200 OK`:

```json
{
  "data": [
    {
      "id": 1,
      "code": "STANDARD",
      "name": "Estándar",
      "accommodations": [
        {
          "id": 1,
          "code": "SINGLE",
          "name": "Sencilla"
        },
        {
          "id": 2,
          "code": "DOUBLE",
          "name": "Doble"
        }
      ]
    },
    {
      "id": 2,
      "code": "JUNIOR",
      "name": "Junior",
      "accommodations": [
        {
          "id": 3,
          "code": "TRIPLE",
          "name": "Triple"
        },
        {
          "id": 4,
          "code": "QUADRUPLE",
          "name": "Cuádruple"
        }
      ]
    },
    {
      "id": 3,
      "code": "SUITE",
      "name": "Suite",
      "accommodations": [
        {
          "id": 1,
          "code": "SINGLE",
          "name": "Sencilla"
        },
        {
          "id": 2,
          "code": "DOUBLE",
          "name": "Doble"
        },
        {
          "id": 3,
          "code": "TRIPLE",
          "name": "Triple"
        }
      ]
    }
  ]
}
```

### `GET /accommodations`

```bash
curl "$API/accommodations"
```

`200 OK`:

```json
{
  "data": [
    {
      "id": 1,
      "code": "SINGLE",
      "name": "Sencilla"
    },
    {
      "id": 2,
      "code": "DOUBLE",
      "name": "Doble"
    },
    {
      "id": 3,
      "code": "TRIPLE",
      "name": "Triple"
    },
    {
      "id": 4,
      "code": "QUADRUPLE",
      "name": "Cuádruple"
    }
  ]
}
```

## Hoteles

Campos de un hotel en las respuestas:

| Campo | Descripción |
|---|---|
| `id`, `name`, `address`, `nit`, `max_rooms` | Datos del hotel. |
| `rooms_configured` | Suma de las cantidades de habitaciones configuradas. |
| `rooms_available` | `max_rooms - rooms_configured`. |
| `city` | `{ id, name }`. |
| `rooms` | Solo en el detalle, al crear y al editar: lista de registros de habitaciones. |
| `created_at`, `updated_at` | Fechas en ISO 8601 (UTC). |

### `GET /hotels`

Lista de hoteles ordenada por nombre.

| Parámetro (query) | Tipo | Descripción |
|---|---|---|
| `search` | texto, hasta 150 | Filtra por nombre, sin distinguir mayúsculas. `%` y `_` se buscan literalmente. |
| `per_page` | entero 1–50 | Resultados por página. Por defecto 10. |
| `page` | entero ≥ 1 | Página. Por defecto 1. |

```bash
curl "$API/hotels?search=decameron&per_page=10"
```

`200 OK`:

```json
{
  "data": [
    {
      "id": 1,
      "name": "DECAMERON CARTAGENA",
      "address": "CALLE 23 58-25",
      "nit": "12345678-9",
      "max_rooms": 42,
      "rooms_configured": 42,
      "rooms_available": 0,
      "city": {
        "id": 7,
        "name": "Cartagena"
      },
      "created_at": "2026-12-18T00:05:41+00:00",
      "updated_at": "2026-12-18T00:05:41+00:00"
    }
  ],
  "links": {
    "first": "https://decameron-api.ddev.site/api/v1/hotels?search=decameron&per_page=10&page=1",
    "last": "https://decameron-api.ddev.site/api/v1/hotels?search=decameron&per_page=10&page=1",
    "prev": null,
    "next": null
  },
  "meta": {
    "current_page": 1,
    "from": 1,
    "last_page": 1,
    "links": [
      {
        "url": null,
        "label": "&laquo; Anterior",
        "page": null,
        "active": false
      },
      {
        "url": "https://decameron-api.ddev.site/api/v1/hotels?search=decameron&per_page=10&page=1",
        "label": "1",
        "page": 1,
        "active": true
      },
      {
        "url": null,
        "label": "Siguiente &raquo;",
        "page": null,
        "active": false
      }
    ],
    "path": "https://decameron-api.ddev.site/api/v1/hotels",
    "per_page": 10,
    "to": 1,
    "total": 1
  }
}
```

### `POST /hotels`

| Campo | Reglas |
|---|---|
| `name` | Obligatorio, hasta 150 caracteres. Único sin distinguir mayúsculas. Antes de validar y guardar se recortan los espacios de los extremos y se colapsan los repetidos. |
| `address` | Obligatorio, hasta 255 caracteres. |
| `city_id` | Obligatorio. Id de una ciudad de [`/cities`](#get-cities). |
| `nit` | Obligatorio y único. Formato `^\d{5,10}-\d$` (de 5 a 10 dígitos, guion y un dígito). No se comprueba el dígito de verificación. |
| `max_rooms` | Obligatorio, entero de 1 a 10.000. |

```bash
curl -X POST "$API/hotels" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Decameron San Andrés","address":"Avenida Colombia 1B-115","city_id":24,"nit":"900765432-1","max_rooms":20}'
```

`201 Created`:

```json
{
  "data": {
    "id": 6,
    "name": "Decameron San Andrés",
    "address": "Avenida Colombia 1B-115",
    "nit": "900765432-1",
    "max_rooms": 20,
    "rooms_configured": 0,
    "rooms_available": 20,
    "city": {
      "id": 24,
      "name": "San Andrés"
    },
    "rooms": [],
    "created_at": "2026-12-18T02:20:57+00:00",
    "updated_at": "2026-12-18T02:20:57+00:00"
  }
}
```

`422` con un nombre que solo cambia en mayúsculas y espacios respecto a uno existente, un NIT mal formado y un máximo de 0 (cuerpo `{"name":"  decameron   cartagena ","address":"Calle 1","city_id":7,"nit":"1234-5","max_rooms":0}`): ver el ejemplo de [Errores](#errores).

### `GET /hotels/{hotel}`

Detalle del hotel con sus registros de habitaciones y el total configurado.

```bash
curl "$API/hotels/1"
```

`200 OK`:

```json
{
  "data": {
    "id": 1,
    "name": "DECAMERON CARTAGENA",
    "address": "CALLE 23 58-25",
    "nit": "12345678-9",
    "max_rooms": 42,
    "rooms_configured": 42,
    "rooms_available": 0,
    "city": {
      "id": 7,
      "name": "Cartagena"
    },
    "rooms": [
      {
        "id": 1,
        "hotel_id": 1,
        "quantity": 25,
        "room_type": {
          "id": 1,
          "code": "STANDARD",
          "name": "Estándar"
        },
        "accommodation": {
          "id": 1,
          "code": "SINGLE",
          "name": "Sencilla"
        },
        "created_at": "2026-12-18T00:05:41+00:00",
        "updated_at": "2026-12-18T00:05:41+00:00"
      },
      {
        "id": 2,
        "hotel_id": 1,
        "quantity": 12,
        "room_type": {
          "id": 2,
          "code": "JUNIOR",
          "name": "Junior"
        },
        "accommodation": {
          "id": 3,
          "code": "TRIPLE",
          "name": "Triple"
        },
        "created_at": "2026-12-18T00:05:41+00:00",
        "updated_at": "2026-12-18T00:05:41+00:00"
      },
      {
        "id": 3,
        "hotel_id": 1,
        "quantity": 5,
        "room_type": {
          "id": 1,
          "code": "STANDARD",
          "name": "Estándar"
        },
        "accommodation": {
          "id": 2,
          "code": "DOUBLE",
          "name": "Doble"
        },
        "created_at": "2026-12-18T00:05:41+00:00",
        "updated_at": "2026-12-18T00:05:41+00:00"
      }
    ],
    "created_at": "2026-12-18T00:05:41+00:00",
    "updated_at": "2026-12-18T00:05:41+00:00"
  }
}
```

`404` si el hotel no existe:

```bash
curl "$API/hotels/999999"
```

```json
{
  "message": "Recurso no encontrado."
}
```

### `PUT /hotels/{hotel}`

Mismo cuerpo y reglas que [`POST /hotels`](#post-hotels); se envían todos los campos. El nombre y el NIT pueden quedarse iguales a los del propio hotel. Además, **`max_rooms` no puede quedar por debajo de las habitaciones ya configuradas.** También acepta `PATCH` con el mismo cuerpo.

```bash
curl -X PUT "$API/hotels/6" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Decameron San Andrés","address":"Avenida Colombia 1B-115","city_id":24,"nit":"900765432-1","max_rooms":30}'
```

`200 OK`:

```json
{
  "data": {
    "id": 6,
    "name": "Decameron San Andrés",
    "address": "Avenida Colombia 1B-115",
    "nit": "900765432-1",
    "max_rooms": 30,
    "rooms_configured": 0,
    "rooms_available": 30,
    "city": {
      "id": 24,
      "name": "San Andrés"
    },
    "rooms": [],
    "created_at": "2026-12-18T02:20:57+00:00",
    "updated_at": "2026-12-18T02:20:57+00:00"
  }
}
```

`422` al intentar bajar a 40 el máximo del hotel de ejemplo, que tiene 42 habitaciones configuradas:

```bash
curl -X PUT "$API/hotels/1" \
  -H 'Content-Type: application/json' \
  -d '{"name":"DECAMERON CARTAGENA","address":"CALLE 23 58-25","city_id":7,"nit":"12345678-9","max_rooms":40}'
```

```json
{
  "message": "El número máximo de habitaciones no puede ser menor que las 42 ya configuradas.",
  "errors": {
    "max_rooms": [
      "El número máximo de habitaciones no puede ser menor que las 42 ya configuradas."
    ]
  }
}
```

### `DELETE /hotels/{hotel}`

Elimina el hotel y, en cascada, sus registros de habitaciones.

```bash
curl -X DELETE "$API/hotels/6"
```

`204 No Content`, sin cuerpo. Si el hotel no existe (o ya se eliminó), `404`.

## Habitaciones de un hotel

Cada registro indica cuántas habitaciones (`quantity`) de un tipo y una acomodación tiene el hotel. Las rutas usan *scoped binding*: si el registro `{room}` no pertenece al hotel `{hotel}`, la respuesta es `404`.

Campos de un registro en las respuestas: `id`, `hotel_id`, `quantity`, `room_type` (`{ id, code, name }`), `accommodation` (`{ id, code, name }`), `created_at` y `updated_at`.

### `GET /hotels/{hotel}/rooms`

```bash
curl "$API/hotels/6/rooms"
```

`200 OK`:

```json
{
  "data": [
    {
      "id": 9,
      "hotel_id": 6,
      "quantity": 20,
      "room_type": {
        "id": 1,
        "code": "STANDARD",
        "name": "Estándar"
      },
      "accommodation": {
        "id": 2,
        "code": "DOUBLE",
        "name": "Doble"
      },
      "created_at": "2026-12-18T02:20:57+00:00",
      "updated_at": "2026-12-18T02:20:57+00:00"
    }
  ]
}
```

### `POST /hotels/{hotel}/rooms`

| Campo | Reglas |
|---|---|
| `quantity` | Obligatorio, entero de 1 a 10.000. Sumado a lo ya configurado no puede superar `max_rooms`. |
| `room_type_id` | Obligatorio. Id de un tipo de [`/room-types`](#get-room-types). |
| `accommodation_id` | Obligatorio. Debe estar entre las acomodaciones permitidas para el tipo, y el hotel no puede tener ya esa combinación de tipo y acomodación. |

Combinaciones permitidas: Estándar → Sencilla o Doble; Junior → Triple o Cuádruple; Suite → Sencilla, Doble o Triple.

La comprobación de capacidad se hace dentro de una transacción que bloquea el hotel (`SELECT … FOR UPDATE`), así que dos peticiones simultáneas no pueden superar el máximo entre las dos.

```bash
curl -X POST "$API/hotels/6/rooms" \
  -H 'Content-Type: application/json' \
  -d '{"quantity":20,"room_type_id":1,"accommodation_id":2}'
```

`201 Created`:

```json
{
  "data": {
    "id": 9,
    "hotel_id": 6,
    "quantity": 20,
    "room_type": {
      "id": 1,
      "code": "STANDARD",
      "name": "Estándar"
    },
    "accommodation": {
      "id": 2,
      "code": "DOUBLE",
      "name": "Doble"
    },
    "created_at": "2026-12-18T02:20:57+00:00",
    "updated_at": "2026-12-18T02:20:57+00:00"
  }
}
```

`422` si la cantidad supera lo disponible (el hotel tenía 20 de 30 configuradas y se piden 15 Suite Triple):

```bash
curl -X POST "$API/hotels/6/rooms" \
  -H 'Content-Type: application/json' \
  -d '{"quantity":15,"room_type_id":3,"accommodation_id":3}'
```

```json
{
  "message": "La cantidad supera el máximo del hotel: hay 20 de 30 habitaciones configuradas y solo quedan 10 disponibles.",
  "errors": {
    "quantity": [
      "La cantidad supera el máximo del hotel: hay 20 de 30 habitaciones configuradas y solo quedan 10 disponibles."
    ]
  }
}
```

`422` si la acomodación no está permitida para el tipo (Estándar Triple):

```bash
curl -X POST "$API/hotels/6/rooms" \
  -H 'Content-Type: application/json' \
  -d '{"quantity":2,"room_type_id":1,"accommodation_id":3}'
```

```json
{
  "message": "La acomodación no está permitida para el tipo Estándar. Permitidas: Sencilla, Doble.",
  "errors": {
    "accommodation_id": [
      "La acomodación no está permitida para el tipo Estándar. Permitidas: Sencilla, Doble."
    ]
  }
}
```

`422` si el hotel ya tiene esa combinación (Estándar Doble otra vez):

```bash
curl -X POST "$API/hotels/6/rooms" \
  -H 'Content-Type: application/json' \
  -d '{"quantity":2,"room_type_id":1,"accommodation_id":2}'
```

```json
{
  "message": "El hotel ya tiene habitaciones de ese tipo con esa acomodación.",
  "errors": {
    "accommodation_id": [
      "El hotel ya tiene habitaciones de ese tipo con esa acomodación."
    ]
  }
}
```

### `PUT /hotels/{hotel}/rooms/{room}`

Mismo cuerpo y reglas que [`POST`](#post-hotelshotelrooms). Para la capacidad, se **excluye del cálculo la cantidad actual del propio registro**, y la combinación puede quedarse igual. También acepta `PATCH` con el mismo cuerpo.

```bash
curl -X PUT "$API/hotels/6/rooms/9" \
  -H 'Content-Type: application/json' \
  -d '{"quantity":25,"room_type_id":1,"accommodation_id":2}'
```

`200 OK`:

```json
{
  "data": {
    "id": 9,
    "hotel_id": 6,
    "quantity": 25,
    "room_type": {
      "id": 1,
      "code": "STANDARD",
      "name": "Estándar"
    },
    "accommodation": {
      "id": 2,
      "code": "DOUBLE",
      "name": "Doble"
    },
    "created_at": "2026-12-18T02:20:57+00:00",
    "updated_at": "2026-12-18T02:20:58+00:00"
  }
}
```

`404` si el registro pertenece a otro hotel (el 9 es del hotel 6, no del 1):

```bash
curl -X PUT "$API/hotels/1/rooms/9" \
  -H 'Content-Type: application/json' \
  -d '{"quantity":1,"room_type_id":1,"accommodation_id":2}'
```

```json
{
  "message": "Recurso no encontrado."
}
```

### `DELETE /hotels/{hotel}/rooms/{room}`

```bash
curl -X DELETE "$API/hotels/6/rooms/9"
```

`204 No Content`, sin cuerpo. `404` si el registro no existe o es de otro hotel.
