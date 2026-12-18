<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\CityResource;
use App\Models\City;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Catálogo de ciudades (solo lectura).
 */
class CityController extends Controller
{
    /**
     * GET /api/v1/cities — ciudades ordenadas por nombre.
     */
    public function __invoke(): AnonymousResourceCollection
    {
        return CityResource::collection(City::query()->orderBy('name')->get());
    }
}
