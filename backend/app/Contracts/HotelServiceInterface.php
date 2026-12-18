<?php

declare(strict_types=1);

namespace App\Contracts;

use App\Models\Hotel;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Validation\ValidationException;

/**
 * Casos de uso de los hoteles.
 */
interface HotelServiceInterface
{
    /**
     * Lista paginada de hoteles con su ciudad y total de habitaciones configuradas.
     *
     * @param  string|null  $search  Texto a buscar en el nombre (sin distinguir mayúsculas).
     * @return LengthAwarePaginator<int, Hotel>
     */
    public function paginate(?string $search, int $perPage): LengthAwarePaginator;

    /**
     * Carga el detalle del hotel: ciudad, habitaciones y total configurado.
     */
    public function details(Hotel $hotel): Hotel;

    /**
     * Crea un hotel.
     *
     * @param  array<string, mixed>  $data  Datos validados.
     *
     * @throws ValidationException Si el nombre o el NIT ya existen.
     */
    public function create(array $data): Hotel;

    /**
     * Edita un hotel.
     *
     * @param  array<string, mixed>  $data  Datos validados.
     *
     * @throws ValidationException Si el nombre o el NIT ya existen, o si el máximo
     *                             queda por debajo de las habitaciones configuradas.
     */
    public function update(Hotel $hotel, array $data): Hotel;

    /**
     * Elimina un hotel y, en cascada, sus habitaciones.
     */
    public function delete(Hotel $hotel): void;
}
