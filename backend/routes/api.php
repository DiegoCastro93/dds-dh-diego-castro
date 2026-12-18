<?php

declare(strict_types=1);

use App\Http\Controllers\Api\V1\AccommodationController;
use App\Http\Controllers\Api\V1\CityController;
use App\Http\Controllers\Api\V1\HotelController;
use App\Http\Controllers\Api\V1\HotelRoomController;
use App\Http\Controllers\Api\V1\RoomTypeController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    // Catálogos (solo lectura; se cargan con seeders).
    Route::get('cities', CityController::class);
    Route::get('room-types', RoomTypeController::class);
    Route::get('accommodations', AccommodationController::class);

    Route::apiResource('hotels', HotelController::class);

    // Scoped binding: una habitación de otro hotel responde 404.
    Route::apiResource('hotels.rooms', HotelRoomController::class)
        ->except('show')
        ->scoped();
});
