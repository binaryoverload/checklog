import { queryOptions, useQuery } from "@tanstack/vue-query"

import { useActiveOrganizationId } from "~/queries/members.ts"

export function teamsQueryOptions(authClient: AuthClient, organizationId: string) {
  return queryOptions({
    queryKey: ["organizations", organizationId, "teams"],
    queryFn: async () => unwrap(await authClient.organization.listTeams({ query: { organizationId } })) ?? [],
  })
}

export function useTeamsQuery() {
  const { $authClient } = useNuxtApp()
  const organizationId = useActiveOrganizationId()
  const query = useQuery(computed(() => ({
    ...teamsQueryOptions($authClient, organizationId.value ?? ""),
    enabled: organizationId.value !== null,
  })))
  onServerPrefetch(query.suspense)
  return query
}
