# Decameron · Gestión de Hoteles

Sistema para Hoteles Decameron Colombia que permite registrar los hoteles de la compañía con sus datos tributarios y asignarles habitaciones por tipo y acomodación.

> Trabaja **por fases** (ver al final). Al terminar cada fase: corre tests y linters, haz commit y **detente** para que la revise antes de seguir.

## Stack y estructura

| Carpeta | Tecnología | URL local |
|---|---|---|
| `backend/` | Laravel 13, PHP 8.4, PostgreSQL 18, corriendo en DDEV (proyecto `decameron-api`) | https://decameron-api.ddev.site/api |
| `frontend/` | React 19 + TypeScript + Vite, ESLint | http://localhost:5173 |
| `docs/` | Documentación, diagramas UML, dump de BD | — |

Back y front están **totalmente desacoplados**: solo se comunican por la API REST (JSON). El front toma la URL de la API de `VITE_API_URL` (`frontend/.env`).

## Comandos

Backend (desde `backend/`, **siempre a través de DDEV**, nunca `php` ni `composer` directos):
- `ddev artisan <cmd>` · `ddev composer <cmd>`
- Tests: `ddev artisan test`
- Formato: `ddev exec vendor/bin/pint`
- Base de datos: `ddev psql`

Frontend (desde `frontend/`):
- `npm run dev` · `npm run build` · `npm run lint` · `npm test`

## Reglas de negocio

**Hotel:** nombre, dirección, ciudad, NIT y número máximo de habitaciones.
- Ejemplo: `DECAMERON CARTAGENA` · `CALLE 23 58-25` · Cartagena · NIT `12345678-9` · 42 habitaciones.
- NIT: validar solo el formato `^\d{5,10}-\d$`. **No** validar el dígito de verificación (el NIT del ejemplo no lo cumple).

**Habitaciones del hotel:** cada registro tiene cantidad, tipo de habitación y acomodación.

| Tipo de habitación | Acomodaciones permitidas |
|---|---|
| Estándar | Sencilla, Doble |
| Junior | Triple, Cuádruple |
| Suite | Sencilla, Doble, Triple |

Ejemplo para el hotel anterior (suma 42 = máximo):

| Cantidad | Tipo | Acomodación |
|---|---|---|
| 25 | Estándar | Sencilla |
| 12 | Junior | Triple |
| 5 | Estándar | Doble |

**Criterios de aceptación.** El backend los valida y tiene la última palabra; el front los refleja para dar buena experiencia.
1. La suma de cantidades configuradas no puede superar el máximo de habitaciones del hotel, al crear y al editar (al editar, excluir el registro actual del cálculo). Tampoco se puede bajar el máximo del hotel por debajo de lo ya configurado.
2. No hay hoteles repetidos: nombre único (sin distinguir mayúsculas; se recortan y colapsan espacios antes de guardar) y NIT único.
3. No se repite la combinación tipo + acomodación en el mismo hotel.
4. Solo se aceptan las combinaciones de la tabla de tipos.
5. Los catálogos (ciudades, tipos de habitación, acomodaciones) se cargan con seeders. **No** construir CRUD para ellos; solo endpoints de lectura.
6. No se requiere autenticación.

## Modelo de datos (tablas y código en inglés)

- `cities` (id, name único)
- `room_types` (id, code único `STANDARD|JUNIOR|SUITE`, name)
- `accommodations` (id, code único `SINGLE|DOUBLE|TRIPLE|QUADRUPLE`, name)
- `accommodation_room_type`: pivote con las combinaciones permitidas (PK compuesta). Las reglas de combinación viven en datos, no en `if` dentro del código.
- `hotels` (id, name, address, city_id FK, nit único, max_rooms, timestamps). Índice único sobre `lower(name)`.
- `hotel_rooms` (id, hotel_id FK con `cascadeOnDelete`, room_type_id, accommodation_id, quantity, timestamps)
  - único (`hotel_id`, `room_type_id`, `accommodation_id`)
  - FK compuesta (`room_type_id`, `accommodation_id`) → pivote, para que la BD también rechace combinaciones inválidas.
- `CHECK` para `max_rooms > 0` y `quantity > 0`. La BD protege las reglas aunque falle la validación de la aplicación.

