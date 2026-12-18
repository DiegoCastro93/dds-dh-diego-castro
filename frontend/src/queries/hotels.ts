import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createHotel, deleteHotel, getHotel, listHotels, updateHotel } from '@/api/hotels'
import type { HotelInput, HotelListParams } from '@/api/types'
import { queryKeys } from './keys'

/** Listado paginado; mantiene la página anterior visible mientras carga la siguiente. */
export function useHotels(params: HotelListParams) {
  return useQuery({
    queryKey: queryKeys.hotelList(params),
    queryFn: ({ signal }) => listHotels(params, signal),
    placeholderData: keepPreviousData,
  })
}

export function useHotel(id: number) {
  return useQuery({
    queryKey: queryKeys.hotel(id),
    queryFn: ({ signal }) => getHotel(id, signal),
    enabled: Number.isInteger(id) && id > 0,
  })
}

export function useCreateHotel() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: HotelInput) => createHotel(input),
    onSuccess: (hotel) => {
      queryClient.setQueryData(queryKeys.hotel(hotel.id), hotel)
      return queryClient.invalidateQueries({ queryKey: [...queryKeys.hotels, 'list'] })
    },
  })
}

export function useUpdateHotel(id: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: HotelInput) => updateHotel(id, input),
    onSuccess: (hotel) => {
      queryClient.setQueryData(queryKeys.hotel(id), hotel)
      return queryClient.invalidateQueries({ queryKey: [...queryKeys.hotels, 'list'] })
    },
  })
}

export function useDeleteHotel() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => deleteHotel(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.hotel(id) })
      return queryClient.invalidateQueries({ queryKey: [...queryKeys.hotels, 'list'] })
    },
  })
}
