<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Combinaciones permitidas de tipo de habitación + acomodación.
 *
 * Las reglas de combinación viven aquí como datos; `hotel_rooms` las referencia
 * con una llave foránea compuesta para que la BD rechace combinaciones inválidas.
 */
return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('accommodation_room_type', function (Blueprint $table): void {
            $table->foreignId('room_type_id')->constrained()->restrictOnDelete();
            $table->foreignId('accommodation_id')->constrained()->restrictOnDelete();

            $table->primary(['room_type_id', 'accommodation_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('accommodation_room_type');
    }
};
