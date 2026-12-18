<?php

declare(strict_types=1);

namespace Tests\Feature\Api;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\WithCatalogs;
use Tests\TestCase;

/**
 * Endpoints de solo lectura de los catálogos (criterio 5).
 */
class CatalogApiTest extends TestCase
{
    use RefreshDatabase;
    use WithCatalogs;

    public function test_lists_cities_in_alphabetical_order(): void
    {
        $response = $this->getJson('/api/v1/cities')
            ->assertOk()
            ->assertJsonStructure(['data' => [['id', 'name']]]);

        $names = array_column($response->json('data'), 'name');

        $this->assertGreaterThanOrEqual(30, count($names));
        $this->assertSame('Armenia', $names[0]);
        $this->assertSame('Yopal', end($names));
        $this->assertContains('San Andrés', $names);
    }

    public function test_lists_room_types_with_their_allowed_accommodations(): void
    {
        $response = $this->getJson('/api/v1/room-types')
            ->assertOk()
            ->assertJsonStructure(['data' => [['id', 'code', 'name', 'accommodations' => [['id', 'code', 'name']]]]]);

        $combinations = collect($response->json('data'))
            ->mapWithKeys(fn (array $type): array => [$type['code'] => array_column($type['accommodations'], 'code')])
            ->all();

        $this->assertSame([
            'STANDARD' => ['SINGLE', 'DOUBLE'],
            'JUNIOR' => ['TRIPLE', 'QUADRUPLE'],
            'SUITE' => ['SINGLE', 'DOUBLE', 'TRIPLE'],
        ], $combinations);
        $this->assertSame('Estándar', $response->json('data.0.name'));
    }

    public function test_lists_accommodations(): void
    {
        $this->getJson('/api/v1/accommodations')
            ->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('data.0', ['id' => $this->accommodationId('SINGLE'), 'code' => 'SINGLE', 'name' => 'Sencilla'])
            ->assertJsonPath('data.3.name', 'Cuádruple');
    }

    public function test_catalogs_are_read_only(): void
    {
        $this->postJson('/api/v1/cities', ['name' => 'Nueva'])->assertMethodNotAllowed();
        $this->putJson('/api/v1/room-types', [])->assertMethodNotAllowed();
        $this->deleteJson('/api/v1/accommodations')->assertMethodNotAllowed();
    }
}