Seeders: catálogos, ~30 ciudades principales de Colombia (incluye destinos Decameron: Cartagena, San Andrés, Santa Marta, Barú, Quimbaya) y un `DemoSeeder` con el hotel de ejemplo.

## API REST (`/api/v1`, JSON)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/cities` | Catálogo de ciudades |
| GET | `/room-types` | Tipos con sus acomodaciones permitidas |
| GET | `/accommodations` | Catálogo de acomodaciones |
| GET, POST | `/hotels` | Listar (paginado, búsqueda por nombre) / crear |
| GET, PUT, DELETE | `/hotels/{hotel}` | Detalle (con habitaciones y total configurado) / editar / eliminar |
| GET, POST | `/hotels/{hotel}/rooms` | Listar / agregar habitaciones |
| PUT, DELETE | `/hotels/{hotel}/rooms/{room}` | Editar / eliminar (scoped binding) |

- Códigos HTTP correctos: 200, 201, 204, 404, 422. Errores con la forma estándar de Laravel (`message`, `errors`).
- Respuestas con API Resources. Mensajes de validación en español (`APP_LOCALE=es`).
- CORS: permitir solo el origen definido en `FRONTEND_URL` (env).

## Arquitectura y buenas prácticas

Backend:
- Controladores delgados → `FormRequest` (validación de entrada) → servicios (`HotelService`, `HotelRoomService`) con la lógica de negocio → modelos Eloquent.
- Servicios inyectados por interfaz y registrados en un ServiceProvider (inversión de dependencias).
- Reglas de negocio como objetos `Rule` reutilizables (p. ej. `AllowedAccommodation`, `WithinHotelCapacity`).
- Altas y ediciones de habitaciones dentro de una transacción con `lockForUpdate()` sobre el hotel, para no superar el máximo con peticiones simultáneas.
- `declare(strict_types=1)`, tipos en todo, PHPDoc en clases y métodos públicos, formato con Pint.
- Tests de feature (PHPUnit) para cada criterio de aceptación, contra una base PostgreSQL `testing` en DDEV (créala si no existe). No usar SQLite.
- El aviso de Sanctum (`HasApiTokens`) se ignora: no hay autenticación.

Frontend:
- React Router, TanStack Query para datos, React Hook Form + Zod para formularios, Tailwind CSS para estilos, Vitest para tests.
- Capa `src/api/` tipada que centraliza las llamadas; los componentes no hacen `fetch` directo.
- Interfaz en español.
- Diseño para portátiles de 13" y 15" (1280×720 a 1920×1080), sin scroll horizontal. Compatible con Chrome y Firefox.

Pantallas:
1. **Lista de hoteles:** nombre, ciudad, NIT, "configuradas / máximo", acciones.
2. **Crear / editar hotel.**
3. **Detalle del hotel:** datos + tabla de habitaciones (cantidad, tipo, acomodación) + formulario para agregar. El select de acomodación se filtra según el tipo elegido; se muestra "Configuradas X de Y" y no se permite superar el máximo. Mostrar bajo cada campo los errores 422 del backend. Confirmar antes de eliminar.

## Documentación (`README.md` y `docs/`)

- `README.md` (raíz): descripción, stack, arquitectura y una guía paso a paso "para la abuelita" para correrlo en local y para desplegarlo.
- `docs/uml/`: diagramas en Mermaid (se ven en GitHub): entidad-relación, clases, casos de uso y secuencia de "agregar habitaciones".
- `docs/api.md`: cada endpoint con ejemplo de petición y respuesta.
- `docs/database/decameron.sql`: dump de PostgreSQL con esquema y datos semilla, listo para restaurar.

## Fases

1. **Base de datos:** migraciones, modelos, relaciones, seeders (catálogos + hotel de ejemplo).
2. **API:** rutas, FormRequests, servicios, reglas, Resources, CORS, tests de feature.
3. **Frontend:** layout, pantallas, consumo de la API, validaciones, tests.
4. **Documentación:** README, UML, API, dump de la BD.
5. **Despliegue en la nube:** se define al llegar a esta fase.

## Git

- Conventional Commits; al menos un commit por fase.
- Nunca subir archivos `.env`.
- No hacer `git push` hasta que se pida.
