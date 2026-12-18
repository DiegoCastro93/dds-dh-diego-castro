<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\Hotel;
use App\Rules\NotBelowConfiguredRooms;
use App\Rules\UniqueHotelName;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * Valida los datos para crear (POST) o editar (PUT) un hotel.
 */
class HotelRequest extends FormRequest
{
    /**
     * No hay autenticación: cualquiera puede gestionar hoteles.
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
        $hotel = $this->hotel();

        return [
            'name' => ['bail', 'required', 'string', 'max:150', new UniqueHotelName($hotel)],
            'address' => ['required', 'string', 'max:255'],
            'city_id' => ['bail', 'required', 'integer', 'exists:cities,id'],
            'nit' => ['bail', 'required', 'string', 'regex:/^\d{5,10}-\d$/D', Rule::unique('hotels', 'nit')->ignore($hotel)],
            'max_rooms' => ['bail', 'required', 'integer', 'min:1', 'max:10000', new NotBelowConfiguredRooms($hotel)],
        ];
    }

    /**
     * Hotel que se está editando, o null al crear.
     */
    public function hotel(): ?Hotel
    {
        $hotel = $this->route('hotel');

        return $hotel instanceof Hotel ? $hotel : null;
    }

    /**
     * Normaliza el nombre (recorta y colapsa espacios) y el NIT antes de validar,
     * para que la unicidad se compruebe sobre el valor que se va a guardar.
     */
    protected function prepareForValidation(): void
    {
        $this->merge(array_filter([
            'name' => is_string($this->input('name')) ? Str::squish($this->input('name')) : null,
            'nit' => is_string($this->input('nit')) ? trim($this->input('nit')) : null,
        ], fn (?string $value): bool => $value !== null));
    }
}
