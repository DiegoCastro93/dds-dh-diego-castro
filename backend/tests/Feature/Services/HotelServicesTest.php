<?php

declare(strict_types=1);

namespace Tests\Feature\Services;

use App\Contracts\HotelRoomServiceInterface;
use App\Contracts\HotelServiceInterface;
use App\Models\Hotel;
use App\Services\HotelRoomService;
use App\Services\HotelService;
use Closure;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\Concerns\WithCatalogs;
use Tests\TestCase;

/**
 * Los servicios tienen la última palabra: repiten las reglas con el hotel
 * bloqueado y convierten los choques con índices únicos en errores 422,
 * aunque la petición no haya pasado por el FormRequest (p. ej. dos
 * peticiones simultáneas que validaron a la vez).
 */
class HotelServicesTest extends TestCase
{
    use RefreshDatabase;
    use WithCatalogs;

    public function test_services_are_resolved_through_their_interfaces(): void
    {
        $this->assertInstanceOf(HotelService::class, app(HotelServiceInterface::class));
        $this->assertInstanceOf(HotelRoomService::class, app(HotelRoomServiceInterface::class));
    }

    public function test_room_service_rejects_exceeding_the_maximum(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 10]);
        $this->addRooms($hotel, 'STANDARD', 'SINGLE', 8);

        $errors = $this->validationErrors(fn () => $this->rooms()->create($hotel, $this->roomPayload('STANDARD', 'DOUBLE', 3)));

        $this->assertArrayHasKey('quantity', $errors);
        $this->assertSame(8, $hotel->configuredRooms());
    }

    public function test_room_service_excludes_the_current_record_when_updating(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 10]);
        $room = $this->addRooms($hotel, 'STANDARD', 'SINGLE', 8);

        $updated = $this->rooms()->update($hotel, $room, $this->roomPayload('STANDARD', 'SINGLE', 10));

        $this->assertSame(10, $updated->quantity);
    }

    public function test_room_service_turns_a_repeated_combination_into_a_validation_error(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 42]);
        $this->addRooms($hotel, 'SUITE', 'DOUBLE', 2);

        $errors = $this->validationErrors(fn () => $this->rooms()->create($hotel, $this->roomPayload('SUITE', 'DOUBLE', 3)));

        $this->assertSame(['El hotel ya tiene habitaciones de ese tipo con esa acomodación.'], $errors['accommodation_id']);
        // La transacción externa sigue usable: el error se revirtió solo hasta el savepoint.
        $this->assertSame(2, $hotel->configuredRooms());
    }

    public function test_hotel_service_rejects_max_rooms_below_the_configured_rooms(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 20]);
        $this->addRooms($hotel, 'SUITE', 'DOUBLE', 15);

        $errors = $this->validationErrors(fn () => $this->hotels()->update($hotel, ['max_rooms' => 14] + $hotel->only(['name', 'address', 'city_id', 'nit'])));

        $this->assertArrayHasKey('max_rooms', $errors);
        $this->assertSame(20, $hotel->fresh()?->max_rooms);
    }

    public function test_hotel_service_turns_a_duplicated_nit_into_a_validation_error(): void
    {
        $existing = Hotel::factory()->create(['nit' => '12345678-9']);
        $data = Hotel::factory()->make(['nit' => '12345678-9'])->only(['name', 'address', 'nit', 'max_rooms']) + ['city_id' => $existing->city_id];

        $errors = $this->validationErrors(fn () => $this->hotels()->create($data));

        $this->assertSame(['Ya existe un hotel con ese NIT.'], $errors['nit']);
        $this->assertSame(1, Hotel::query()->count());
    }

    public function test_hotel_service_turns_a_duplicated_name_into_a_validation_error(): void
    {
        $existing = Hotel::factory()->create(['name' => 'Decameron Cartagena']);
        $data = Hotel::factory()->make(['name' => 'DECAMERON  CARTAGENA'])->only(['address', 'nit', 'max_rooms'])
            + ['name' => 'DECAMERON  CARTAGENA', 'city_id' => $existing->city_id];

        $errors = $this->validationErrors(fn () => $this->hotels()->create($data));

        $this->assertSame(['Ya existe un hotel con ese nombre.'], $errors['name']);
    }

    private function hotels(): HotelServiceInterface
    {
        return app(HotelServiceInterface::class);
    }

    private function rooms(): HotelRoomServiceInterface
    {
        return app(HotelRoomServiceInterface::class);
    }

    /**
     * Ejecuta la acción y devuelve los errores de la ValidationException que debe lanzar.
     *
     * @return array<string, array<int, string>>
     */
    private function validationErrors(Closure $action): array
    {
        try {
            $action();
        } catch (ValidationException $e) {
            return $e->errors();
        }

        $this->fail('Se esperaba una ValidationException.');
    }
}
