<?php

declare(strict_types=1);

namespace Tests\Concerns;

use App\Models\Accommodation;
use App\Models\Hotel;
use App\Models\HotelRoom;
use App\Models\RoomType;
use Database\Seeders\CatalogSeeder;

/**
 * Siembra los catálogos dentro de la transacción de cada test y ofrece
 * atajos para trabajar con habitaciones por código de tipo y acomodación.
 *
 * Usar junto con RefreshDatabase: setUpWithCatalogs() corre después de él.
 */
trait WithCatalogs
{
    /**
     * Siembra ciudades, acomodaciones y tipos de habitación.
     */
    protected function setUpWithCatalogs(): void
    {
        $this->seed(CatalogSeeder::class);
    }

    /**
     * Id del tipo de habitación con ese código (STANDARD, JUNIOR, SUITE).
     */
    protected function roomTypeId(string $code): int
    {
        return RoomType::query()->where('code', $code)->valueOrFail('id');
    }

    /**
     * Id de la acomodación con ese código (SINGLE, DOUBLE, TRIPLE, QUADRUPLE).
     */
    protected function accommodationId(string $code): int
    {
        return Accommodation::query()->where('code', $code)->valueOrFail('id');
    }

    /**
     * Cuerpo de petición para agregar o editar habitaciones.
     *
     * @return array{quantity: int, room_type_id: int, accommodation_id: int}
     */
    protected function roomPayload(string $roomType, string $accommodation, int $quantity): array
    {
        return [
            'quantity' => $quantity,
            'room_type_id' => $this->roomTypeId($roomType),
            'accommodation_id' => $this->accommodationId($accommodation),
        ];
    }

    /**
     * Agrega habitaciones directamente en la BD, sin pasar por la API.
     */
    protected function addRooms(Hotel $hotel, string $roomType, string $accommodation, int $quantity): HotelRoom
    {
        return $hotel->rooms()->create($this->roomPayload($roomType, $accommodation, $quantity));
    }
}
