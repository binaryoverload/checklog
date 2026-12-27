import { Settings } from "luxon"
import { afterEach, describe, expect, test } from "vitest"

import { describeRecurrence, scheduleRecurrenceSchema, timezoneSchema } from "@checklog/shared/domain"
import type { ScheduleRecurrence } from "@checklog/shared/domain"

const recurrence = { frequency: "weekly", startDate: "2026-11-10", time: "09:00" }

describe("scheduleRecurrenceSchema", () => {
  test.each([
    ["no end", {}],
    ["a count", { count: 5 }],
    ["an end date", { endDate: "2027-01-01" }],
  ])("accepts a recurrence with %s", (_, end) => {
    expect(scheduleRecurrenceSchema.safeParse({ ...recurrence, ...end }).success).toBe(true)
  })

  test("refuses both a count and an end date", () => {
    expect(scheduleRecurrenceSchema.safeParse({ ...recurrence, count: 5, endDate: "2027-01-01" }).success).toBe(false)
  })

  test("reports both a count and an end date on endDate", () => {
    const result = scheduleRecurrenceSchema.safeParse({ ...recurrence, count: 5, endDate: "2027-01-01" })

    expect(result.error?.issues.map(issue => issue.path)).toEqual([["endDate"]])
  })

  test.each([
    ["an interval of 0", { interval: 0 }],
    ["a count of 0", { count: 0 }],
    ["month 13", { months: [13] }],
    ["an unknown weekday", { weekdays: ["funday"] }],
    ["a time with seconds", { time: "09:00:00" }],
    ["an unknown frequency", { frequency: "fortnightly" }],
  ])("refuses %s", (_, change) => {
    expect(scheduleRecurrenceSchema.safeParse({ ...recurrence, ...change }).success).toBe(false)
  })

  test("accepts weekdays on a weekly schedule", () => {
    expect(scheduleRecurrenceSchema.safeParse({ ...recurrence, weekdays: ["monday", "friday"] }).success).toBe(true)
  })

  // An RRULE with weekdays runs on every matching day, so a yearly schedule on Mondays would run every week
  test.each(["hourly", "daily", "monthly", "yearly"])("refuses weekdays on a schedule that's %s, on weekdays", (frequency) => {
    const result = scheduleRecurrenceSchema.safeParse({ ...recurrence, frequency, weekdays: ["monday"] })

    expect(result.error?.issues.map(issue => issue.path)).toEqual([["weekdays"]])
  })

  test.each(["hourly", "daily", "monthly", "yearly"])("accepts an empty list of weekdays on a schedule that's %s", (frequency) => {
    expect(scheduleRecurrenceSchema.safeParse({ ...recurrence, frequency, weekdays: [] }).success).toBe(true)
  })

  test.each([
    ["repeated weekdays", "weekdays", { weekdays: ["monday", "friday", "monday"] }],
    ["repeated months", "months", { months: [1, 7, 1] }],
    ["an end date before the start date", "endDate", { endDate: "2026-11-09" }],
  ])("refuses %s, on %s", (_, field, change) => {
    const result = scheduleRecurrenceSchema.safeParse({ ...recurrence, ...change })

    expect(result.error?.issues.map(issue => issue.path)).toEqual([[field]])
  })

  test("accepts an end date on the start date", () => {
    expect(scheduleRecurrenceSchema.safeParse({ ...recurrence, endDate: recurrence.startDate }).success).toBe(true)
  })
})

describe("timezoneSchema", () => {
  test.each(["Europe/London", "America/New_York", "UTC"])("accepts %s", (zone) => {
    expect(timezoneSchema.safeParse(zone).success).toBe(true)
  })

  test.each([
    ["a name that isn't a zone", "Mars/Olympus_Mons"],
    ["a fixed offset", "+01:00"],
    ["an empty string", ""],
    ["a value that isn't a string", 1],
  ])("refuses %s", (_description, zone) => {
    expect(timezoneSchema.safeParse(zone).success).toBe(false)
  })

  test.each([
    ["a name in the wrong case", "europe/london", "Europe/London"],
    ["Etc/UTC", "Etc/UTC", "UTC"],
    ["an older alias", "US/Eastern", "America/New_York"],
    ["a canonical name", "Europe/London", "Europe/London"],
  ])("parses %s to its canonical name", (_description, zone, expected) => {
    expect(timezoneSchema.parse(zone)).toBe(expected)
  })

  test("explains the refusal with an example zone", () => {
    const result = timezoneSchema.safeParse("Mars/Olympus_Mons")

    expect(result.error?.issues[0]?.message).toBe("Must be an IANA timezone, such as Europe/London")
  })
})

