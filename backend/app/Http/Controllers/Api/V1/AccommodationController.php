<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\AccommodationResource;
use App\Models\Accommodation;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Catálogo de acomodaciones (solo lectura).
 */
class AccommodationController extends Controller
{
    /**
     * GET /api/v1/accommodations — acomodaciones en el orden del catálogo.
     */
    public function __invoke(): AnonymousResourceCollection
    {
        return AccommodationResource::collection(Accommodation::query()->orderBy('id')->get());
    }
}
