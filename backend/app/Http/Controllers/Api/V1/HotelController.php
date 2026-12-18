<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Contracts\HotelServiceInterface;
use App\Http\Controllers\Controller;
use App\Http\Requests\HotelRequest;
use App\Http\Requests\IndexHotelRequest;
use App\Http\Resources\HotelResource;
use App\Models\Hotel;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

/**
 * CRUD de hoteles.
 */
class HotelController extends Controller
{
    public function __construct(private readonly HotelServiceInterface $hotels) {}

    /**
     * GET /api/v1/hotels — listado paginado, con búsqueda por nombre.
     */
    public function index(IndexHotelRequest $request): AnonymousResourceCollection
    {
        return HotelResource::collection($this->hotels->paginate($request->search(), $request->perPage()));
    }

    /**
     * POST /api/v1/hotels — crea un hotel (201).
     */
    public function store(HotelRequest $request): JsonResponse
    {
        $hotel = $this->hotels->create($request->validated());

        return HotelResource::make($hotel)->response()->setStatusCode(Response::HTTP_CREATED);
    }

    /**
     * GET /api/v1/hotels/{hotel} — detalle con habitaciones y total configurado.
     */
    public function show(Hotel $hotel): HotelResource
    {
        return HotelResource::make($this->hotels->details($hotel));
    }

    /**
     * PUT /api/v1/hotels/{hotel} — edita un hotel.
     */
    public function update(HotelRequest $request, Hotel $hotel): HotelResource
    {
        return HotelResource::make($this->hotels->update($hotel, $request->validated()));
    }

    /**
     * DELETE /api/v1/hotels/{hotel} — elimina el hotel y sus habitaciones (204).
     */
    public function destroy(Hotel $hotel): Response
    {
        $this->hotels->delete($hotel);

        return response()->noContent();
    }
}
