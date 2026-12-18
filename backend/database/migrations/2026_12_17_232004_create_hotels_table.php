<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Hoteles de la compañía con sus datos tributarios y capacidad máxima.
 */
return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('hotels', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 150);
            $table->string('address', 255);
            $table->foreignId('city_id')->index()->constrained()->restrictOnDelete();
            $table->string('nit', 12)->unique();
            $table->integer('max_rooms');
            $table->timestamps();
        });

        // Nombre único sin distinguir mayúsculas.
        DB::statement('CREATE UNIQUE INDEX hotels_name_lower_unique ON hotels (lower(name))');

        DB::statement('ALTER TABLE hotels ADD CONSTRAINT hotels_max_rooms_positive CHECK (max_rooms > 0)');
        DB::statement("ALTER TABLE hotels ADD CONSTRAINT hotels_nit_format CHECK (nit ~ '^\\d{5,10}-\\d$')");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('hotels');
    }
};
