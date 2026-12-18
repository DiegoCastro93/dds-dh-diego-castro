<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\Hotel;
use App\Models\HotelRoom;
use App\Rules\AllowedAccommodation;
use App\Rules\WithinHotelCapacity;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Valida los datos para agregar (POST) o editar (PUT) habitaciones de un hotel.
 */
class HotelRoomRequest extends FormRequest
{
    /**
     * No hay autenticación: cualquiera puede gestionar habitaciones.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, ValidationRule|string|object>>
     */
    public function rules(): array
    {
        /** @var Hotel $hotel */
        $hotel = $this->route('hotel');
        $room = $this->room();

        return [
            'quantity' => ['bail', 'required', 'integer', 'min:1', 'max:10000', new WithinHotelCapacity($hotel, $room)],
            'room_type_id' => ['bail', 'required', 'integer', 'exists:room_types,id'],
            'accommodation_id' => [
                'bail',
                'required',
                'integer',
                'exists:accommodations,id',
                new AllowedAccommodation,
                Rule::unique('hotel_rooms', 'accommodation_id')
                    ->where('hotel_id', $hotel->id)
                    ->where('room_type_id', (int) $this->input('room_type_id'))
                    ->ignore($room),
            ],
        ];
    }

    /**
     * Registro de habitaciones que se está editando, o null al crear.
     */
    public function room(): ?HotelRoom
    {
        $room = $this->route('room');

        return $room instanceof HotelRoom ? $room : null;
    }
}
