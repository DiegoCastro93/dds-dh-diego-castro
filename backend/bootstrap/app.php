<?php

declare(strict_types=1);

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // En producción la app solo recibe tráfico a través del balanceador de la
        // plataforma (Laravel Cloud), que termina HTTPS y reenvía la petición por HTTP.
        // Confiar en sus cabeceras X-Forwarded-* permite que Laravel sepa que la
        // petición original fue HTTPS y genere las URLs (p. ej. la paginación) con https.
        $middleware->trustProxies(at: '*');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Todo error de api/* responde JSON, aunque falte "Accept: application/json".
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request): bool => $request->is('api/*') || $request->expectsJson(),
        );

        // 404 (ruta o modelo inexistente) con mensaje en español y sin exponer la clase del modelo.
        $exceptions->render(function (NotFoundHttpException $e, Request $request) {
            if ($request->is('api/*')) {
                return response()->json(['message' => __('messages.not_found')], 404);
            }

            return null;
        });
    })->create();
