# Diagrama entidad-relación

Modelo de datos en PostgreSQL. Las tablas y columnas están en inglés; los catálogos (`cities`, `room_types`, `accommodations` y el pivote `accommodation_room_type`) se cargan con seeders.

```mermaid
erDiagram
    cities ||--o{ hotels : "ubica"
    hotels ||--o{ hotel_rooms : "tiene (ON DELETE CASCADE)"
    room_types ||--o{ accommodation_room_type : "admite"
    accommodations ||--o{ accommodation_room_type : "se permite en"
    accommodation_room_type ||--o{ hotel_rooms : "FK compuesta: combinación permitida"
    room_types ||--o{ hotel_rooms : "tipo"
    accommodations ||--o{ hotel_rooms : "acomodación"

    cities {
        bigint id PK
        varchar(100) name UK
    }
    room_types {
        bigint id PK
        varchar(20) code UK "STANDARD, JUNIOR, SUITE"
        varchar(50) name
    }
    accommodations {
        bigint id PK
        varchar(20) code UK "SINGLE, DOUBLE, TRIPLE, QUADRUPLE"
        varchar(50) name
    }
    accommodation_room_type {
        bigint room_type_id PK, FK
        bigint accommodation_id PK, FK
    }
    hotels {
        bigint id PK
        varchar(150) name UK "único sobre lower(name)"
        varchar(255) address
        bigint city_id FK
        varchar(12) nit UK "CHECK formato NIT"
        integer max_rooms "CHECK max_rooms > 0"
        timestamp created_at
        timestamp updated_at
    }
    hotel_rooms {
        bigint id PK
        bigint hotel_id FK "ON DELETE CASCADE"
        bigint room_type_id FK
        bigint accommodation_id FK
        integer quantity "CHECK quantity > 0"
        timestamp created_at
        timestamp updated_at
    }
```

## Restricciones

La base de datos protege las reglas aunque falle la validación de la aplicación.

| Tabla | Restricción | Qué garantiza |
|---|---|---|
| `cities` | `cities_name_unique` | No hay ciudades repetidas. |
| `room_types`, `accommodations` | `*_code_unique` | Códigos únicos (`STANDARD`, `SINGLE`, …). |
| `accommodation_room_type` | PK (`room_type_id`, `accommodation_id`) | Cada combinación permitida aparece una sola vez. |
| `hotels` | `hotels_name_lower_unique`: índice único sobre `lower(name)` | Nombre único sin distinguir mayúsculas. Los espacios se recortan y colapsan antes de guardar. |
| `hotels` | `hotels_nit_unique` | NIT único. |
| `hotels` | `hotels_nit_format`: `CHECK (nit ~ '^\d{5,10}-\d$')` | Formato del NIT (sin comprobar el dígito de verificación). |
| `hotels` | `hotels_max_rooms_positive`: `CHECK (max_rooms > 0)` | El máximo es positivo. |
| `hotels` | `hotels_city_id_foreign` (`ON DELETE RESTRICT`) | No se puede borrar una ciudad con hoteles. |
| `hotel_rooms` | `hotel_rooms_hotel_id_room_type_id_accommodation_id_unique` | No se repite tipo + acomodación en el mismo hotel (criterio 3). |
| `hotel_rooms` | `hotel_rooms_allowed_combination_foreign`: FK (`room_type_id`, `accommodation_id`) → `accommodation_room_type` | Solo se aceptan las combinaciones permitidas (criterio 4). |
| `hotel_rooms` | `hotel_rooms_quantity_positive`: `CHECK (quantity > 0)` | La cantidad es positiva. |
| `hotel_rooms` | `hotel_rooms_hotel_id_foreign` (`ON DELETE CASCADE`) | Al borrar un hotel se borran sus habitaciones. |

La regla "la suma de cantidades no supera `max_rooms`" (criterio 1) depende de varias filas, así que no se expresa con un `CHECK`. La protege el servicio: valida dentro de una transacción que bloquea la fila del hotel con `SELECT … FOR UPDATE`. Ver el [diagrama de secuencia](secuencia-agregar-habitaciones.md).

## Combinaciones permitidas (datos del pivote)

Las reglas de combinación viven en datos (`RoomTypeSeeder`), no en condicionales del código:

| Tipo (`room_types`) | Acomodaciones (`accommodations`) |
|---|---|
| Estándar (`STANDARD`) | Sencilla (`SINGLE`), Doble (`DOUBLE`) |
| Junior (`JUNIOR`) | Triple (`TRIPLE`), Cuádruple (`QUADRUPLE`) |
| Suite (`SUITE`) | Sencilla (`SINGLE`), Doble (`DOUBLE`), Triple (`TRIPLE`) |
