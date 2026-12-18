# Diagrama de secuencia: agregar habitaciones

Qué pasa cuando el gerente agrega habitaciones desde el detalle de un hotel: la validación en el navegador, la petición `POST /api/v1/hotels/{hotel}/rooms`, la validación del `FormRequest`, la comprobación de capacidad con el hotel bloqueado y la actualización de la pantalla.

```mermaid
sequenceDiagram
    autonumber
    actor G as Gerente
    participant RF as RoomForm<br/>(React Hook Form + Zod)
    participant RQ as useCreateRoom<br/>(TanStack Query)
    participant API as src/api<br/>client.ts
    participant C as HotelRoomController
    participant FR as HotelRoomRequest<br/>(reglas)
    participant S as HotelRoomService
    participant DB as PostgreSQL

    G->>RF: Elige tipo, acomodación y cantidad
    Note over RF: El select de acomodación se filtra según el tipo<br/>y desactiva las combinaciones ya configuradas
    G->>RF: Clic en "Agregar"
    RF->>RF: roomSchema: combinación permitida,<br/>cantidad ≤ disponibles

    alt Datos inválidos en el navegador
        RF-->>G: Errores bajo cada campo (no se llama a la API)
    else Datos válidos
        RF->>RQ: mutateAsync({ quantity, room_type_id, accommodation_id })
        RQ->>API: createHotelRoom(hotelId, input)
        API->>C: POST /api/v1/hotels/{hotel}/rooms (JSON)
        C->>FR: Validación automática (route model binding del hotel)
        FR->>DB: exists, AllowedAccommodation (pivote),<br/>unique (hotel, tipo, acomodación),<br/>WithinHotelCapacity (suma actual)

        alt Falla una regla
            FR-->>API: 422 { message, errors }
        else Reglas OK
            FR->>C: Datos validados
            C->>S: create(hotel, data)
            S->>DB: BEGIN
            S->>DB: SELECT * FROM hotels WHERE id = ? FOR UPDATE
            Note over S,DB: Otra petición para el mismo hotel<br/>espera aquí hasta el COMMIT
            S->>DB: SELECT SUM(quantity) FROM hotel_rooms WHERE hotel_id = ?

            alt configuradas + cantidad > max_rooms
                S->>DB: ROLLBACK
                S-->>API: 422 { errors: { quantity } }
            else Cabe en el hotel
                S->>DB: INSERT INTO hotel_rooms (…)
                Note over DB: Únicos, CHECK y FK compuesta<br/>protegen también aquí
                S->>DB: COMMIT
                S-->>C: HotelRoom
                C-->>API: 201 Created { data: HotelRoomResource }
            end
        end

        alt 201 Created
            API-->>RQ: HotelRoom
            RQ->>RQ: invalidateQueries: detalle del hotel y listados
            RQ->>API: GET /hotels/{hotel} (refresco)
            API-->>RQ: Hotel con rooms y rooms_configured
            RQ-->>RF: mutateAsync se resuelve
            RF->>RF: Aviso y onSaved(): el detalle vuelve a montar el formulario
            RF-->>G: "Se agregaron N habitaciones",<br/>tabla y "Configuradas X de Y" actualizadas,<br/>formulario vacío
        else 422
            API-->>RF: ApiError (status 422, errors)
            RF-->>G: applyServerErrors: cada mensaje bajo su campo
        end
    end
```

## Puntos clave

- **Dos validaciones en el servidor.** El `FormRequest` revisa la capacidad y responde rápido con un mensaje claro. El servicio la vuelve a comprobar dentro de la transacción, con la fila del hotel bloqueada (`lockForUpdate()`). Así, dos peticiones simultáneas que pasaron la validación a la vez no pueden superar el máximo entre las dos: la segunda espera al `COMMIT` de la primera y ya ve la suma nueva.
- **La base de datos, como última defensa.** Si dos peticiones con la misma combinación llegan a la vez, el índice único rechaza la segunda. El servicio convierte esa excepción en un 422 sobre `accommodation_id`, con el mismo formato que cualquier otro error de validación.
- **Editar habitaciones** sigue el mismo flujo con `PUT /api/v1/hotels/{hotel}/rooms/{room}`. La suma deja fuera la cantidad actual del registro (`configuredRooms($except)`) y el *scoped binding* responde 404 si el registro es de otro hotel.
