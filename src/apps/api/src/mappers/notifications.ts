import type { Notification } from "@/util/types.ts"
import type { NotificationDto } from "@checklog/shared/api"

export function toNotificationDto(row: Notification): NotificationDto {
  return {
    id: row.id,
    memberId: row.memberId,
    type: row.type,
    payload: row.payload,
    subjectType: row.subjectType,
    subjectId: row.subjectId,
    readAt: row.readAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    createdBy: row.createdBy,
    updatedAt: row.updatedAt.toISOString(),
  }
}
