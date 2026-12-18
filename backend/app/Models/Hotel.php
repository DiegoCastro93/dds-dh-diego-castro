<?php

declare(strict_types=1);

namespace App\Models;

use Database\Factories\HotelFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * Hotel de la compañía con sus datos tributarios y capacidad máxima.
 *
 * @property int $id
 * @property string $name
 * @property string $address
 * @property int $city_id
 * @property string $nit
 * @property int $max_rooms
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'address', 'city_id', 'nit', 'max_rooms'])]
class Hotel extends Model
{
    /** @use HasFactory<HotelFactory> */
    use HasFactory;

    /**
     * Ciudad donde está ubicado el hotel.
     *
     * @return BelongsTo<City, $this>
     */
    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    /**
     * Habitaciones configuradas en el hotel.
     *
     * @return HasMany<HotelRoom, $this>
     */
    public function rooms(): HasMany
    {
        return $this->hasMany(HotelRoom::class);
    }

    /**
     * Total de habitaciones configuradas, opcionalmente sin contar un registro
     * (el que se está editando).
     */
    public function configuredRooms(?HotelRoom $except = null): int
    {
        return (int) $this->rooms()
            ->when($except, fn ($query) => $query->whereKeyNot($except->getKey()))
            ->sum('quantity');
    }

    /**
     * Recorta y colapsa los espacios del nombre antes de guardarlo.
     *
     * @return Attribute<string, string>
     */
    protected function name(): Attribute
    {
        return Attribute::make(set: fn (string $value): string => Str::squish($value));
    }

    /**
     * Recorta los espacios del NIT antes de guardarlo.
     *
     * @return Attribute<string, string>
     */
    protected function nit(): Attribute
    {
        return Attribute::make(set: fn (string $value): string => trim($value));
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'city_id' => 'integer',
            'max_rooms' => 'integer',
        ];
    }
}
