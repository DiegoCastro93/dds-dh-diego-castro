<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Accommodation;
use Illuminate\Database\Seeder;

/**
 * Carga el catálogo de acomodaciones.
 */
class AccommodationSeeder extends Seeder
{
    /**
     * Código => nombre visible.
     *
     * @var array<string, string>
     */
    private const ACCOMMODATIONS = [
        'SINGLE' => 'Sencilla',
        'DOUBLE' => 'Doble',
        'TRIPLE' => 'Triple',
        'QUADRUPLE' => 'Cuádruple',
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        foreach (self::ACCOMMODATIONS as $code => $name) {
            Accommodation::query()->updateOrCreate(['code' => $code], ['name' => $name]);
        }
    }
}
