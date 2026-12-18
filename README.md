# Decameron · Gestión de Hoteles

Sistema para Hoteles Decameron Colombia que permite registrar los hoteles de la compañía con sus datos tributarios y asignarles habitaciones por tipo y acomodación, sin superar el número máximo de habitaciones de cada hotel.

El proyecto tiene dos partes **totalmente desacopladas** que solo se comunican por una API REST en JSON:

- **`backend/`**: API en Laravel 13 + PostgreSQL 18, que corre en DDEV (contenedores Docker).
- **`frontend/`**: aplicación web en React 19 + TypeScript + Vite.

| Lista de hoteles | Detalle del hotel y sus habitaciones |
|---|---|
| ![Lista de hoteles](docs/images/lista-hoteles.png) | ![Detalle del hotel](docs/images/detalle-hotel.png) |

<sub>Capturas a 1280 px de ancho. Además del hotel de ejemplo (DECAMERON CARTAGENA) se crearon tres hoteles de prueba.</sub>

## Contenido

- [Funcionalidades](#funcionalidades)
- [Stack](#stack)
- [Arquitectura](#arquitectura)
- [Criterios de aceptación y dónde se cumplen](#criterios-de-aceptación-y-dónde-se-cumplen)
- [Decisiones y supuestos](#decisiones-y-supuestos)
- [Cómo correrlo en local (paso a paso)](#cómo-correrlo-en-local-paso-a-paso)
- [Despliegue](#despliegue)
- [Comandos útiles](#comandos-útiles)
- [Documentación](#documentación)

## Funcionalidades

- **Hoteles:** listar con búsqueda por nombre y paginación, crear, editar, ver el detalle y eliminar (con confirmación). Cada hotel tiene nombre, dirección, ciudad, NIT y número máximo de habitaciones.
- **Habitaciones del hotel:** desde el detalle se agregan, editan y eliminan registros de *cantidad + tipo + acomodación*. La pantalla muestra "Configuradas X de Y" y no deja superar el máximo.
  - El select de acomodación se filtra según el tipo elegido.
  - Las combinaciones que el hotel ya tiene aparecen desactivadas.
  - Si el hotel está completo, el formulario se desactiva.
- **Catálogos:** ciudades (31), tipos de habitación y acomodaciones, cargados con seeders y expuestos solo para lectura.
- **Validaciones** en el navegador (para avisar al momento) y en el backend, que tiene la última palabra. Los errores del backend (422) se muestran bajo cada campo, en español.

| Tipo de habitación | Acomodaciones permitidas |
|---|---|
| Estándar | Sencilla, Doble |
| Junior | Triple, Cuádruple |
| Suite | Sencilla, Doble, Triple |

## Stack

| Capa | Tecnología |
|---|---|
| Backend | PHP 8.4, Laravel 13.48, PHPUnit 12, Pint |
| Base de datos | PostgreSQL 18 |
| Entorno local del backend | DDEV 1.25 (Docker): nginx + PHP-FPM + PostgreSQL |
| Frontend | React 19, TypeScript 6, Vite 8, React Router 8 |
| Datos y formularios | TanStack Query 5, React Hook Form 7, Zod 4 |
| Estilos | Tailwind CSS 4 |
| Tests del frontend | Vitest 5, Testing Library, MSW 3 (API simulada), jsdom |
| Calidad | ESLint (frontend), Pint (backend) |

## Arquitectura

```mermaid
flowchart LR
    subgraph navegador["Navegador · frontend/"]
        UI["Páginas y formularios<br/>React + React Hook Form + Zod"]
        Q["Caché y peticiones<br/>TanStack Query"]
        A["Capa tipada src/api<br/>client.ts"]
        UI --> Q --> A
    end

    subgraph servidor["Servidor · backend/ (DDEV)"]
        R["Rutas /api/v1<br/>CORS: FRONTEND_URL"]
        FR["FormRequest<br/>+ reglas (Rule)"]
        C["Controlador"]
        S["Servicio (por interfaz)<br/>transacción + lockForUpdate"]
        M["Modelos Eloquent"]
        RES["API Resource"]
        R --> FR --> C --> S --> M
        C --> RES
    end

    DB[("PostgreSQL 18<br/>únicos, CHECK, FK compuesta")]

    A -- "HTTPS + JSON" --> R
    M --> DB
    RES -- "JSON" --> A
```

**Backend.** Los controladores son delgados. La entrada se valida en un `FormRequest` que usa reglas reutilizables (`UniqueHotelName`, `NotBelowConfiguredRooms`, `AllowedAccommodation`, `WithinHotelCapacity`). La lógica de negocio vive en `HotelService` y `HotelRoomService`, que los controladores reciben por interfaz: `DomainServiceProvider` decide qué implementación usar. Las respuestas salen de API Resources.

**Frontend.** Los componentes nunca hacen `fetch`. Las páginas usan hooks de TanStack Query, que llaman a la capa tipada `src/api/`. Los formularios validan con Zod y ponen los errores 422 del backend bajo cada campo.

**Las reglas se protegen en cuatro capas.** Cada una tiene un propósito distinto:

| Capa | Para qué | Dónde |
|---|---|---|
| Frontend (Zod + interfaz) | Avisar antes de enviar: formato del NIT, cantidad ≤ disponibles, máximo ≥ configuradas, combinaciones filtradas. | `frontend/src/schemas/`, `frontend/src/features/` |
| `FormRequest` + reglas | Validar toda petición y responder 422 con mensajes en español. | `backend/app/Http/Requests/`, `backend/app/Rules/` |
| Servicios | Volver a comprobar la capacidad con el hotel bloqueado (`lockForUpdate()`), para que dos peticiones simultáneas no superen el máximo. Convierten los choques con índices únicos en 422. | `backend/app/Services/` |
| Base de datos | Última defensa aunque falle la aplicación: índices únicos, `CHECK` y una FK compuesta hacia la tabla de combinaciones permitidas. | `backend/database/migrations/` |

### Estructura de carpetas

```text
decameron-hoteles/
├── backend/                  API Laravel (proyecto DDEV "decameron-api")
│   ├── .ddev/                configuración de DDEV (PHP 8.4, PostgreSQL 18)
│   ├── app/
│   │   ├── Contracts/        interfaces de los servicios
│   │   ├── Http/Controllers/Api/V1/
│   │   ├── Http/Requests/    validación de entrada (FormRequest)
│   │   ├── Http/Resources/   forma de las respuestas JSON
│   │   ├── Models/           modelos Eloquent
│   │   ├── Providers/        DomainServiceProvider: interfaz → servicio
│   │   ├── Rules/            reglas de negocio reutilizables
│   │   └── Services/         lógica de negocio (transacciones y bloqueos)
│   ├── database/             migraciones, seeders y factories
│   ├── lang/es/              mensajes en español
│   ├── routes/api.php        rutas /api/v1
│   └── tests/Feature/        tests de feature contra PostgreSQL
├── frontend/                 React + TypeScript + Vite
│   └── src/
│       ├── api/              capa tipada de acceso a la API
│       ├── queries/          hooks de TanStack Query
│       ├── schemas/          validaciones con Zod
│       ├── features/         formularios y tablas de hoteles y habitaciones
│       ├── pages/            pantallas (una por ruta)
│       ├── components/       componentes de interfaz reutilizables
│       ├── lib/, hooks/      utilidades
│       └── test/             API simulada (MSW), datos y utilidades de test
└── docs/
    ├── api.md                referencia de la API con ejemplos
    ├── uml/                  diagramas en Mermaid
    ├── database/decameron.sql  dump de PostgreSQL (esquema + datos semilla)
    └── images/               capturas de pantalla
```

## Criterios de aceptación y dónde se cumplen

| # | Criterio | Dónde se valida | Tests que lo cubren |
|---|---|---|---|
| 1 | La suma de cantidades no supera el máximo del hotel, al crear y al editar (al editar se excluye el registro actual). No se puede bajar el máximo por debajo de lo configurado. | **Front:** `roomSchema` (cantidad ≤ disponibles), `hotelSchema(configuredRooms)`, formulario desactivado si está completo.<br>**Back:** reglas `WithinHotelCapacity` y `NotBelowConfiguredRooms`; `HotelRoomService` y `HotelService` vuelven a comprobar dentro de una transacción con `lockForUpdate()`. | `HotelRoomApiTest`: `test_store_rejects_exceeding_the_maximum`, `test_store_allows_reaching_exactly_the_maximum`, `test_update_excludes_the_current_record_from_the_sum`, `test_update_rejects_exceeding_the_maximum_counting_the_other_records`.<br>`HotelApiTest`: `test_update_rejects_max_rooms_below_the_configured_rooms`, `test_update_allows_max_rooms_equal_to_the_configured_rooms`.<br>`HotelServicesTest`: capacidad y máximo a nivel de servicio.<br>Front: `HotelDetailPage.test.tsx` ("no deja agregar más habitaciones de las disponibles", "desactiva el formulario cuando el hotel está completo"), `HotelFormPages.test.tsx` ("no deja bajar el máximo…"). |
| 2 | No hay hoteles repetidos: nombre único (sin distinguir mayúsculas; se recortan y colapsan espacios) y NIT único. | **Back:** regla `UniqueHotelName` (compara `lower(name)`), `Rule::unique` para el NIT; normalización en `HotelRequest` y en el modelo.<br>**BD:** índice único sobre `lower(name)` y único en `nit`. | `HotelApiTest`: `test_store_rejects_a_name_that_differs_only_in_case_and_spaces`, `test_store_rejects_a_duplicated_nit`, `test_update_rejects_the_name_of_another_hotel`, `test_update_rejects_the_nit_of_another_hotel`, `test_update_can_keep_its_own_name_and_nit`.<br>`SchemaConstraintsTest` y `HotelServicesTest` (choques con el índice único → 422).<br>Front: `HotelFormPages.test.tsx` ("muestra bajo el campo el error 422 del backend"). |
| 3 | No se repite tipo + acomodación en el mismo hotel. | **Front:** las combinaciones ya configuradas aparecen desactivadas.<br>**Back:** `Rule::unique` acotada al hotel y al tipo en `HotelRoomRequest`.<br>**BD:** único (`hotel_id`, `room_type_id`, `accommodation_id`). | `HotelRoomApiTest`: `test_store_rejects_a_repeated_combination_in_the_same_hotel`, `test_update_rejects_the_combination_of_another_record`, `test_update_can_keep_its_own_combination`.<br>`SchemaConstraintsTest`, `HotelServicesTest`.<br>Front: "marca como no disponible la combinación que el hotel ya tiene". |
| 4 | Solo se aceptan las combinaciones de la tabla de tipos. | **Front:** el select de acomodación se filtra con los datos de `/room-types`; `roomSchema` lo revisa.<br>**Back:** regla `AllowedAccommodation`, que lee la tabla pivote.<br>**BD:** FK compuesta (`room_type_id`, `accommodation_id`) → `accommodation_room_type`. | `HotelRoomApiTest`: `test_store_accepts_every_allowed_combination`, `test_store_rejects_combinations_that_are_not_allowed`, `test_update_rejects_changing_to_a_combination_that_is_not_allowed`.<br>`SchemaConstraintsTest`, `CatalogSeedersTest` (exactamente 7 combinaciones).<br>Front: "filtra las acomodaciones según el tipo…", `lib/rooms.test.ts`. |
| 5 | Catálogos cargados con seeders, sin CRUD; solo endpoints de lectura. | `CitySeeder`, `AccommodationSeeder`, `RoomTypeSeeder` (idempotentes). Las rutas de catálogos solo tienen `GET`. | `CatalogApiTest`: `test_catalogs_are_read_only` y los listados.<br>`CatalogSeedersTest`: ciudades con los destinos Decameron, seeders repetibles sin duplicar. |
| 6 | No se requiere autenticación. | Las rutas de la API no tienen middleware de autenticación. | Todos los tests de la API llaman sin credenciales. |

Además, el formato del NIT (`^\d{5,10}-\d$`) se valida en el front (`HotelFormPages.test.tsx`), en el backend (`test_store_rejects_a_nit_with_invalid_format`, `test_store_accepts_the_example_nit_without_checking_the_verification_digit`) y en la BD (`CHECK`, `SchemaConstraintsTest`).

En total hay **105 tests en el backend** (PHPUnit, contra una base PostgreSQL `testing`) y **76 en el frontend** (Vitest).

## Decisiones y supuestos

Interpretaciones de los requisitos y decisiones que conviene conocer:

**Datos del hotel**
- **NIT sin dígito de verificación.** Solo se valida el formato `^\d{5,10}-\d$`: de 5 a 10 dígitos, guion y un dígito. El dígito de verificación no se calcula porque el NIT del ejemplo (`12345678-9`) no lo cumple y debe poder registrarse. El NIT se guarda tal cual (sin puntos), después de recortar los espacios.
- **Nombre único sin distinguir mayúsculas.** Antes de validar y guardar se recortan los espacios de los extremos y se colapsan los repetidos, así que `"  decameron   cartagena "` choca con `DECAMERON CARTAGENA`. Se respeta cómo se escribió (no se pasa a mayúsculas). Las tildes sí cuentan: `Barú` y `Baru` son nombres distintos.
- **Tope de 10.000.** El máximo de habitaciones de un hotel y la cantidad de un registro van de 1 a 10.000. Es un límite de sensatez: alcanza para cualquier hotel real y evita valores absurdos por error de digitación.
- **La ciudad sale del catálogo**, no es texto libre. Barú aparece como ciudad aunque administrativamente es un corregimiento de Cartagena, porque es un destino Decameron.

**Habitaciones**
- **Un registro por combinación.** Cada hotel tiene a lo sumo un registro por *tipo + acomodación*. Para cambiar la cantidad se edita ese registro, no se agrega otro.
- **Llegar exactamente al máximo está permitido** (42 de 42). Al editar un hotel, el máximo puede quedar igual a lo ya configurado, pero no por debajo.
- **La capacidad se protege con `lockForUpdate`.** Las altas y ediciones de habitaciones, y los cambios del máximo, se hacen en una transacción que bloquea la fila del hotel. Así, dos peticiones simultáneas no pueden superar el máximo entre las dos. La regla no está en la BD porque depende de varias filas (necesitaría un trigger).
- **Eliminar un hotel elimina sus habitaciones** (cascada), después de confirmar en la interfaz.

**Alcance**
- **Catálogos por seeders, sin CRUD.** Ciudades, tipos y acomodaciones se cargan con seeders idempotentes y solo tienen endpoints de lectura. Las combinaciones permitidas viven en datos (tabla pivote), no en `if` del código.
- **Sin autenticación**: no se requiere (criterio 6). Se ignora el aviso de Sanctum (`HasApiTokens`). Se conservan las tablas que Laravel crea por defecto (`users`, `sessions`, `cache`, `jobs`…), aunque la aplicación no las usa.
- **Pantallas para portátil.** La interfaz está pensada para pantallas de 1280×720 a 1920×1080 (portátiles de 13" y 15"), sin scroll horizontal, en Chrome y Firefox. No se optimizó para móviles.

**API**
- **Versionada** en `/api/v1`. Toda respuesta bajo `/api` es JSON, aunque la petición no envíe `Accept: application/json`.
- **Búsqueda y paginación:** se busca solo por nombre (coincidencia parcial, sin distinguir mayúsculas). La lista se ordena por nombre y trae 10 por página por defecto (máximo 50).
- **CORS** permite solo los orígenes de `FRONTEND_URL`, que acepta varios separados por coma (por ejemplo `http://localhost:5173,http://127.0.0.1:5173`).
- **Mensajes en español** (`APP_LOCALE=es`). Los datos falsos de las factories usan `es_ES`, porque Faker no tiene `es_CO`.
- **Tests contra PostgreSQL**, no SQLite. DDEV crea la base `testing` al arrancar, así que los índices funcionales, los `CHECK` y los bloqueos se prueban en el mismo motor de producción.

## Cómo correrlo en local (paso a paso)

Esta guía supone que nunca has corrido un proyecto así. Sigue los pasos en orden; después de cada uno se indica qué deberías ver.

### 1. Instala los programas necesarios (una sola vez)

| Programa | Para qué | Dónde conseguirlo |
|---|---|---|
| **Git** | Descargar el código | https://git-scm.com/downloads |
| **Docker** | Ejecutar los contenedores del backend | Docker Desktop (Windows/Mac) u OrbStack (Mac) o Docker Engine (Linux): https://ddev.readthedocs.io/en/stable/users/install/docker-installation/ |
| **DDEV** | Levantar PHP, nginx y PostgreSQL con un comando | https://ddev.readthedocs.io/en/stable/users/install/ddev-installation/ |
| **Node.js 22** (o 20.19+) | Ejecutar el frontend | https://nodejs.org/ (versión LTS) |

Al instalar DDEV, corre también `mkcert -install`. Solo se hace una vez: hace que el navegador confíe en las direcciones `https://….ddev.site`.

Para comprobar que todo quedó instalado, abre una terminal y escribe:

```bash
git --version
docker --version
ddev --version
node --version
```

✅ **Deberías ver** un número de versión en cada línea. Si alguno dice "command not found", vuelve a instalar ese programa. Asegúrate también de que Docker esté abierto y corriendo.

### 2. Descarga el código

```bash
git clone https://github.com/DiegoCastro93/dds-dh-diego-castro.git decameron-hoteles
cd decameron-hoteles
```

✅ **Deberías ver** una carpeta `decameron-hoteles` con `backend/`, `frontend/` y `docs/` adentro.

### 3. Arranca el backend (la API)

Entra a la carpeta del backend y crea su archivo de configuración a partir del ejemplo:

```bash
cd backend
cp .env.example .env
```

Arranca los contenedores. La primera vez descarga varias imágenes de Docker y puede tardar unos minutos:

```bash
ddev start
```

✅ **Deberías ver** al final algo como `Successfully started decameron-api` y la dirección `https://decameron-api.ddev.site`.

Instala las dependencias de PHP, genera la clave de la aplicación y crea las tablas con los datos iniciales:

```bash
ddev composer install
ddev artisan key:generate
ddev artisan migrate --seed
```

✅ **Deberías ver** una lista de migraciones con `DONE` y luego los seeders (`CitySeeder`, `RoomTypeSeeder`, `DemoSeeder`, …) también con `DONE`.

Comprueba que todo funciona corriendo los tests:

```bash
ddev artisan test
```

✅ **Deberías ver** `Tests: 105 passed` en verde.

Abre en el navegador https://decameron-api.ddev.site/api/v1/hotels

✅ **Deberías ver** un JSON con el hotel de ejemplo, `DECAMERON CARTAGENA`.

### 4. Arranca el frontend (la aplicación web)

Abre **otra terminal** (deja la anterior como está), ve a la carpeta del proyecto y entra al frontend:

```bash
cd decameron-hoteles/frontend
cp .env.example .env
npm install
npm run dev
```

El archivo `.env` le dice al frontend dónde está la API (`VITE_API_URL=https://decameron-api.ddev.site/api`).

✅ **Deberías ver** `Local: http://localhost:5173/`.

Abre http://localhost:5173 en Chrome o Firefox.

✅ **Deberías ver** la lista de hoteles con DECAMERON CARTAGENA y "42 / 42". Entra al hotel para ver sus 3 registros de habitaciones, o crea un hotel nuevo con el botón **Nuevo hotel**.

Si quieres, corre también los tests y la compilación del frontend (con el servidor detenido, `Ctrl + C`, o en otra terminal):

```bash
npm test        # ✅ Tests: 76 passed
npm run lint    # ✅ sin errores
npm run build   # ✅ genera la carpeta dist/
```

### 5. Para apagar y volver a encender

- **Frontend:** `Ctrl + C` en su terminal. Para volver: `npm run dev`.
- **Backend:** `ddev stop`, desde `backend/`. Para volver: `ddev start`. Los datos se conservan.
- Para borrar todo lo del backend (contenedores y base de datos): `ddev delete -O`, desde `backend/`.

### Alternativa: restaurar la base de datos desde el dump

En lugar de `ddev artisan migrate --seed` puedes cargar el dump [`docs/database/decameron.sql`](docs/database/decameron.sql). Trae el esquema completo, los catálogos y el hotel de ejemplo, e incluye la tabla `migrations`, así que Laravel no intentará crear las tablas otra vez.

Con DDEV, desde `backend/`:

```bash
ddev import-db --file=../docs/database/decameron.sql
```

Esto **reemplaza** la base `db` del proyecto.

Sin DDEV, en cualquier PostgreSQL 17 o superior (el proyecto usa 18), con un cliente `psql` igual de reciente:

```bash
createdb decameron
psql -d decameron -f docs/database/decameron.sql
```

El dump se generó con `--no-owner --no-privileges`, así que se puede restaurar con cualquier usuario que tenga permiso de crear tablas. Con `--clean --if-exists`, volver a cargarlo sobre la misma base la deja igual.

✅ **Deberías ver** 31 ciudades, 3 tipos, 4 acomodaciones, 7 combinaciones y 1 hotel con 42 habitaciones.

### Problemas comunes

| Síntoma | Solución |
|---|---|
| `ddev start` dice que Docker no está corriendo | Abre Docker Desktop (u OrbStack) y espera a que termine de arrancar. |
| `ddev start` avisa que los puertos 80 o 443 están ocupados | Otro programa (por ejemplo, un Apache o nginx local) usa esos puertos. Detenlo, o cambia los puertos de DDEV con `ddev config global --router-http-port=8080 --router-https-port=8443` y usa `https://decameron-api.ddev.site:8443`. En ese caso, actualiza también `VITE_API_URL` en `frontend/.env`. |
| El navegador dice "La conexión no es privada" en `https://decameron-api.ddev.site` | Corre `mkcert -install`, cierra el navegador por completo y ábrelo de nuevo. |
| La aplicación muestra "No se pudo conectar con el servidor" | Revisa que el backend esté encendido (`ddev describe`, desde `backend/`) y que abrir https://decameron-api.ddev.site/api/v1/cities muestre un JSON. Si el navegador no confía en el certificado, ver la fila anterior. |
| En la consola del navegador aparece un error de **CORS** | El backend solo acepta el origen de `FRONTEND_URL` en `backend/.env` (por defecto `http://localhost:5173`). Si abres el frontend desde otra dirección, como `http://127.0.0.1:5173`, agrégala separada por coma: `FRONTEND_URL=http://localhost:5173,http://127.0.0.1:5173`. |
| `npm run dev` dice `Port 5173 is already in use` | Ya hay otro servidor de Vite abierto. Ciérralo (`Ctrl + C` en su terminal) y vuelve a intentar. Si necesitas otro puerto, agrega ese origen a `FRONTEND_URL` del backend. |
| `ddev artisan test` falla con `database "testing" does not exist` | Corre `ddev restart`. Al arrancar, DDEV crea la base `testing` que usan los tests. |
| `npm install` falla o Vite exige otra versión de Node | Instala Node.js 22 LTS (Vite 8 necesita 20.19 o superior). |

## Despliegue

> **Pendiente.** Esta sección se completa en la Fase 5 (despliegue en la nube).

## Comandos útiles

Backend (desde `backend/`; siempre a través de DDEV):

```bash
ddev artisan test                 # tests de feature contra la base "testing"
ddev exec vendor/bin/pint         # formatear el código
ddev artisan migrate:fresh --seed # reiniciar la base con los datos iniciales
ddev psql                         # consola de PostgreSQL
ddev describe                     # URLs y estado de los servicios
```

Frontend (desde `frontend/`):

```bash
npm run dev     # servidor de desarrollo en http://localhost:5173
npm test        # tests con Vitest
npm run lint    # ESLint
npm run build   # compilación de producción en dist/
```

## Documentación

- [Referencia de la API](docs/api.md): cada endpoint con ejemplo de petición y respuesta.
- [Diagramas UML](docs/uml/README.md): [entidad-relación](docs/uml/entidad-relacion.md), [clases](docs/uml/clases.md), [casos de uso](docs/uml/casos-de-uso.md) y [secuencia de "agregar habitaciones"](docs/uml/secuencia-agregar-habitaciones.md).
- [Dump de la base de datos](docs/database/decameron.sql): esquema y datos semilla de PostgreSQL.
