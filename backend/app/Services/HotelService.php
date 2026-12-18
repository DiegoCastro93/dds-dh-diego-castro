<?php

declare(strict_types=1);

namespace App\Services;

use App\Contracts\HotelServiceInterface;
use App\Models\Hotel;
use Closure;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Lógica de negocio de los hoteles.
 */
final class HotelService implements HotelServiceInterface
{
    /**
     * {@inheritDoc}
     */
    public function paginate(?string $search, int $perPage): LengthAwarePaginator
    {
        return Hotel::query()
            ->with('city')
            ->withSum('rooms', 'quantity')
            ->when($search, fn (Builder $query, string $search) => $query->whereLike('name', '%'.$this->escapeLike($search).'%'))
            ->orderBy('name')
            ->orderBy('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * {@inheritDoc}
     */
    public function details(Hotel $hotel): Hotel
    {
        return $hotel
            ->load([
                'city',
                'rooms' => fn (HasMany $query) => $query->with(['roomType', 'accommodation'])->orderBy('id'),
            ])
            ->loadSum('rooms', 'quantity');
    }

    /**
     * {@inheritDoc}
     */
    public function create(array $data): Hotel
    {
        $hotel = $this->translateUniqueViolations(
            fn (): Hotel => DB::transaction(fn (): Hotel => Hotel::query()->create($data)),
        );

        return $this->details($hotel);
    }

    /**
     * {@inheritDoc}
     */
    public function update(Hotel $hotel, array $data): Hotel
    {
        $this->translateUniqueViolations(fn () => DB::transaction(function () use ($hotel, $data): void {
            // Con el hotel bloqueado nadie agrega habitaciones mientras se revisa el nuevo máximo.
            $configured = Hotel::query()->lockForUpdate()->findOrFail($hotel->getKey())->configuredRooms();

            if ((int) $data['max_rooms'] < $configured) {
                throw ValidationException::withMessages([
                    'max_rooms' => __('messages.max_rooms_below_configured', ['configured' => $configured]),
                ]);
            }

            $hotel->update($data);
        }));

        return $this->details($hotel);
    }

    /**
     * {@inheritDoc}
     */
    public function delete(Hotel $hotel): void
    {
        $hotel->delete();
    }

    /**
     * Convierte el choque con un índice único (dos peticiones simultáneas que
     * pasaron la validación) en un error 422 sobre el campo correspondiente.
     *
     * @template T
     *
     * @param  Closure(): T  $callback
     * @return T
     *
     * @throws ValidationException
     */
    private function translateUniqueViolations(Closure $callback): mixed
    {
        try {
            return $callback();
        } catch (UniqueConstraintViolationException $e) {
            throw match (true) {
                str_contains($e->getMessage(), 'hotels_nit_unique') => ValidationException::withMessages(['nit' => __('validation.custom.nit.unique')]),
                str_contains($e->getMessage(), 'hotels_name_lower_unique') => ValidationException::withMessages(['name' => __('messages.hotel_name_taken')]),
                default => $e,
            };
        }
    }

    /**
     * Escapa los comodines de LIKE para buscar el texto literal.
     */
    private function escapeLike(string $value): string
    {
        return str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $value);
    }
}
