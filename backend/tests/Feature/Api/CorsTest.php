<?php

declare(strict_types=1);

namespace Tests\Feature\Api;

use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * CORS: solo los orígenes de FRONTEND_URL pueden llamar a la API desde el
 * navegador. phpunit.xml define dos, separados por coma; el segundo con espacios
 * y "/" final, como se escribiría por error al pegar una URL en un panel.
 */
class CorsTest extends TestCase
{
    public function test_frontend_url_accepts_several_origins_ignoring_spaces_and_trailing_slashes(): void
    {
        $this->assertSame(['http://localhost:5173', 'http://127.0.0.1:5173'], config('cors.allowed_origins'));
    }

    #[DataProvider('allowedOrigins')]
    public function test_allows_the_configured_origins(string $origin): void
    {
        $this->getJson('/api/v1/hotels/999999', ['Origin' => $origin])
            ->assertHeader('Access-Control-Allow-Origin', $origin);
    }

    /**
     * @return array<string, array{string}>
     */
    public static function allowedOrigins(): array
    {
        return [
            'localhost' => ['http://localhost:5173'],
            '127.0.0.1' => ['http://127.0.0.1:5173'],
        ];
    }

    public function test_does_not_allow_other_origins(): void
    {
        $response = $this->getJson('/api/v1/hotels/999999', ['Origin' => 'https://otro-sitio.example']);

        $this->assertNotSame('https://otro-sitio.example', $response->headers->get('Access-Control-Allow-Origin'));
        $this->assertNotSame('*', $response->headers->get('Access-Control-Allow-Origin'));
    }

    public function test_answers_preflight_requests_from_the_frontend(): void
    {
        $response = $this->call('OPTIONS', '/api/v1/hotels', server: [
            'HTTP_ORIGIN' => 'http://localhost:5173',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'PUT',
            'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'content-type',
        ]);

        $response->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
        $this->assertStringContainsString('PUT', (string) $response->headers->get('Access-Control-Allow-Methods'));
    }
}
