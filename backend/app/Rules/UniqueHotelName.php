<?php

declare(strict_types=1);

namespace App\Rules;

use App\Models\Hotel;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Support\Str;
use Illuminate\Translation\PotentiallyTranslatedString;

/**
 * El nombre del hotel es único sin distinguir mayúsculas ni espacios
 * repetidos (mismo criterio que el índice único sobre lower(name)).
 */
final class UniqueHotelName implements ValidationRule
{
    /**
     * @param  Hotel|null  $ignore  Hotel que se está editando.
     */
    public function __construct(private readonly ?Hotel $ignore = null) {}

    /**
     * Run the validation rule.
     *
     * @param  Closure(string, ?string=): PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value)) {
            return;
        }

        $taken = Hotel::query()
            ->whereRaw('lower(name) = lower(?)', [Str::squish($value)])
            ->when($this->ignore, fn ($query) => $query->whereKeyNot($this->ignore->getKey()))
            ->exists();

        if ($taken) {
            $fail('messages.hotel_name_taken')->translate();
        }
    }
}
