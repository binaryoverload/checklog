import type { NotificationPayload, NotificationSubjectType, NotificationType } from "../domain/notifications.ts"

export type NotificationDto = {
  id: string
  memberId: string
  type: NotificationType
  payload: NotificationPayload
  subjectType: NotificationSubjectType
  subjectId: string
  readAt: string | null
  createdAt: string
  createdBy: string
  updatedAt: string
}
