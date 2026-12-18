<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\HotelRoom;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Habitaciones de un hotel con su tipo y acomodación.
 *
 * @mixin HotelRoom
 */
class HotelRoomResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'hotel_id' => $this->hotel_id,
            'quantity' => $this->quantity,
            'room_type' => RoomTypeResource::make($this->whenLoaded('roomType')),
            'accommodation' => AccommodationResource::make($this->whenLoaded('accommodation')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
