<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Contracts\HotelRoomServiceInterface;
use App\Http\Controllers\Controller;
use App\Http\Requests\HotelRoomRequest;
use App\Http\Resources\HotelRoomResource;
use App\Models\Hotel;
use App\Models\HotelRoom;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

/**
 * Habitaciones de un hotel. Las rutas usan scoped binding: una habitación
 * de otro hotel responde 404.
 */
class HotelRoomController extends Controller
{
    public function __construct(private readonly HotelRoomServiceInterface $rooms) {}

    /**
     * GET /api/v1/hotels/{hotel}/rooms — habitaciones configuradas.
     */
    public function index(Hotel $hotel): AnonymousResourceCollection
    {
        return HotelRoomResource::collection($this->rooms->list($hotel));
    }

    /**
     * POST /api/v1/hotels/{hotel}/rooms — agrega habitaciones (201).
     */
    public function store(HotelRoomRequest $request, Hotel $hotel): JsonResponse
    {
        $room = $this->rooms->create($hotel, $request->validated());

        return HotelRoomResource::make($room)->response()->setStatusCode(Response::HTTP_CREATED);
    }

    /**
     * PUT /api/v1/hotels/{hotel}/rooms/{room} — edita un registro de habitaciones.
     */
    public function update(HotelRoomRequest $request, Hotel $hotel, HotelRoom $room): HotelRoomResource
    {
        return HotelRoomResource::make($this->rooms->update($hotel, $room, $request->validated()));
    }

    /**
     * DELETE /api/v1/hotels/{hotel}/rooms/{room} — elimina un registro de habitaciones (204).
     */
    public function destroy(Hotel $hotel, HotelRoom $room): Response
    {
        $this->rooms->delete($room);

        return response()->noContent();
    }
}
