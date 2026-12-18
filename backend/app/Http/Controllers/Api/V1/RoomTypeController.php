<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\RoomTypeResource;
use App\Models\RoomType;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Catálogo de tipos de habitación con sus acomodaciones permitidas (solo lectura).
 */
class RoomTypeController extends Controller
{
    /**
     * GET /api/v1/room-types — tipos con las acomodaciones que admite cada uno.
     */
    public function __invoke(): AnonymousResourceCollection
    {
        $roomTypes = RoomType::query()
            ->with(['accommodations' => fn (BelongsToMany $query) => $query->orderBy('accommodations.id')])
            ->orderBy('id')
            ->get();

        return RoomTypeResource::collection($roomTypes);
    }
}
