import { keepPreviousData, queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/vue-query"

import type { CreateRunBody, ListRunsQuery, PageResult, RunListItemDto, RunWithDetailsDto } from "@checklog/shared/api"

type Api = ReturnType<typeof useApi>

export const runKeys = {
  all: ["runs"] as const,
  lists: () => [...runKeys.all, "list"] as const,
  list: (filters: ListRunsQuery) => [...runKeys.lists(), filters] as const,
  detail: (id: string) => [...runKeys.all, id] as const,
}

export const runQueries = {
  list: (api: Api, filters: ListRunsQuery) => queryOptions({
    queryKey: runKeys.list(filters),
    queryFn: ({ signal }) => api<PageResult<RunListItemDto>>("/runs", { query: filters, signal }),
    placeholderData: keepPreviousData,
  }),
  detail: (api: Api, id: string) => queryOptions({
    queryKey: runKeys.detail(id),
    queryFn: ({ signal }) => api<RunWithDetailsDto>(`/runs/${id}`, { signal }),
  }),
}

export function useRunsQuery(filters: MaybeRefOrGetter<ListRunsQuery>) {
  const api = useApi()
  const query = useQuery(computed(() => runQueries.list(api, toValue(filters))))
  onServerPrefetch(query.suspense)
  return query
}

export function useRunQuery(runId: MaybeRefOrGetter<string>) {
  const api = useApi()
  const query = useQuery(computed(() => runQueries.detail(api, toValue(runId))))
  onServerPrefetch(query.suspense)
  return query
}

export function useStartRunMutation() {
  const api = useApi()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateRunBody) => api<RunWithDetailsDto>("/runs", { method: "POST", body }),
    onSuccess: (run) => {
      queryClient.setQueryData(runKeys.detail(run.id), run)
      return queryClient.invalidateQueries({ queryKey: runKeys.lists() })
    },
  })
}
