import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createHotelRoom, deleteHotelRoom, updateHotelRoom } from '@/api/rooms'
import type { HotelRoomInput } from '@/api/types'
import { queryKeys } from './keys'

/**
 * Mutaciones de habitaciones. Cualquier cambio altera el total configurado,
 * así que se refrescan el detalle del hotel y los listados.
 */
function useInvalidateHotel(hotelId: number) {
  const queryClient = useQueryClient()

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.hotel(hotelId) }),
      queryClient.invalidateQueries({ queryKey: [...queryKeys.hotels, 'list'] }),
    ])
}

export function useCreateRoom(hotelId: number) {
  const invalidate = useInvalidateHotel(hotelId)

  return useMutation({
    mutationFn: (input: HotelRoomInput) => createHotelRoom(hotelId, input),
    onSuccess: invalidate,
  })
}

export function useUpdateRoom(hotelId: number) {
  const invalidate = useInvalidateHotel(hotelId)

  return useMutation({
    mutationFn: ({ roomId, input }: { roomId: number; input: HotelRoomInput }) => updateHotelRoom(hotelId, roomId, input),
    onSuccess: invalidate,
  })
}

export function useDeleteRoom(hotelId: number) {
  const invalidate = useInvalidateHotel(hotelId)

  return useMutation({
    mutationFn: (roomId: number) => deleteHotelRoom(hotelId, roomId),
    onSuccess: invalidate,
  })
}
