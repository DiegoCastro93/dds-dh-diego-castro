<?php

declare(strict_types=1);

namespace App\Rules;

use App\Models\Accommodation;
use App\Models\RoomType;
use Closure;
use Illuminate\Contracts\Validation\DataAwareRule;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Translation\PotentiallyTranslatedString;

/**
 * La acomodación debe estar permitida para el tipo de habitación elegido.
 *
 * Las combinaciones válidas se leen del pivote accommodation_room_type,
 * no están escritas en el código.
 */
final class AllowedAccommodation implements DataAwareRule, ValidationRule
{
    /**
     * @var array<string, mixed>
     */
    private array $data = [];

    /**
     * @param  string  $roomTypeField  Campo de la petición con el id del tipo de habitación.
     */
    public function __construct(private readonly string $roomTypeField = 'room_type_id') {}

    /**
     * Set the data under validation.
     *
     * @param  array<string, mixed>  $data
     */
    public function setData(array $data): static
    {
        $this->data = $data;

        return $this;
    }

    /**
     * Run the validation rule.
     *
     * @param  Closure(string, ?string=): PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $roomTypeId = $this->data[$this->roomTypeField] ?? null;

        // Si el tipo falta o no existe, ya lo reportan las reglas de ese campo.
        $roomType = is_numeric($roomTypeId) ? RoomType::query()->find((int) $roomTypeId) : null;

        if ($roomType === null || ! is_numeric($value)) {
            return;
        }

        $allowed = $roomType->accommodations()->orderBy('accommodations.id')->get();

        if (! $allowed->contains('id', (int) $value)) {
            $fail('messages.accommodation_not_allowed')->translate([
                'room_type' => $roomType->name,
                'allowed' => $allowed->map(fn (Accommodation $accommodation): string => $accommodation->name)->join(', '),
            ]);
        }
    }
}
