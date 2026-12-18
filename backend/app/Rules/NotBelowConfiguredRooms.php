<?php

declare(strict_types=1);

namespace App\Rules;

use App\Models\Hotel;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Translation\PotentiallyTranslatedString;

/**
 * El máximo de habitaciones de un hotel no puede quedar por debajo de las
 * habitaciones que ya tiene configuradas.
 */
final class NotBelowConfiguredRooms implements ValidationRule
{
    /**
     * @param  Hotel|null  $hotel  Hotel que se está editando (null al crear).
     */
    public function __construct(private readonly ?Hotel $hotel) {}

    /**
     * Run the validation rule.
     *
     * @param  Closure(string, ?string=): PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if ($this->hotel === null || ! is_numeric($value)) {
            return;
        }

        $configured = $this->hotel->configuredRooms();

        if ((int) $value < $configured) {
            $fail('messages.max_rooms_below_configured')->translate(['configured' => $configured]);
        }
    }
}
