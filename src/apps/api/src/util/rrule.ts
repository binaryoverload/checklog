import { allowedWeekdays, RRuleTemporal } from "rrule-temporal"
import type { Freq, Weekday as RRuleWeekday } from "rrule-temporal"
import { Temporal } from "temporal-polyfill"

import { weekdays } from "@checklog/shared/domain"
import type { ScheduleRecurrence, Weekday } from "@checklog/shared/domain"
import { toArray } from "@checklog/shared/utils"

function toRRuleWeekday(day: Weekday): RRuleWeekday {
  return allowedWeekdays[weekdays.indexOf(day)]!
}

function fromRRuleWeekday(day: RRuleWeekday): Weekday {
  return weekdays[allowedWeekdays.indexOf(day)]!
}

export function recurrenceToRRule(recurrence: ScheduleRecurrence, timezone: string): RRuleTemporal {
  const [startYear, startMonth, startDay] = recurrence.startDate.split("-").map(Number) as [number, number, number]
  const [hour, minute] = recurrence.time.split(":").map(Number) as [number, number]
  const endDate = recurrence.endDate?.split("-").map(Number) as [number, number, number] | undefined

  return new RRuleTemporal({
    freq: recurrence.frequency.toUpperCase() as Freq,
    interval: recurrence.interval,
    count: recurrence.count,
    dtstart: Temporal.ZonedDateTime.from({
      year: startYear,
      month: startMonth,
      day: startDay,
      hour,
      minute,
      timeZone: timezone,
    }),
    until: endDate
      ? Temporal.ZonedDateTime.from({
          year: endDate[0],
          month: endDate[1],
          day: endDate[2],
          hour: 23,
          minute: 59,
          second: 59,
          timeZone: timezone,
        })
      : undefined,
    byDay: recurrence.weekdays?.map(toRRuleWeekday),
    byMonth: recurrence.months,
    tzid: timezone,
  })
}

export function rruleToRecurrence(rrule: RRuleTemporal): ScheduleRecurrence {
  const options = rrule.options()

  const weekdays = toArray(options.byDay)?.map(w => fromRRuleWeekday(w as RRuleWeekday))

  return {
    frequency: options.freq.toLowerCase() as ScheduleRecurrence["frequency"],
    interval: options.interval ?? 1,
    count: options.count ?? undefined,
    startDate: options.dtstart.toPlainDate().toString(),
    time: options.dtstart.toPlainTime().toString({ smallestUnit: "minute" }),
    endDate: options.until ? options.until.toPlainDate().toString() : undefined,
    weekdays: weekdays,
    months: options.byMonth?.map(Number),
  }
}
