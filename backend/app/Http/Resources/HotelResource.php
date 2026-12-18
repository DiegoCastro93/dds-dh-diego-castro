<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Hotel;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Hotel con su ciudad y total de habitaciones configuradas; en el detalle
 * incluye además las habitaciones.
 *
 * Requiere `withSum('rooms', 'quantity')` o `loadSum('rooms', 'quantity')`.
 *
 * @mixin Hotel
 */
class HotelResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $configured = (int) $this->rooms_sum_quantity;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'address' => $this->address,
            'nit' => $this->nit,
            'max_rooms' => $this->max_rooms,
            'rooms_configured' => $configured,
            'rooms_available' => max(0, $this->max_rooms - $configured),
            'city' => CityResource::make($this->whenLoaded('city')),
            'rooms' => HotelRoomResource::collection($this->whenLoaded('rooms')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
