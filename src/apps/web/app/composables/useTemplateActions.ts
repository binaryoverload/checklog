import type { TemplateDto } from "@checklog/shared/api"
import { useArchiveTemplateMutation, useRestoreTemplateMutation } from "~/queries/templates.ts"

export function useTemplateActions(template: MaybeRefOrGetter<TemplateDto | undefined>) {
  const confirm = useConfirm()
  const toast = useToast()
  const archiveMutation = useArchiveTemplateMutation()
  const restoreMutation = useRestoreTemplateMutation()

  return {
    archiveMutation,
    restoreMutation,
    archiveTemplate: async () => {
      const current = toValue(template)
      if (!current) return
      const confirmed = await confirm({
        title: "Archive template?",
        description: [
          `Are you sure you would like to archive the template '${current.name}'?`,
          `This will also archive all of the template's schedules.`,
        ],
        confirmLabel: "Archive",
        color: "error",
      })
      if (confirmed) {
        archiveMutation.mutate(current.id, {
          onSuccess: () => toast.add({ title: "Template archived" }),
        })
      }
    },
    restoreTemplate: () => {
      const current = toValue(template)
      if (!current) return
      restoreMutation.mutate(current.id, {
        onSuccess: () => toast.add({ title: "Template restored" }),
      })
    },
  }
}
