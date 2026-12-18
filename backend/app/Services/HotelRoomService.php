<?php

declare(strict_types=1);

namespace App\Services;

use App\Contracts\HotelRoomServiceInterface;
use App\Models\Hotel;
use App\Models\HotelRoom;
use App\Rules\WithinHotelCapacity;
use Closure;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Lógica de negocio de las habitaciones de un hotel.
 */
final class HotelRoomService implements HotelRoomServiceInterface
{
    /**
     * {@inheritDoc}
     */
    public function list(Hotel $hotel): Collection
    {
        return $hotel->rooms()->with(['roomType', 'accommodation'])->orderBy('id')->get();
    }

    /**
     * {@inheritDoc}
     */
    public function create(Hotel $hotel, array $data): HotelRoom
    {
        $room = $this->translateUniqueViolations(fn (): HotelRoom => DB::transaction(function () use ($hotel, $data): HotelRoom {
            $this->assertWithinCapacity($hotel, (int) $data['quantity']);

            return $hotel->rooms()->create($data);
        }));

        return $room->load(['roomType', 'accommodation']);
    }

    /**
     * {@inheritDoc}
     */
    public function update(Hotel $hotel, HotelRoom $room, array $data): HotelRoom
    {
        $this->translateUniqueViolations(fn () => DB::transaction(function () use ($hotel, $room, $data): void {
            $this->assertWithinCapacity($hotel, (int) $data['quantity'], $room);

            $room->update($data);
        }));

        return $room->load(['roomType', 'accommodation']);
    }

    /**
     * {@inheritDoc}
     */
    public function delete(HotelRoom $room): void
    {
        $room->delete();
    }

    /**
     * Bloquea el hotel hasta el final de la transacción y comprueba que la
     * cantidad cabe. Las altas y ediciones simultáneas del mismo hotel esperan
     * su turno, así que la suma no puede superar el máximo.
     *
     * @throws ValidationException
     */
    private function assertWithinCapacity(Hotel $hotel, int $quantity, ?HotelRoom $except = null): void
    {
        $locked = Hotel::query()->lockForUpdate()->findOrFail($hotel->getKey());

        $message = WithinHotelCapacity::exceededMessage($locked, $locked->configuredRooms($except), $quantity);

        if ($message !== null) {
            throw ValidationException::withMessages(['quantity' => $message]);
        }
    }

    /**
     * Convierte el choque con el índice único hotel + tipo + acomodación en un
     * error 422 sobre la acomodación.
     *
     * @template T
     *
     * @param  Closure(): T  $callback
     * @return T
     *
     * @throws ValidationException
     */
    private function translateUniqueViolations(Closure $callback): mixed
    {
        try {
            return $callback();
        } catch (UniqueConstraintViolationException $e) {
            if (str_contains($e->getMessage(), 'hotel_rooms_hotel_id_room_type_id_accommodation_id_unique')) {
                throw ValidationException::withMessages([
                    'accommodation_id' => __('validation.custom.accommodation_id.unique'),
                ]);
            }

            throw $e;
        }
    }
}