describe("describeRecurrence", () => {
  // 5 January 2027 is a Tuesday
  function describeRule(rule: Partial<ScheduleRecurrence>) {
    return describeRecurrence({ frequency: "daily", interval: 1, startDate: "2027-01-05", time: "09:15", ...rule })
  }

  test.each<[string, Partial<ScheduleRecurrence>]>([
    ["Every hour at 15 minutes past", {}],
    ["Every hour at 1 minute past", { time: "09:01" }],
    ["Every hour on the hour", { time: "00:00" }],
    ["Every hour on the hour", { time: "09:00" }],
    ["Every 5 hours from 09:15", { interval: 5 }],
  ])("hourly: %s", (expected, rule) => {
    expect(describeRule({ frequency: "hourly", ...rule })).toBe(expected)
  })

  test.each<[string, Partial<ScheduleRecurrence>]>([
    ["Every day at 09:15", {}],
    ["Every 3 days at 09:15", { interval: 3 }],
  ])("daily: %s", (expected, rule) => {
    expect(describeRule({ frequency: "daily", ...rule })).toBe(expected)
  })

  test.each<[string, Partial<ScheduleRecurrence>]>([
    ["Every Monday at 09:15", { weekdays: ["monday"] }],
    ["Every Monday and Friday at 09:15", { weekdays: ["monday", "friday"] }],
    ["Every Monday, Wednesday and Friday at 09:15", { weekdays: ["monday", "wednesday", "friday"] }],
    ["Every 2 weeks on Monday at 09:15", { interval: 2, weekdays: ["monday"] }],
    ["Every 2 weeks on Monday and Friday at 09:15", { interval: 2, weekdays: ["monday", "friday"] }],
  ])("weekly: %s", (expected, rule) => {
    expect(describeRule({ frequency: "weekly", ...rule })).toBe(expected)
  })

  test.each<[string, string, Partial<ScheduleRecurrence>]>([
    ["no weekdays", "Every Tuesday at 09:15", {}],
    ["an empty list of weekdays", "Every Tuesday at 09:15", { weekdays: [] }],
    ["no weekdays and an interval", "Every 2 weeks on Tuesday at 09:15", { interval: 2 }],
  ])("weekly uses the start date's weekday with %s", (_, expected, rule) => {
    expect(describeRule({ frequency: "weekly", ...rule })).toBe(expected)
  })

  test("lists weekdays from Monday, whatever order they're given in", () => {
    expect(describeRule({ frequency: "weekly", weekdays: ["sunday", "friday", "monday"] }))
      .toBe("Every Monday, Friday and Sunday at 09:15")
  })

  test.each([
    ["1st", "2027-01-01"],
    ["2nd", "2027-01-02"],
    ["3rd", "2027-01-03"],
    ["4th", "2027-01-04"],
    ["11th", "2027-01-11"],
    ["12th", "2027-01-12"],
    ["13th", "2027-01-13"],
    ["21st", "2027-01-21"],
    ["22nd", "2027-01-22"],
    ["23rd", "2027-01-23"],
    ["31st", "2027-01-31"],
  ])("monthly uses the start date's day: the %s", (day, startDate) => {
    expect(describeRule({ frequency: "monthly", startDate })).toBe(`Every month on the ${day} at 09:15`)
  })

  test("monthly with an interval", () => {
    expect(describeRule({ frequency: "monthly", interval: 3 })).toBe("Every 3 months on the 5th at 09:15")
  })

  test.each<[string, Partial<ScheduleRecurrence>]>([
    ["Every year on 5 January at 09:15", {}],
    ["Every 2 years on 5 January at 09:15", { interval: 2 }],
    ["Every year on the 5th at 09:15 in January and July", { months: [1, 7] }],
  ])("yearly: %s", (expected, rule) => {
    expect(describeRule({ frequency: "yearly", ...rule })).toBe(expected)
  })

  test.each<[string, Partial<ScheduleRecurrence>]>([
    ["Every day at 09:15 in January", { frequency: "daily", months: [1] }],
    ["Every Monday at 09:15 in January and July", { frequency: "weekly", weekdays: ["monday"], months: [1, 7] }],
    ["Every month on the 5th at 09:15 in January, April and July", { frequency: "monthly", months: [1, 4, 7] }],
  ])("limited to certain months: %s", (expected, rule) => {
    expect(describeRule(rule)).toBe(expected)
  })

  test("lists months from January, whatever order they're given in", () => {
    expect(describeRule({ months: [10, 7, 1] })).toBe("Every day at 09:15 in January, July and October")
  })

  test("ignores an empty list of months", () => {
    expect(describeRule({ months: [] })).toBe("Every day at 09:15")
  })

  test.each<[string, Partial<ScheduleRecurrence>]>([
    ["Every day at 09:15 until 30 Jun 2027", { endDate: "2027-06-30" }],
    ["Every day at 09:15, 10 times", { count: 10 }],
    ["Every day at 09:15, once", { count: 1 }],
    ["Every day at 09:15 in January and July until 30 Jun 2028", { months: [1, 7], endDate: "2028-06-30" }],
  ])("with a limit: %s", (expected, rule) => {
    expect(describeRule(rule)).toBe(expected)
  })

  describe("when Luxon's default language isn't English", () => {
    const defaultLocale = Settings.defaultLocale
    afterEach(() => {
      Settings.defaultLocale = defaultLocale
    })

    test.each<[string, Partial<ScheduleRecurrence>]>([
      ["Every Tuesday at 09:15", { frequency: "weekly" }],
      ["Every year on 5 January at 09:15", { frequency: "yearly" }],
      ["Every day at 09:15 in January until 30 Jun 2027", { months: [1], endDate: "2027-06-30" }],
    ])("still says: %s", (expected, rule) => {
      Settings.defaultLocale = "fr"

      expect(describeRule(rule)).toBe(expected)
    })
  })
})
