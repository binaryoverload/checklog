<script setup lang="ts">
import type { NavigationMenuItem } from "@nuxt/ui"

const route = useRoute()

function isInSection(path: string) {
  return route.path === path || route.path.startsWith(`${path}/`)
}

const main = computed<NavigationMenuItem[]>(() => ([
  { label: "Home", icon: "i-lucide-house", to: "/" },
  { label: "Runs", icon: "i-lucide-list-checks", to: "/runs", active: isInSection("/runs") },
  { label: "Templates", icon: "i-lucide-file-stack", to: "/templates", active: isInSection("/templates") },
  { label: "Approvals", icon: "i-lucide-badge-check", to: "/approvals", active: isInSection("/approvals") },
  { label: "Notifications", icon: "i-lucide-bell", to: "/notifications", active: isInSection("/notifications") },
]))

const organization = computed<NavigationMenuItem[]>(() => ([
  { label: "Members", icon: "i-lucide-users", to: "/members", active: isInSection("/members") },
  { label: "Groups", icon: "i-lucide-users-round", to: "/groups", active: isInSection("/groups") },
]))

const activeOrganization = useActiveOrganization()

useHead(computed(() => ({
  title: route.meta.title ? `Checklog - ${route.meta.title}` : "Checklog",
})))
</script>

<template>
  <UDashboardGroup unit="rem">
    <UDashboardSidebar
      collapsible
      resizable
      :ui="{ footer: 'border-t border-default' }"
    >
      <template #header="{ collapsed }">
        <AppOrganizationSwitcher :collapsed="collapsed" />
      </template>

      <template #default="{ collapsed }">
        <UNavigationMenu
          :collapsed="collapsed"
          :items="main"
          orientation="vertical"
          tooltip
        />
        <UNavigationMenu
          :collapsed="collapsed"
          :items="organization"
          orientation="vertical"
          tooltip
          class="mt-auto"
        />
      </template>

      <template #footer="{ collapsed }">
        <AppUserMenu :collapsed="collapsed" />
      </template>
    </UDashboardSidebar>

    <UDashboardPanel>
      <template #header>
        <UDashboardNavbar :title="route.meta.title ?? 'Checklog'">
          <template #leading>
            <UDashboardSidebarCollapse />
          </template>
        </UDashboardNavbar>
      </template>

      <template #body>
        <AppSelectOrganizationScreen v-if="!activeOrganization?.id && route.meta.organization !== 'none'" />
        <slot v-else />
      </template>
    </UDashboardPanel>
  </UDashboardGroup>
</template>
