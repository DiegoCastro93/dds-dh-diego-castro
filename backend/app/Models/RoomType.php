<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\WithoutTimestamps;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * Tipo de habitación del catálogo (STANDARD, JUNIOR, SUITE).
 *
 * @property int $id
 * @property string $code
 * @property string $name
 */
#[Fillable(['code', 'name'])]
#[WithoutTimestamps]
class RoomType extends Model
{
    /**
     * Acomodaciones permitidas para este tipo de habitación.
     *
     * @return BelongsToMany<Accommodation, $this>
     */
    public function accommodations(): BelongsToMany
    {
        return $this->belongsToMany(Accommodation::class);
    }
}
