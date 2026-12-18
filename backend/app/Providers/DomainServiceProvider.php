<?php

declare(strict_types=1);

namespace App\Providers;

use App\Contracts\HotelRoomServiceInterface;
use App\Contracts\HotelServiceInterface;
use App\Services\HotelRoomService;
use App\Services\HotelService;
use Illuminate\Support\ServiceProvider;

/**
 * Enlaza las interfaces de los servicios de negocio con sus implementaciones.
 */
final class DomainServiceProvider extends ServiceProvider
{
    /**
     * Servicios sin estado: una instancia por petición basta.
     *
     * @var array<class-string, class-string>
     */
    public array $singletons = [
        HotelServiceInterface::class => HotelService::class,
        HotelRoomServiceInterface::class => HotelRoomService::class,
    ];
}
