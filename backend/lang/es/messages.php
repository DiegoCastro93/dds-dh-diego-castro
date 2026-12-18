<?php

declare(strict_types=1);

/*
 * Mensajes de negocio de la API.
 */
return [
    'not_found' => 'Recurso no encontrado.',
    'hotel_name_taken' => 'Ya existe un hotel con ese nombre.',
    'accommodation_not_allowed' => 'La acomodación no está permitida para el tipo :room_type. Permitidas: :allowed.',
    'capacity_exceeded' => 'La cantidad supera el máximo del hotel: hay :configured de :max habitaciones configuradas y solo quedan :available disponibles.',
    'max_rooms_below_configured' => 'El número máximo de habitaciones no puede ser menor que las :configured ya configuradas.',
];
