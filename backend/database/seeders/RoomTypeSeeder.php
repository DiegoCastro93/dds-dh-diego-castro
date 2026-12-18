<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Accommodation;
use App\Models\RoomType;
use Illuminate\Database\Seeder;

/**
 * Carga los tipos de habitación y sus acomodaciones permitidas.
 *
 * Requiere que AccommodationSeeder se haya ejecutado antes.
 */
class RoomTypeSeeder extends Seeder
{
    /**
     * Tabla de combinaciones permitidas: código => nombre y acomodaciones.
     *
     * @var array<string, array{name: string, accommodations: list<string>}>
     */
    private const ROOM_TYPES = [
        'STANDARD' => ['name' => 'Estándar', 'accommodations' => ['SINGLE', 'DOUBLE']],
        'JUNIOR' => ['name' => 'Junior', 'accommodations' => ['TRIPLE', 'QUADRUPLE']],
        'SUITE' => ['name' => 'Suite', 'accommodations' => ['SINGLE', 'DOUBLE', 'TRIPLE']],
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        foreach (self::ROOM_TYPES as $code => $data) {
            $roomType = RoomType::query()->updateOrCreate(['code' => $code], ['name' => $data['name']]);

            $accommodationIds = Accommodation::query()
                ->whereIn('code', $data['accommodations'])
                ->pluck('id');

            $roomType->accommodations()->sync($accommodationIds);
        }
    }
}
