<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Accommodation;
use App\Models\City;
use App\Models\Hotel;
use App\Models\RoomType;
use Illuminate\Database\Seeder;

/**
 * Crea el hotel de ejemplo con sus habitaciones (42 de 42).
 *
 * Requiere los seeders de catálogos.
 */
class DemoSeeder extends Seeder
{
    /**
     * Habitaciones del hotel de ejemplo: [cantidad, tipo, acomodación].
     *
     * @var list<array{int, string, string}>
     */
    private const ROOMS = [
        [25, 'STANDARD', 'SINGLE'],
        [12, 'JUNIOR', 'TRIPLE'],
        [5, 'STANDARD', 'DOUBLE'],
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $hotel = Hotel::query()->firstOrCreate(
            ['nit' => '12345678-9'],
            [
                'name' => 'DECAMERON CARTAGENA',
                'address' => 'CALLE 23 58-25',
                'city_id' => City::query()->where('name', 'Cartagena')->valueOrFail('id'),
                'max_rooms' => 42,
            ],
        );

        $roomTypeIds = RoomType::query()->pluck('id', 'code');
        $accommodationIds = Accommodation::query()->pluck('id', 'code');

        foreach (self::ROOMS as [$quantity, $roomType, $accommodation]) {
            $hotel->rooms()->updateOrCreate(
                [
                    'room_type_id' => $roomTypeIds[$roomType],
                    'accommodation_id' => $accommodationIds[$accommodation],
                ],
                ['quantity' => $quantity],
            );
        }
    }
}
