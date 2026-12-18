# Diagramas de clases

## Backend: capa HTTP, reglas y servicios

Flujo de una petición: el controlador recibe un `FormRequest` ya validado (con las reglas de negocio como objetos `Rule`), delega en un servicio que conoce solo por su interfaz y devuelve un API Resource. `DomainServiceProvider` registra qué implementación corresponde a cada interfaz.

```mermaid
classDiagram
    direction LR

    class HotelController {
        +index(IndexHotelRequest) AnonymousResourceCollection
        +store(HotelRequest) JsonResponse
        +show(Hotel) HotelResource
        +update(HotelRequest, Hotel) HotelResource
        +destroy(Hotel) Response
    }
    class HotelRoomController {
        +index(Hotel) AnonymousResourceCollection
        +store(HotelRoomRequest, Hotel) JsonResponse
        +update(HotelRoomRequest, Hotel, HotelRoom) HotelRoomResource
        +destroy(Hotel, HotelRoom) Response
    }

    class IndexHotelRequest {
        +rules() array
        +search() ?string
        +perPage() int
    }
    class HotelRequest {
        +rules() array
        +hotel() ?Hotel
        #prepareForValidation() void
    }
    class HotelRoomRequest {
        +rules() array
        +room() ?HotelRoom
    }

    class ValidationRule {
        <<interface>>
        +validate(attribute, value, fail) void
    }
    class UniqueHotelName {
        -?Hotel ignore
    }
    class NotBelowConfiguredRooms {
        -?Hotel hotel
    }
    class AllowedAccommodation {
        -string roomTypeField
        +setData(array) static
    }
    class WithinHotelCapacity {
        -Hotel hotel
        -?HotelRoom except
        +exceededMessage(Hotel, int configured, int quantity)$ ?string
    }

    class HotelServiceInterface {
        <<interface>>
        +paginate(?string search, int perPage) LengthAwarePaginator
        +details(Hotel) Hotel
        +create(array data) Hotel
        +update(Hotel, array data) Hotel
        +delete(Hotel) void
    }
    class HotelRoomServiceInterface {
        <<interface>>
        +list(Hotel) Collection
        +create(Hotel, array data) HotelRoom
        +update(Hotel, HotelRoom, array data) HotelRoom
        +delete(HotelRoom) void
    }
    class HotelService {
        -translateUniqueViolations(Closure) mixed
        -escapeLike(string) string
    }
    class HotelRoomService {
        -assertWithinCapacity(Hotel, int quantity, ?HotelRoom except) void
        -translateUniqueViolations(Closure) mixed
    }
    class DomainServiceProvider {
        +array singletons
    }

    HotelController ..> IndexHotelRequest
    HotelController ..> HotelRequest
    HotelRoomController ..> HotelRoomRequest
    HotelController --> HotelServiceInterface : inyectado
    HotelRoomController --> HotelRoomServiceInterface : inyectado

    HotelRequest ..> UniqueHotelName
    HotelRequest ..> NotBelowConfiguredRooms
    HotelRoomRequest ..> AllowedAccommodation
    HotelRoomRequest ..> WithinHotelCapacity
    UniqueHotelName ..|> ValidationRule
    NotBelowConfiguredRooms ..|> ValidationRule
    AllowedAccommodation ..|> ValidationRule
    WithinHotelCapacity ..|> ValidationRule

    HotelService ..|> HotelServiceInterface
    HotelRoomService ..|> HotelRoomServiceInterface
    HotelRoomService ..> WithinHotelCapacity : exceededMessage()
    DomainServiceProvider ..> HotelService : registra
    DomainServiceProvider ..> HotelRoomService : registra
```

Los catálogos tienen tres controladores invocables de solo lectura (`CityController`, `RoomTypeController` y `AccommodationController`), que no pasan por servicios. Las respuestas salen de los API Resources `HotelResource`, `HotelRoomResource`, `CityResource`, `RoomTypeResource` y `AccommodationResource`.

Las reglas de capacidad y de máximo se comprueban dos veces. La validación del `FormRequest` da el mensaje de error de forma rápida. El servicio vuelve a comprobar con el hotel bloqueado, porque entre la validación y el guardado pudo entrar otra petición. Si dos peticiones chocan con un índice único, el servicio convierte esa excepción en un error 422 con el mismo formato.

## Backend: modelos Eloquent

