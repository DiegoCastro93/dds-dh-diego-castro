<?php

declare(strict_types=1);

namespace App\Rules;

use App\Models\Hotel;
use App\Models\HotelRoom;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Translation\PotentiallyTranslatedString;

/**
 * La cantidad de habitaciones no puede hacer que el total configurado supere
 * el máximo del hotel. Al editar, el registro actual no cuenta en la suma.
 *
 * Es la validación previa para el usuario; HotelRoomService repite el cálculo
 * con el hotel bloqueado para cubrir peticiones simultáneas.
 */
final class WithinHotelCapacity implements ValidationRule
{
    /**
     * @param  Hotel  $hotel  Hotel al que se agregan las habitaciones.
     * @param  HotelRoom|null  $except  Registro que se está editando.
     */
    public function __construct(
        private readonly Hotel $hotel,
        private readonly ?HotelRoom $except = null,
    ) {}

    /**
     * Run the validation rule.
     *
     * @param  Closure(string, ?string=): PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_numeric($value)) {
            return;
        }

        $message = self::exceededMessage($this->hotel, $this->hotel->configuredRooms($this->except), (int) $value);

        if ($message !== null) {
            $fail($message);
        }
    }

    /**
     * Mensaje de error si agregar `$quantity` a `$configured` supera el máximo
     * del hotel, o null si cabe.
     */
    public static function exceededMessage(Hotel $hotel, int $configured, int $quantity): ?string
    {
        if ($configured + $quantity <= $hotel->max_rooms) {
            return null;
        }

        return __('messages.capacity_exceeded', [
            'configured' => $configured,
            'max' => $hotel->max_rooms,
            'available' => max(0, $hotel->max_rooms - $configured),
        ]);
    }
}
