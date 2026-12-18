<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\City;
use App\Models\Hotel;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Fábrica de hoteles para tests.
 *
 * @extends Factory<Hotel>
 */
class HotelFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => 'Hotel '.fake()->unique()->company(),
            'address' => fake()->streetAddress(),
            'city_id' => City::factory(),
            'nit' => fake()->unique()->numerify('########-#'),
            'max_rooms' => fake()->numberBetween(10, 100),
        ];
    }
}
