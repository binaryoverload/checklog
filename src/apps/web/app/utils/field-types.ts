import type { FieldType } from "@checklog/shared/domain"

export const fieldTypeDisplay = {
  text: { label: "Text", icon: "i-lucide-text-cursor-input" },
  number: { label: "Number", icon: "i-lucide-hash" },
  date: { label: "Date", icon: "i-lucide-calendar" },
  dropdown: { label: "Dropdown", icon: "i-lucide-list" },
  checkbox: { label: "Checkbox", icon: "i-lucide-check" },
} satisfies Record<FieldType, { label: string, icon: string }>
