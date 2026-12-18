<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Habitaciones de un hotel: cantidad de un tipo con una acomodación.
 *
 * @property int $id
 * @property int $hotel_id
 * @property int $room_type_id
 * @property int $accommodation_id
 * @property int $quantity
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['room_type_id', 'accommodation_id', 'quantity'])]
class HotelRoom extends Model
{
    /**
     * Hotel al que pertenecen las habitaciones.
     *
     * @return BelongsTo<Hotel, $this>
     */
    public function hotel(): BelongsTo
    {
        return $this->belongsTo(Hotel::class);
    }

    /**
     * Tipo de habitación.
     *
     * @return BelongsTo<RoomType, $this>
     */
    public function roomType(): BelongsTo
    {
        return $this->belongsTo(RoomType::class);
    }

    /**
     * Acomodación de las habitaciones.
     *
     * @return BelongsTo<Accommodation, $this>
     */
    public function accommodation(): BelongsTo
    {
        return $this->belongsTo(Accommodation::class);
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'hotel_id' => 'integer',
            'room_type_id' => 'integer',
            'accommodation_id' => 'integer',
            'quantity' => 'integer',
        ];
    }
}
