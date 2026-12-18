<?php

declare(strict_types=1);

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/**
 * Siembra todos los catálogos (ciudades, acomodaciones y tipos de habitación).
 */
class CatalogSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->call([
            CitySeeder::class,
            AccommodationSeeder::class,
            RoomTypeSeeder::class,
        ]);
    }
}
