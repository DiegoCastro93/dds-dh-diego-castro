<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Habitaciones configuradas en cada hotel: cantidad por tipo + acomodación.
 */
return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('hotel_rooms', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('hotel_id')->constrained()->cascadeOnDelete();
            $table->foreignId('room_type_id')->constrained()->restrictOnDelete();
            $table->foreignId('accommodation_id')->constrained()->restrictOnDelete();
            $table->integer('quantity');
            $table->timestamps();

            // Un hotel no repite la combinación tipo + acomodación.
            $table->unique(['hotel_id', 'room_type_id', 'accommodation_id']);

            // Solo combinaciones permitidas (definidas en el pivote).
            $table->foreign(['room_type_id', 'accommodation_id'], 'hotel_rooms_allowed_combination_foreign')
                ->references(['room_type_id', 'accommodation_id'])
                ->on('accommodation_room_type')
                ->restrictOnDelete();
        });

        DB::statement('ALTER TABLE hotel_rooms ADD CONSTRAINT hotel_rooms_quantity_positive CHECK (quantity > 0)');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('hotel_rooms');
    }
};
