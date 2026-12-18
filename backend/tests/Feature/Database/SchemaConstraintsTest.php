<?php

declare(strict_types=1);

namespace Tests\Feature\Database;

use App\Models\Accommodation;
use App\Models\Hotel;
use App\Models\HotelRoom;
use App\Models\RoomType;
use Database\Seeders\CatalogSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * Verifica que la base de datos proteja las reglas de negocio por sí sola,
 * aunque falle la validación de la aplicación.
 *
 * Cada test provoca como máximo un error SQL: en PostgreSQL el primer error
 * aborta la transacción que abre RefreshDatabase.
 */
class SchemaConstraintsTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Siembra solo los catálogos, dentro de la transacción de cada test.
     */
    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(CatalogSeeder::class);
    }

    public function test_rejects_a_room_type_and_accommodation_combination_that_is_not_allowed(): void
    {
        $hotel = Hotel::factory()->create();

        $this->expectException(QueryException::class);
        $this->expectExceptionMessage('hotel_rooms_allowed_combination_foreign');

        $this->addRooms($hotel, 'STANDARD', 'TRIPLE', 1);
    }

    public function test_rejects_a_hotel_name_that_differs_only_in_case_and_spaces(): void
    {
        Hotel::factory()->create(['name' => 'Decameron Cartagena']);

        $this->expectException(QueryException::class);
        $this->expectExceptionMessage('hotels_name_lower_unique');

        Hotel::factory()->create(['name' => '  DECAMERON   cartagena ']);
    }

    public function test_rejects_a_duplicated_nit(): void
    {
        Hotel::factory()->create(['nit' => '12345678-9']);

        $this->expectException(QueryException::class);
        $this->expectExceptionMessage('hotels_nit_unique');

        Hotel::factory()->create(['nit' => '12345678-9']);
    }

    #[DataProvider('invalidNits')]
    public function test_rejects_a_nit_with_invalid_format(string $nit): void
    {
        $this->expectException(QueryException::class);
        $this->expectExceptionMessage('hotels_nit_format');

        Hotel::factory()->create(['nit' => $nit]);
    }

    /**
     * @return array<string, array{string}>
     */
    public static function invalidNits(): array
    {
        return [
            'menos de 5 dígitos' => ['1234-5'],
            'sin dígito de verificación' => ['123456789'],
            'con letras' => ['ABCDEFGH-1'],
            'dos dígitos de verificación' => ['12345678-12'],
        ];
    }

    #[DataProvider('validNits')]
    public function test_accepts_a_nit_with_valid_format(string $nit): void
    {
        Hotel::factory()->create(['nit' => $nit]);

        $this->assertDatabaseHas('hotels', ['nit' => $nit]);
    }

    /**
     * @return array<string, array{string}>
     */
    public static function validNits(): array
    {
        return [
            '5 dígitos' => ['12345-6'],
            '10 dígitos' => ['1234567890-1'],
            'ejemplo sin dígito de verificación válido' => ['12345678-9'],
        ];
    }

    #[DataProvider('nonPositiveNumbers')]
    public function test_rejects_a_hotel_without_positive_max_rooms(int $maxRooms): void
    {
        $this->expectException(QueryException::class);
        $this->expectExceptionMessage('hotels_max_rooms_positive');

        Hotel::factory()->create(['max_rooms' => $maxRooms]);
    }

    #[DataProvider('nonPositiveNumbers')]
    public function test_rejects_rooms_without_positive_quantity(int $quantity): void
    {
        $hotel = Hotel::factory()->create();

        $this->expectException(QueryException::class);
        $this->expectExceptionMessage('hotel_rooms_quantity_positive');

        $this->addRooms($hotel, 'STANDARD', 'SINGLE', $quantity);
    }

    /**
     * @return array<string, array{int}>
     */
    public static function nonPositiveNumbers(): array
    {
        return [
            'cero' => [0],
            'negativo' => [-5],
        ];
    }

    public function test_rejects_a_repeated_room_type_and_accommodation_in_the_same_hotel(): void
    {
        $hotel = Hotel::factory()->create();
        $this->addRooms($hotel, 'SUITE', 'DOUBLE', 2);

        $this->expectException(QueryException::class);
        $this->expectExceptionMessage('hotel_rooms_hotel_id_room_type_id_accommodation_id_unique');

        $this->addRooms($hotel, 'SUITE', 'DOUBLE', 3);
    }

    public function test_allows_the_same_combination_in_different_hotels(): void
    {
        $this->addRooms(Hotel::factory()->create(), 'JUNIOR', 'QUADRUPLE', 4);
        $this->addRooms(Hotel::factory()->create(), 'JUNIOR', 'QUADRUPLE', 6);

        $this->assertSame(2, HotelRoom::query()->count());
    }

    public function test_deleting_a_hotel_deletes_its_rooms(): void
    {
        $hotel = Hotel::factory()->create();
        $this->addRooms($hotel, 'STANDARD', 'SINGLE', 5);
        $this->addRooms($hotel, 'STANDARD', 'DOUBLE', 5);

        $hotel->delete();

        $this->assertDatabaseCount('hotel_rooms', 0);
    }

    public function test_hotel_name_is_trimmed_and_spaces_are_collapsed_before_saving(): void
    {
        $hotel = Hotel::factory()->create(['name' => "  Decameron \t  Barú  "]);

        $this->assertDatabaseHas('hotels', ['id' => $hotel->id, 'name' => 'Decameron Barú']);
    }

    /**
     * Agrega habitaciones a un hotel buscando el tipo y la acomodación por código.
     */
    private function addRooms(Hotel $hotel, string $roomType, string $accommodation, int $quantity): HotelRoom
    {
        return $hotel->rooms()->create([
            'room_type_id' => RoomType::query()->where('code', $roomType)->valueOrFail('id'),
            'accommodation_id' => Accommodation::query()->where('code', $accommodation)->valueOrFail('id'),
            'quantity' => $quantity,
        ]);
    }
}
