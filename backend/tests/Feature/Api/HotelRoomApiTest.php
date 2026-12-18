<?php

declare(strict_types=1);

namespace Tests\Feature\Api;

use App\Models\Hotel;
use App\Models\HotelRoom;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\WithCatalogs;
use Tests\TestCase;

/**
 * Habitaciones de un hotel: criterio 1 (no superar el máximo), criterio 3
 * (sin combinaciones repetidas), criterio 4 (solo combinaciones permitidas)
 * y scoped binding.
 */
class HotelRoomApiTest extends TestCase
{
    use RefreshDatabase;
    use WithCatalogs;

    public function test_index_lists_only_the_rooms_of_the_hotel(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 42]);
        $this->addRooms($hotel, 'STANDARD', 'SINGLE', 25);
        $this->addRooms($hotel, 'JUNIOR', 'TRIPLE', 12);
        $this->addRooms(Hotel::factory()->create(), 'SUITE', 'DOUBLE', 3);

        $this->getJson($this->url($hotel))
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonStructure(['data' => [['id', 'hotel_id', 'quantity', 'room_type' => ['id', 'code', 'name'], 'accommodation' => ['id', 'code', 'name']]]])
            ->assertJsonPath('data.1.room_type.name', 'Junior')
            ->assertJsonPath('data.1.accommodation.name', 'Triple');
    }

    public function test_index_returns_404_for_an_unknown_hotel(): void
    {
        $this->getJson('/api/v1/hotels/999999/rooms')->assertNotFound();
    }

    // ----- Criterio 1: capacidad -----

    public function test_store_adds_rooms_within_capacity(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 42]);

        $this->postJson($this->url($hotel), $this->roomPayload('STANDARD', 'SINGLE', 25))
            ->assertCreated()
            ->assertJsonPath('data.hotel_id', $hotel->id)
            ->assertJsonPath('data.quantity', 25)
            ->assertJsonPath('data.room_type.code', 'STANDARD')
            ->assertJsonPath('data.accommodation.code', 'SINGLE');

        $this->assertSame(25, $hotel->configuredRooms());
    }

    public function test_store_allows_reaching_exactly_the_maximum(): void
    {
        $hotel = $this->exampleHotelWithoutDoubles();

        $this->postJson($this->url($hotel), $this->roomPayload('STANDARD', 'DOUBLE', 5))->assertCreated();

        $this->assertSame(42, $hotel->configuredRooms());
    }

    public function test_store_rejects_exceeding_the_maximum(): void
    {
        $hotel = $this->exampleHotelWithoutDoubles();

        $this->postJson($this->url($hotel), $this->roomPayload('STANDARD', 'DOUBLE', 6))
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'quantity' => 'La cantidad supera el máximo del hotel: hay 37 de 42 habitaciones configuradas y solo quedan 5 disponibles.',
            ]);

        $this->assertSame(37, $hotel->configuredRooms());
    }

    public function test_update_excludes_the_current_record_from_the_sum(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 10]);
        $room = $this->addRooms($hotel, 'STANDARD', 'SINGLE', 8);

        $this->putJson($this->url($hotel, $room), $this->roomPayload('STANDARD', 'SINGLE', 10))
            ->assertOk()
            ->assertJsonPath('data.quantity', 10);
    }

    public function test_update_rejects_exceeding_the_maximum_counting_the_other_records(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 10]);
        $room = $this->addRooms($hotel, 'STANDARD', 'SINGLE', 8);
        $this->addRooms($hotel, 'STANDARD', 'DOUBLE', 2);

        $this->putJson($this->url($hotel, $room), $this->roomPayload('STANDARD', 'SINGLE', 9))
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'quantity' => 'La cantidad supera el máximo del hotel: hay 2 de 10 habitaciones configuradas y solo quedan 8 disponibles.',
            ]);

        $this->assertSame(8, $room->fresh()?->quantity);
    }

    // ----- Criterio 3: combinación repetida -----

    public function test_store_rejects_a_repeated_combination_in_the_same_hotel(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 42]);
        $this->addRooms($hotel, 'STANDARD', 'SINGLE', 5);

        $this->postJson($this->url($hotel), $this->roomPayload('STANDARD', 'SINGLE', 3))
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'accommodation_id' => 'El hotel ya tiene habitaciones de ese tipo con esa acomodación.',
            ]);
    }

    public function test_store_allows_the_same_accommodation_with_another_room_type(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 42]);
        $this->addRooms($hotel, 'STANDARD', 'SINGLE', 5);

        $this->postJson($this->url($hotel), $this->roomPayload('SUITE', 'SINGLE', 3))->assertCreated();
    }

    public function test_update_can_keep_its_own_combination(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 42]);
        $room = $this->addRooms($hotel, 'SUITE', 'TRIPLE', 5);

        $this->putJson($this->url($hotel, $room), $this->roomPayload('SUITE', 'TRIPLE', 7))
            ->assertOk()
            ->assertJsonPath('data.quantity', 7);
    }

    public function test_update_rejects_the_combination_of_another_record(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 42]);
        $this->addRooms($hotel, 'STANDARD', 'SINGLE', 5);
        $room = $this->addRooms($hotel, 'STANDARD', 'DOUBLE', 5);

        $this->putJson($this->url($hotel, $room), $this->roomPayload('STANDARD', 'SINGLE', 5))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['accommodation_id']);
    }

    // ----- Criterio 4: combinaciones permitidas -----

    #[DataProvider('allowedCombinations')]
    public function test_store_accepts_every_allowed_combination(string $roomType, string $accommodation): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 42]);

        $this->postJson($this->url($hotel), $this->roomPayload($roomType, $accommodation, 1))->assertCreated();
    }

    /**
     * @return array<string, array{string, string}>
     */
    public static function allowedCombinations(): array
    {
        return [
            'Estándar Sencilla' => ['STANDARD', 'SINGLE'],
            'Estándar Doble' => ['STANDARD', 'DOUBLE'],
            'Junior Triple' => ['JUNIOR', 'TRIPLE'],
            'Junior Cuádruple' => ['JUNIOR', 'QUADRUPLE'],
            'Suite Sencilla' => ['SUITE', 'SINGLE'],
            'Suite Doble' => ['SUITE', 'DOUBLE'],
            'Suite Triple' => ['SUITE', 'TRIPLE'],
        ];
    }

    #[DataProvider('disallowedCombinations')]
    public function test_store_rejects_combinations_that_are_not_allowed(string $roomType, string $accommodation, string $message): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 42]);

        $this->postJson($this->url($hotel), $this->roomPayload($roomType, $accommodation, 1))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['accommodation_id' => $message]);

        $this->assertSame(0, $hotel->configuredRooms());
    }

    /**
     * @return array<string, array{string, string, string}>
     */
    public static function disallowedCombinations(): array
    {
        $standard = 'La acomodación no está permitida para el tipo Estándar. Permitidas: Sencilla, Doble.';
        $junior = 'La acomodación no está permitida para el tipo Junior. Permitidas: Triple, Cuádruple.';
        $suite = 'La acomodación no está permitida para el tipo Suite. Permitidas: Sencilla, Doble, Triple.';

        return [
            'Estándar Triple' => ['STANDARD', 'TRIPLE', $standard],
            'Estándar Cuádruple' => ['STANDARD', 'QUADRUPLE', $standard],
            'Junior Sencilla' => ['JUNIOR', 'SINGLE', $junior],
            'Junior Doble' => ['JUNIOR', 'DOUBLE', $junior],
            'Suite Cuádruple' => ['SUITE', 'QUADRUPLE', $suite],
        ];
    }

    public function test_update_rejects_changing_to_a_combination_that_is_not_allowed(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 42]);
        $room = $this->addRooms($hotel, 'STANDARD', 'SINGLE', 5);

        $this->putJson($this->url($hotel, $room), $this->roomPayload('STANDARD', 'QUADRUPLE', 5))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['accommodation_id']);
    }

    // ----- Validación de campos -----

    public function test_store_requires_every_field(): void
    {
        $hotel = Hotel::factory()->create();

        $this->postJson($this->url($hotel), [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'quantity' => 'El campo cantidad es obligatorio.',
                'room_type_id' => 'El campo tipo de habitación es obligatorio.',
                'accommodation_id' => 'El campo acomodación es obligatorio.',
            ]);
    }

    #[DataProvider('invalidQuantities')]
    public function test_store_rejects_an_invalid_quantity(mixed $quantity, string $message): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 42]);
        $payload = ['quantity' => $quantity] + $this->roomPayload('STANDARD', 'SINGLE', 1);

        $this->postJson($this->url($hotel), $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['quantity' => $message]);
    }

    /**
     * @return array<string, array{int|string, string}>
     */
    public static function invalidQuantities(): array
    {
        return [
            'cero' => [0, 'El campo cantidad debe ser al menos 1.'],
            'negativa' => [-3, 'El campo cantidad debe ser al menos 1.'],
            'texto' => ['diez', 'El campo cantidad debe ser un número entero.'],
        ];
    }

    public function test_store_rejects_an_unknown_room_type_or_accommodation(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 42]);

        $this->postJson($this->url($hotel), ['quantity' => 1, 'room_type_id' => 999, 'accommodation_id' => 999])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'room_type_id' => 'El valor seleccionado en tipo de habitación no es válido.',
                'accommodation_id' => 'El valor seleccionado en acomodación no es válido.',
            ]);
    }

    // ----- Scoped binding y borrado -----

    public function test_rooms_of_another_hotel_return_404(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 42]);
        $otherRoom = $this->addRooms(Hotel::factory()->create(['max_rooms' => 42]), 'STANDARD', 'SINGLE', 5);

        $this->putJson($this->url($hotel, $otherRoom), $this->roomPayload('STANDARD', 'SINGLE', 1))->assertNotFound();
        $this->deleteJson($this->url($hotel, $otherRoom))->assertNotFound();

        $this->assertModelExists($otherRoom);
        $this->assertSame(5, $otherRoom->fresh()?->quantity);
    }

    public function test_destroy_deletes_the_record(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 42]);
        $room = $this->addRooms($hotel, 'STANDARD', 'SINGLE', 5);

        $this->deleteJson($this->url($hotel, $room))->assertNoContent();

        $this->assertModelMissing($room);
    }

    /**
     * Hotel de ejemplo (máximo 42) con 25 Estándar/Sencilla y 12 Junior/Triple:
     * quedan 5 habitaciones libres.
     */
    private function exampleHotelWithoutDoubles(): Hotel
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 42]);
        $this->addRooms($hotel, 'STANDARD', 'SINGLE', 25);
        $this->addRooms($hotel, 'JUNIOR', 'TRIPLE', 12);

        return $hotel;
    }

    private function url(Hotel $hotel, ?HotelRoom $room = null): string
    {
        return "/api/v1/hotels/{$hotel->id}/rooms".($room ? "/{$room->id}" : '');
    }
}
