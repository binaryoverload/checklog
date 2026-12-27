import { queryOptions, useQuery } from "@tanstack/vue-query"

import type { ListSchedulesQuery, ScheduleDto } from "@checklog/shared/api"

type Api = ReturnType<typeof useApi>

export const scheduleKeys = {
  all: ["schedules"] as const,
  lists: () => [...scheduleKeys.all, "list"] as const,
  list: (filters: ListSchedulesQuery) => [...scheduleKeys.lists(), filters] as const,
}

export const scheduleQueries = {
  list: (api: Api, filters: ListSchedulesQuery) => queryOptions({
    queryKey: scheduleKeys.list(filters),
    queryFn: ({ signal }) => api<ScheduleDto[]>("/schedules", { query: filters, signal }),
  }),
}

export function useSchedulesQuery(filters: MaybeRefOrGetter<ListSchedulesQuery>) {
  const api = useApi()
  const query = useQuery(computed(() => scheduleQueries.list(api, toValue(filters))))
  onServerPrefetch(query.suspense)
  return query
}
