<?php

declare(strict_types=1);

namespace Tests\Feature\Api;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Detrás del balanceador de la plataforma la petición llega por HTTP con las
 * cabeceras X-Forwarded-*. Las URLs que genera la API deben usar el esquema y
 * el host originales que ve el navegador.
 */
class TrustedProxiesTest extends TestCase
{
    use RefreshDatabase;

    public function test_pagination_links_use_the_scheme_and_host_forwarded_by_the_proxy(): void
    {
        $this->getJson('http://localhost/api/v1/hotels', [
            'X-Forwarded-Proto' => 'https',
            'X-Forwarded-Host' => 'api.decameron.example',
            'X-Forwarded-Port' => '443',
        ])
            ->assertOk()
            ->assertJsonPath('links.first', 'https://api.decameron.example/api/v1/hotels?page=1')
            ->assertJsonPath('meta.path', 'https://api.decameron.example/api/v1/hotels');
    }

    public function test_without_proxy_headers_the_request_url_is_used(): void
    {
        $this->getJson('http://localhost/api/v1/hotels')
            ->assertOk()
            ->assertJsonPath('links.first', 'http://localhost/api/v1/hotels?page=1');
    }
}
