<?php

declare(strict_types=1);

/*
 * API business messages (fallback locale).
 */
return [
    'not_found' => 'Resource not found.',
    'hotel_name_taken' => 'A hotel with that name already exists.',
    'accommodation_not_allowed' => 'The accommodation is not allowed for the :room_type room type. Allowed: :allowed.',
    'capacity_exceeded' => 'The quantity exceeds the hotel maximum: :configured of :max rooms are configured and only :available are available.',
    'max_rooms_below_configured' => 'The maximum number of rooms cannot be lower than the :configured rooms already configured.',
];