```mermaid
classDiagram
    direction LR

    class City {
        +int id
        +string name
        +hotels() HasMany
    }
    class Hotel {
        +int id
        +string name
        +string address
        +int city_id
        +string nit
        +int max_rooms
        +city() BelongsTo
        +rooms() HasMany
        +configuredRooms(?HotelRoom except) int
    }
    class HotelRoom {
        +int id
        +int hotel_id
        +int room_type_id
        +int accommodation_id
        +int quantity
        +hotel() BelongsTo
        +roomType() BelongsTo
        +accommodation() BelongsTo
    }
    class RoomType {
        +int id
        +string code
        +string name
        +accommodations() BelongsToMany
    }
    class Accommodation {
        +int id
        +string code
        +string name
        +roomTypes() BelongsToMany
    }

    City "1" --> "*" Hotel : hotels
    Hotel "1" *-- "*" HotelRoom : rooms
    HotelRoom "*" --> "1" RoomType : roomType
    HotelRoom "*" --> "1" Accommodation : accommodation
    RoomType "*" -- "*" Accommodation : accommodation_room_type
```

`Hotel` normaliza los datos al asignarlos: al nombre le recorta y colapsa los espacios (`Str::squish`) y al NIT le recorta los extremos. `configuredRooms()` suma las cantidades del hotel; con `except`, deja fuera el registro que se está editando. La relación `Hotel` → `HotelRoom` es de composición: al borrar el hotel se borran sus habitaciones.

## Frontend: capas

Los componentes nunca llaman a `fetch`. Las páginas usan hooks de TanStack Query; estos llaman a la capa tipada `src/api/`, y solo `client.ts` habla HTTP.

```mermaid
flowchart TB
    subgraph pages["src/pages (rutas)"]
        List[HotelListPage]
        Create[HotelCreatePage]
        Edit[HotelEditPage]
        Detail[HotelDetailPage]
    end

    subgraph features["src/features (formularios y tablas)"]
        HotelForm["HotelForm<br/>React Hook Form"]
        RoomForm["RoomForm<br/>React Hook Form"]
        RoomsTable
    end

    subgraph schemas["src/schemas (Zod)"]
        hotelSchema["hotelSchema(configuredRooms)"]
        roomSchema["roomSchema({ roomTypes, available })"]
    end

    subgraph lib["src/lib"]
        roomsLib["rooms.ts<br/>allowedAccommodations · assignableRooms · isCombinationTaken"]
        serverErrors["serverErrors.ts<br/>applyServerErrors: 422 → setError"]
    end

    subgraph queries["src/queries (TanStack Query)"]
        qHotels["useHotels · useHotel<br/>useCreateHotel · useUpdateHotel · useDeleteHotel"]
        qRooms["useCreateRoom · useUpdateRoom · useDeleteRoom"]
        qCatalogs["useCities · useRoomTypes"]
    end

    subgraph api["src/api (capa tipada)"]
        apiFns["hotels.ts · rooms.ts · catalogs.ts"]
        client["client.ts<br/>request() · ApiError"]
    end

    REST[("API REST<br/>/api/v1")]

    List --> qHotels
    Create --> HotelForm
    Edit --> HotelForm
    Detail --> RoomForm
    Detail --> RoomsTable
    Detail --> qHotels
    Detail --> qRooms
    HotelForm --> hotelSchema
    HotelForm --> qHotels
    HotelForm --> qCatalogs
    HotelForm --> serverErrors
    RoomForm --> roomSchema
    RoomForm --> roomsLib
    RoomForm --> qRooms
    RoomForm --> serverErrors
    qHotels --> apiFns
    qRooms --> apiFns
    qCatalogs --> apiFns
    apiFns --> client
    client -->|"fetch JSON (VITE_API_URL)"| REST
```

- **Páginas:** leen la URL (React Router) y componen los formularios y las tablas.
- **Formularios:** validan con Zod en el navegador, con las mismas reglas que el backend. Si aun así llega un 422, `applyServerErrors` coloca cada mensaje bajo su campo.
- **Queries:** guardan los datos en caché. Los catálogos no se vuelven a pedir durante la sesión. Después de cada mutación se invalidan el detalle del hotel y los listados.
- **API:** `client.ts` arma la URL desde `VITE_API_URL` y convierte las respuestas de error en `ApiError` (con `status` y `errors`).
