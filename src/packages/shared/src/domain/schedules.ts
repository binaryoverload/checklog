import { capitalize } from "es-toolkit"
import { DateTime } from "luxon"
import z from "zod"

import { monthName } from "../utils/date.ts"
import { joinWithAnd, ordinal } from "../utils/string.ts"
import { canonicalTimezone, isValidTimezone } from "../utils/time.ts"
import { requiredString, hasUniqueItems } from "../utils/zod.ts"

export const scheduleStatuses = ["active", "paused", "archived"] as const
export const scheduleStatusSchema = z.enum(scheduleStatuses)
export type ScheduleStatus = z.infer<typeof scheduleStatusSchema>

export const timezoneSchema = z.string()
  .refine(isValidTimezone, "Must be an IANA timezone, such as Europe/London")
  .transform(canonicalTimezone)

export const weekdays = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const
export type Weekday = typeof weekdays[number]
export function toSortedWeekdays(days: Weekday[]) {
  return days.toSorted((a, b) => weekdays.indexOf(a) - weekdays.indexOf(b))
}

export const scheduleRecurrenceSchema = z.object({
  frequency: z.enum(["yearly", "monthly", "weekly", "daily", "hourly"]),
  interval: z.number().int().min(1).default(1),
  count: z.number().int().min(1).max(1000).optional(),
  startDate: z.iso.date(),
  time: z.iso.time({ precision: -1 }),
  endDate: z.iso.date().optional(),
  weekdays: z.array(z.enum(weekdays)).max(7).refine(hasUniqueItems, { error: "Weekdays must be unique" }).optional(),
  months: z.array(z.number().int().min(1).max(12)).max(12).refine(hasUniqueItems, { error: "Months must be unique" }).optional(),
})
  .refine((data) => {
    if (data.count && data.endDate) {
      return false
    }
    return true
  }, { error: "Cannot have both count and endDate", path: ["endDate"] })
  .refine(data => !data.weekdays?.length || data.frequency === "weekly", {
    error: "Weekdays can only be chosen for weekly schedules",
    path: ["weekdays"],
  })
  .refine(data => !data.endDate || data.endDate >= data.startDate, {
    error: "End date can't be before the start date",
    path: ["endDate"],
  })

export type ScheduleRecurrence = z.infer<typeof scheduleRecurrenceSchema>

export const validPlaceholders = [
  "{template}",
  "{date}",
  "{time}",
  "{week}",
]

export const runNamePatternSchema = requiredString()
  .max(100, "Run template too long")
  .superRefine((val, ctx) => {
    const placeholders = [...val.matchAll(/({\w+})/g)].map(m => m[1]!)

    for (const ph of placeholders) {
      if (!validPlaceholders.includes(ph)) {
        ctx.addIssue({ code: "custom", message: `Unknown placeholder ${ph}. Use ${validPlaceholders.join(", ")}.` })
      }
    }
  })

export function describeRecurrence(recurrence: ScheduleRecurrence) {
  const frequencyUnits: Record<ScheduleRecurrence["frequency"], string> = {
    yearly: "year",
    monthly: "month",
    weekly: "week",
    daily: "day",
    hourly: "hour",
  }

  const unit = frequencyUnits[recurrence.frequency]
  const startDate = DateTime.fromISO(recurrence.startDate, { locale: "en-GB" })
  const months = (recurrence.months ?? []).toSorted((a, b) => a - b)

  let frequencyDescription = recurrence.interval === 1 ? unit : `${recurrence.interval} ${unit}s`

  if (recurrence.frequency === "weekly") {
    const days = recurrence.weekdays && recurrence.weekdays.length > 0
      ? toSortedWeekdays(recurrence.weekdays)
      : [startDate.weekdayLong!]
    if (recurrence.interval === 1) {
      frequencyDescription = joinWithAnd(days.map(capitalize))
    } else {
      frequencyDescription += " on " + joinWithAnd(days.map(capitalize))
    }
  } else if (recurrence.frequency === "monthly" || (recurrence.frequency === "yearly" && months.length > 0)) {
    frequencyDescription += " on the " + ordinal(startDate.day)
  } else if (recurrence.frequency === "yearly") {
    frequencyDescription += " on " + startDate.toFormat("d MMMM")
  }

  let timeDescription = `at ${recurrence.time}`
  if (recurrence.frequency === "hourly") {
    if (recurrence.interval > 1) {
      timeDescription = `from ${recurrence.time}`
    } else {
      const minutesPast = Number(recurrence.time.split(":")[1])
      timeDescription = minutesPast === 0
        ? "on the hour"
        : `at ${minutesPast} ${minutesPast === 1 ? "minute" : "minutes"} past`
    }
  }

  const monthDescription = months.length > 0 ? " in " + joinWithAnd(months.map(monthName)) : ""

  let limitDescription = ""
  if (recurrence.endDate) {
    limitDescription = ` until ${DateTime.fromISO(recurrence.endDate, { locale: "en-GB" }).toFormat("d MMM yyyy")}`
  } else if (recurrence.count) {
    limitDescription = recurrence.count === 1 ? ", once" : `, ${recurrence.count} times`
  }

  return `Every ${frequencyDescription} ${timeDescription}${monthDescription}${limitDescription}`
}
