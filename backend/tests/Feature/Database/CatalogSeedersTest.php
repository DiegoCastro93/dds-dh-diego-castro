<?php

declare(strict_types=1);

namespace Tests\Feature\Database;

use App\Models\Accommodation;
use App\Models\City;
use App\Models\Hotel;
use App\Models\HotelRoom;
use App\Models\RoomType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * Verifica que los seeders carguen los catálogos y el hotel de ejemplo.
 */
class CatalogSeedersTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Siembra dentro de la transacción de cada test: RefreshDatabase solo
     * siembra en la migración inicial, compartida por todas las clases.
     */
    protected function setUp(): void
    {
        parent::setUp();

        $this->seed();
    }

    public function test_room_types_allow_exactly_the_configured_accommodations(): void
    {
        $combinations = RoomType::query()
            ->with('accommodations')
            ->get()
            ->mapWithKeys(fn (RoomType $type): array => [
                $type->code => $type->accommodations->pluck('code')->sort()->values()->all(),
            ])
            ->sortKeys()
            ->all();

        $this->assertSame([
            'JUNIOR' => ['QUADRUPLE', 'TRIPLE'],
            'STANDARD' => ['DOUBLE', 'SINGLE'],
            'SUITE' => ['DOUBLE', 'SINGLE', 'TRIPLE'],
        ], $combinations);
        $this->assertSame(7, DB::table('accommodation_room_type')->count());
    }

    public function test_catalog_names_are_in_spanish(): void
    {
        $this->assertSame(
            ['DOUBLE' => 'Doble', 'QUADRUPLE' => 'Cuádruple', 'SINGLE' => 'Sencilla', 'TRIPLE' => 'Triple'],
            Accommodation::query()->orderBy('code')->pluck('name', 'code')->all(),
        );
        $this->assertSame(
            ['JUNIOR' => 'Junior', 'STANDARD' => 'Estándar', 'SUITE' => 'Suite'],
            RoomType::query()->orderBy('code')->pluck('name', 'code')->all(),
        );
    }

    public function test_cities_include_main_colombian_cities_and_decameron_destinations(): void
    {
        $this->assertGreaterThanOrEqual(30, City::query()->count());

        foreach (['Bogotá', 'Medellín', 'Cartagena', 'San Andrés', 'Santa Marta', 'Barú', 'Quimbaya'] as $name) {
            $this->assertDatabaseHas('cities', ['name' => $name]);
        }
    }

    public function test_demo_seeder_creates_the_example_hotel_at_full_capacity(): void
    {
        $hotel = Hotel::query()->with(['city', 'rooms.roomType', 'rooms.accommodation'])->sole();

        $this->assertSame('DECAMERON CARTAGENA', $hotel->name);
        $this->assertSame('CALLE 23 58-25', $hotel->address);
        $this->assertSame('Cartagena', $hotel->city->name);
        $this->assertSame('12345678-9', $hotel->nit);
        $this->assertSame(42, $hotel->max_rooms);
        $this->assertSame(42, $hotel->rooms->sum('quantity'));

        $rooms = $hotel->rooms
            ->map(fn (HotelRoom $room): array => [$room->quantity, $room->roomType->code, $room->accommodation->code])
            ->sortByDesc(0)
            ->values()
            ->all();

        $this->assertSame([
            [25, 'STANDARD', 'SINGLE'],
            [12, 'JUNIOR', 'TRIPLE'],
            [5, 'STANDARD', 'DOUBLE'],
        ], $rooms);
    }

    public function test_seeders_can_run_again_without_duplicating_data(): void
    {
        $tables = ['cities', 'room_types', 'accommodations', 'accommodation_room_type', 'hotels', 'hotel_rooms'];
        $before = array_map(fn (string $table): int => DB::table($table)->count(), $tables);

        $this->seed();

        $after = array_map(fn (string $table): int => DB::table($table)->count(), $tables);
        $this->assertSame($before, $after);
    }
}
