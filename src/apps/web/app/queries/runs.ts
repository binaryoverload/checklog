import { keepPreviousData, queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/vue-query"
import type { QueryClient } from "@tanstack/vue-query"

import type { ApprovalDecisionBody, CreateRunBody, ListRunsQuery, PageResult, RunListItemDto, RunWithDetailsDto } from "@checklog/shared/api"
import type { FieldValue } from "@checklog/shared/domain"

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

// Step actions return the whole run. A refetch already under way could still hold the old one, so it's cancelled first
async function setRunDetail(queryClient: QueryClient, run: RunWithDetailsDto) {
  await queryClient.cancelQueries({ queryKey: runKeys.detail(run.id) })
  queryClient.setQueryData(runKeys.detail(run.id), run)
}

async function storeUpdatedRun(queryClient: QueryClient, run: RunWithDetailsDto) {
  await setRunDetail(queryClient, run)
  await queryClient.invalidateQueries({ queryKey: runKeys.lists() })
}

// A refusal usually means the run has changed since it was loaded, such as someone else completing the step
async function refreshRefusedRun(queryClient: QueryClient, error: Error, runId: string) {
  if (error instanceof ApiError) await queryClient.invalidateQueries({ queryKey: runKeys.detail(runId) })
}

// Saves only the fields in `values`, by key; a null value clears its field
export function useSaveStepValuesMutation(runId: MaybeRefOrGetter<string>) {
  const api = useApi()
  const queryClient = useQueryClient()
  return useMutation(computed(() => ({
    // Saves to a run go one at a time, so an older response can't replace a newer one in the cache
    scope: { id: `run-values-${toValue(runId)}` },
    mutationFn: ({ stepId, values }: { stepId: string, values: Record<string, FieldValue | null> }) =>
      api<RunWithDetailsDto>(`/runs/${toValue(runId)}/steps/${stepId}/values`, { method: "PUT", body: { values } }),
    // The run lists don't show field values, so they aren't refreshed
    onSuccess: (run: RunWithDetailsDto) => setRunDetail(queryClient, run),
    onError: (error: ApiError) => refreshRefusedRun(queryClient, error, toValue(runId)),
  })))
}

export function useCompleteStepMutation() {
  const api = useApi()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (params: { runId: string, stepId: string }) =>
      api<RunWithDetailsDto>(`/runs/${params.runId}/steps/${params.stepId}/complete`, { method: "POST" }),
    onSuccess: run => storeUpdatedRun(queryClient, run),
    onError: (error, { runId }) => refreshRefusedRun(queryClient, error, runId),
  })
}

export function useSkipStepMutation() {
  const api = useApi()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ runId, stepId, reason }: { runId: string, stepId: string, reason: string }) =>
      api<RunWithDetailsDto>(`/runs/${runId}/steps/${stepId}/skip`, { method: "POST", body: { reason } }),
    onSuccess: run => storeUpdatedRun(queryClient, run),
    onError: (error, { runId }) => refreshRefusedRun(queryClient, error, runId),
  })
}

export function useDecideApprovalMutation() {
  const api = useApi()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ approvalId, body }: { runId: string, approvalId: string, body: ApprovalDecisionBody }) =>
      api<RunWithDetailsDto>(`/approvals/${approvalId}/decisions`, { method: "POST", body }),
    onSuccess: run => storeUpdatedRun(queryClient, run),
    onError: (error, { runId }) => refreshRefusedRun(queryClient, error, runId),
  })
}
