<?php

declare(strict_types=1);

namespace Tests\Feature\Api;

use App\Models\City;
use App\Models\Hotel;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\WithCatalogs;
use Tests\TestCase;

/**
 * CRUD de hoteles: criterio 1 (máximo no menor a lo configurado) y
 * criterio 2 (sin hoteles repetidos), más códigos HTTP y mensajes.
 */
class HotelApiTest extends TestCase
{
    use RefreshDatabase;
    use WithCatalogs;

    private const URL = '/api/v1/hotels';

    // ----- Listado -----

    public function test_index_lists_hotels_with_city_and_configured_rooms(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 20]);
        $this->addRooms($hotel, 'STANDARD', 'SINGLE', 5);
        Hotel::factory()->count(2)->create();

        $response = $this->getJson(self::URL)
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonStructure([
                'data' => [['id', 'name', 'address', 'nit', 'max_rooms', 'rooms_configured', 'rooms_available', 'city' => ['id', 'name']]],
                'links' => ['first', 'last', 'prev', 'next'],
                'meta' => ['current_page', 'last_page', 'per_page', 'total'],
            ])
            ->assertJsonMissingPath('data.0.rooms');

        $item = collect($response->json('data'))->firstWhere('id', $hotel->id);
        $this->assertSame(5, $item['rooms_configured']);
        $this->assertSame(15, $item['rooms_available']);
    }

    public function test_index_is_paginated(): void
    {
        Hotel::factory()->count(3)->create();

        $this->getJson(self::URL.'?per_page=2')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.last_page', 2);

        $this->getJson(self::URL.'?per_page=2&page=2')->assertJsonCount(1, 'data');
    }

    public function test_index_orders_hotels_by_name(): void
    {
        foreach (['Decameron Barú', 'Aquarium', 'Caribe'] as $name) {
            Hotel::factory()->create(['name' => $name]);
        }

        $names = array_column($this->getJson(self::URL)->json('data'), 'name');

        $this->assertSame(['Aquarium', 'Caribe', 'Decameron Barú'], $names);
    }

    public function test_index_rejects_invalid_pagination_parameters(): void
    {
        $this->getJson(self::URL.'?per_page=51')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['per_page' => 'El campo resultados por página no debe ser mayor que 50.']);
    }

    public function test_index_searches_by_name_ignoring_case(): void
    {
        foreach (['Decameron Cartagena', 'Decameron Barú', 'Hotel Caribe'] as $name) {
            Hotel::factory()->create(['name' => $name]);
        }

        $this->getJson(self::URL.'?search=DECAMERON')->assertJsonCount(2, 'data');
        $this->getJson(self::URL.'?search=barú')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Decameron Barú');
    }

    public function test_index_search_treats_wildcards_literally(): void
    {
        Hotel::factory()->create(['name' => 'Hotel 100% Caribe']);
        Hotel::factory()->create(['name' => 'Hotel Caribe']);

        $this->getJson(self::URL.'?search='.urlencode('%'))
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Hotel 100% Caribe');
    }

    // ----- Crear -----

    public function test_store_creates_a_hotel_and_normalizes_the_name(): void
    {
        $payload = $this->payload(['name' => '  Decameron   San Andrés ']);

        $this->postJson(self::URL, $payload)
            ->assertCreated()
            ->assertJsonPath('data.name', 'Decameron San Andrés')
            ->assertJsonPath('data.city.id', $payload['city_id'])
            ->assertJsonPath('data.max_rooms', 42)
            ->assertJsonPath('data.rooms_configured', 0)
            ->assertJsonPath('data.rooms_available', 42)
            ->assertJsonPath('data.rooms', []);

        $this->assertDatabaseHas('hotels', ['name' => 'Decameron San Andrés', 'nit' => $payload['nit']]);
    }

    public function test_store_accepts_the_example_nit_without_checking_the_verification_digit(): void
    {
        $this->postJson(self::URL, $this->payload(['nit' => '12345678-9']))->assertCreated();
    }

    public function test_store_requires_every_field_with_messages_in_spanish(): void
    {
        $this->postJson(self::URL, [])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'El campo nombre es obligatorio. (y 4 errores más)')
            ->assertJsonValidationErrors([
                'name' => 'El campo nombre es obligatorio.',
                'address' => 'El campo dirección es obligatorio.',
                'city_id' => 'El campo ciudad es obligatorio.',
                'nit' => 'El campo NIT es obligatorio.',
                'max_rooms' => 'El campo número máximo de habitaciones es obligatorio.',
            ]);
    }

    #[DataProvider('invalidNits')]
    public function test_store_rejects_a_nit_with_invalid_format(string $nit): void
    {
        $this->postJson(self::URL, $this->payload(['nit' => $nit]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nit' => 'El NIT debe tener entre 5 y 10 dígitos']);
    }

    /**
     * @return array<string, array{string}>
     */
    public static function invalidNits(): array
    {
        return [
            'menos de 5 dígitos' => ['1234-5'],
            'más de 10 dígitos' => ['12345678901-2'],
            'sin guion' => ['123456789'],
            'dos dígitos de verificación' => ['12345678-12'],
            'con letras' => ['ABCDEFGH-1'],
            'con puntos' => ['12.345.678-9'],
        ];
    }

    public function test_store_rejects_a_name_that_differs_only_in_case_and_spaces(): void
    {
        Hotel::factory()->create(['name' => 'Decameron Cartagena']);

        $this->postJson(self::URL, $this->payload(['name' => '  DECAMERON   cartagena ']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name' => 'Ya existe un hotel con ese nombre.']);
    }

    public function test_store_rejects_a_duplicated_nit(): void
    {
        Hotel::factory()->create(['nit' => '12345678-9']);

        $this->postJson(self::URL, $this->payload(['nit' => ' 12345678-9 ']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nit' => 'Ya existe un hotel con ese NIT.']);
    }

    public function test_store_rejects_an_unknown_city(): void
    {
        $this->postJson(self::URL, $this->payload(['city_id' => 999999]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['city_id' => 'El valor seleccionado en ciudad no es válido.']);
    }

    /**
     * @param  int|string  $maxRooms
     */
    #[DataProvider('invalidMaxRooms')]
    public function test_store_rejects_an_invalid_max_rooms(mixed $maxRooms): void
    {
        $this->postJson(self::URL, $this->payload(['max_rooms' => $maxRooms]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['max_rooms']);
    }

    /**
     * @return array<string, array{int|string}>
     */
    public static function invalidMaxRooms(): array
    {
        return [
            'cero' => [0],
            'negativo' => [-1],
            'texto' => ['muchas'],
            'decimal' => ['10.5'],
            'excesivo' => [10001],
        ];
    }

    public function test_api_errors_are_json_even_without_accept_header(): void
    {
        // Sin "Accept: application/json" Laravel redirigiría (302) por defecto.
        $this->post(self::URL, [])
            ->assertStatus(422)
            ->assertHeader('Content-Type', 'application/json')
            ->assertJsonValidationErrors(['name', 'nit']);

        $this->get(self::URL.'/999999')
            ->assertNotFound()
            ->assertExactJson(['message' => 'Recurso no encontrado.']);
    }

    // ----- Detalle -----

    public function test_show_returns_the_hotel_with_its_rooms_and_configured_total(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 42]);
        $this->addRooms($hotel, 'STANDARD', 'SINGLE', 25);
        $this->addRooms($hotel, 'JUNIOR', 'TRIPLE', 12);
        $this->addRooms($hotel, 'STANDARD', 'DOUBLE', 5);

        $this->getJson(self::URL.'/'.$hotel->id)
            ->assertOk()
            ->assertJsonPath('data.id', $hotel->id)
            ->assertJsonPath('data.rooms_configured', 42)
            ->assertJsonPath('data.rooms_available', 0)
            ->assertJsonCount(3, 'data.rooms')
            ->assertJsonPath('data.rooms.0.quantity', 25)
            ->assertJsonPath('data.rooms.0.room_type.code', 'STANDARD')
            ->assertJsonPath('data.rooms.0.accommodation.name', 'Sencilla')
            ->assertJsonStructure(['data' => ['city' => ['id', 'name'], 'rooms' => [['id', 'hotel_id', 'quantity', 'room_type', 'accommodation']]]]);
    }

    public function test_show_returns_404_with_a_spanish_message(): void
    {
        $this->getJson(self::URL.'/999999')
            ->assertNotFound()
            ->assertExactJson(['message' => 'Recurso no encontrado.']);
    }

    // ----- Editar -----

    public function test_update_edits_the_hotel(): void
    {
        $hotel = Hotel::factory()->create();
        $payload = $this->payload(['name' => 'Decameron Santa Marta', 'max_rooms' => 80]);

        $this->putJson(self::URL.'/'.$hotel->id, $payload)
            ->assertOk()
            ->assertJsonPath('data.name', 'Decameron Santa Marta')
            ->assertJsonPath('data.nit', $payload['nit'])
            ->assertJsonPath('data.max_rooms', 80);

        $this->assertDatabaseHas('hotels', ['id' => $hotel->id, 'name' => 'Decameron Santa Marta', 'max_rooms' => 80]);
    }

    public function test_update_can_keep_its_own_name_and_nit(): void
    {
        $hotel = Hotel::factory()->create(['name' => 'Decameron Cartagena', 'nit' => '12345678-9']);

        $this->putJson(self::URL.'/'.$hotel->id, $this->payload(['name' => 'DECAMERON CARTAGENA', 'nit' => '12345678-9']))
            ->assertOk()
            ->assertJsonPath('data.name', 'DECAMERON CARTAGENA');
    }

    public function test_update_rejects_the_nit_of_another_hotel(): void
    {
        Hotel::factory()->create(['nit' => '12345678-9']);
        $hotel = Hotel::factory()->create();

        $this->putJson(self::URL.'/'.$hotel->id, $this->payload(['nit' => '12345678-9']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nit' => 'Ya existe un hotel con ese NIT.']);
    }

    public function test_update_rejects_the_name_of_another_hotel(): void
    {
        Hotel::factory()->create(['name' => 'Decameron Cartagena']);
        $hotel = Hotel::factory()->create();

        $this->putJson(self::URL.'/'.$hotel->id, $this->payload(['name' => 'decameron cartagena']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name' => 'Ya existe un hotel con ese nombre.']);
    }

    public function test_update_rejects_max_rooms_below_the_configured_rooms(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 20]);
        $this->addRooms($hotel, 'SUITE', 'DOUBLE', 15);

        $this->putJson(self::URL.'/'.$hotel->id, $this->payload(['max_rooms' => 14]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'max_rooms' => 'El número máximo de habitaciones no puede ser menor que las 15 ya configuradas.',
            ]);

        $this->assertSame(20, $hotel->fresh()?->max_rooms);
    }

    public function test_update_allows_max_rooms_equal_to_the_configured_rooms(): void
    {
        $hotel = Hotel::factory()->create(['max_rooms' => 20]);
        $this->addRooms($hotel, 'SUITE', 'DOUBLE', 15);

        $this->putJson(self::URL.'/'.$hotel->id, $this->payload(['max_rooms' => 15]))
            ->assertOk()
            ->assertJsonPath('data.max_rooms', 15)
            ->assertJsonPath('data.rooms_available', 0);
    }

    public function test_update_returns_404_for_an_unknown_hotel(): void
    {
        $this->putJson(self::URL.'/999999', $this->payload())->assertNotFound();
    }

    // ----- Eliminar -----

    public function test_destroy_deletes_the_hotel_and_its_rooms(): void
    {
        $hotel = Hotel::factory()->create();
        $this->addRooms($hotel, 'STANDARD', 'SINGLE', 5);

        $this->deleteJson(self::URL.'/'.$hotel->id)->assertNoContent();

        $this->assertModelMissing($hotel);
        $this->assertDatabaseCount('hotel_rooms', 0);
    }

    public function test_destroy_returns_404_for_an_unknown_hotel(): void
    {
        $this->deleteJson(self::URL.'/999999')->assertNotFound();
    }

    /**
     * Cuerpo válido para crear o editar un hotel.
     *
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function payload(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Decameron Barú',
            'address' => 'Km 13 vía Barú',
            'city_id' => City::query()->where('name', 'Barú')->valueOrFail('id'),
            'nit' => '900123456-1',
            'max_rooms' => 42,
        ], $overrides);
    }
}
