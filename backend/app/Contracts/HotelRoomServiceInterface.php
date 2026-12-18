<?php

declare(strict_types=1);

namespace App\Contracts;

use App\Models\Hotel;
use App\Models\HotelRoom;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Validation\ValidationException;

/**
 * Casos de uso de las habitaciones de un hotel.
 */
interface HotelRoomServiceInterface
{
    /**
     * Habitaciones configuradas en el hotel, con su tipo y acomodación.
     *
     * @return Collection<int, HotelRoom>
     */
    public function list(Hotel $hotel): Collection;

    /**
     * Agrega habitaciones al hotel sin superar su máximo.
     *
     * @param  array<string, mixed>  $data  Datos validados.
     *
     * @throws ValidationException Si se supera el máximo o la combinación ya existe.
     */
    public function create(Hotel $hotel, array $data): HotelRoom;

    /**
     * Edita un registro de habitaciones sin superar el máximo del hotel
     * (el registro actual no cuenta en la suma).
     *
     * @param  array<string, mixed>  $data  Datos validados.
     *
     * @throws ValidationException Si se supera el máximo o la combinación ya existe.
     */
    public function update(Hotel $hotel, HotelRoom $room, array $data): HotelRoom;

    /**
     * Elimina un registro de habitaciones.
     */
    public function delete(HotelRoom $room): void;
}
