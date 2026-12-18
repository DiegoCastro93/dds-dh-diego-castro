<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\City;
use Illuminate\Database\Seeder;

/**
 * Carga las principales ciudades de Colombia, incluidos los destinos Decameron.
 */
class CitySeeder extends Seeder
{
    /**
     * @var list<string>
     */
    private const CITIES = [
        'Armenia',
        'Barranquilla',
        'Barú',
        'Bogotá',
        'Bucaramanga',
        'Cali',
        'Cartagena',
        'Cúcuta',
        'Florencia',
        'Girardot',
        'Ibagué',
        'Leticia',
        'Manizales',
        'Medellín',
        'Melgar',
        'Montería',
        'Neiva',
        'Pasto',
        'Pereira',
        'Popayán',
        'Quibdó',
        'Quimbaya',
        'Riohacha',
        'San Andrés',
        'Santa Marta',
        'Sincelejo',
        'Tunja',
        'Valledupar',
        'Villa de Leyva',
        'Villavicencio',
        'Yopal',
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        foreach (self::CITIES as $name) {
            City::query()->firstOrCreate(['name' => $name]);
        }
    }
}
