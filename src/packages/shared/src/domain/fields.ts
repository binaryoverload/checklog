import { DateTime } from "luxon"
import { RE2JS } from "re2js"
import z from "zod"

import { requiredString } from "../utils/zod.ts"

export const fieldTypes = ["text", "number", "date", "dropdown", "checkbox"] as const
export const fieldTypeSchema = z.enum(fieldTypes)
export type FieldType = z.infer<typeof fieldTypeSchema>

export const dateTypes = ["date", "datetime", "time"] as const
export const dateTypeSchema = z.enum(dateTypes)
export type DateType = z.infer<typeof dateTypeSchema>

export const fieldOptionsSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("dropdown"),
    choices: z.array(z.object({
      value: z.string().max(50, "Value too long"),
      label: z.string().max(50, "Label too long"),
    })).max(25, "Too many choices"),
    multiple: z.boolean(),
  }),
  z.object({
    type: z.literal("text"),
    multiLine: z.boolean(),
    minLength: z.number().int().nonnegative().optional(),
    maxLength: z.number().int().max(10_000, "Max length too long").nonnegative().optional(),
    pattern: z.string()
      .max(100)
      .refine((v) => {
        try {
          RE2JS.compile(v)
          return true
        } catch { return false }
      }, "Invalid regex")
      .optional(),
  }).superRefine((data, ctx) => {
    if (data.minLength !== undefined && data.maxLength !== undefined && data.minLength > data.maxLength) {
      ctx.addIssue({
        code: "custom",
        message: "The minimum length can't be more than the maximum",
        path: ["minLength"],
      })
    }
  }),
  z.object({
    type: z.literal("number"),
    decimalPlaces: z.number().int().max(10).nonnegative().optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    unit: z.string().max(20, "Unit too long").optional(),
  }).superRefine((data, ctx) => {
    if (data.min !== undefined && data.max !== undefined && data.min > data.max) {
      ctx.addIssue({
        code: "custom",
        message: "The minimum can't be more than the maximum",
        path: ["min"],
      })
    }
  }),
  z.object({
    type: z.literal("date"),
    dateType: dateTypeSchema,
    allowFuture: z.boolean(),
  }),
  z.object({
    type: z.literal("checkbox"),
  }),
])

export type FieldOptions = z.infer<typeof fieldOptionsSchema>

export const fieldKeySchema = requiredString().max(50).regex(/^[a-z][a-z0-9_]*$/)

export const fieldValueSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("text"),
    value: z.string().max(10_000, "Value too long"),
  }),
  z.object({
    type: z.literal("number"),
    value: z.number(),
  }),
  z.discriminatedUnion("dateType", [
    z.object({
      type: z.literal("date"),
      dateType: z.literal("date"),
      value: z.iso.date(),
    }),
    z.object({
      type: z.literal("date"),
      dateType: z.literal("datetime"),
      value: z.iso.datetime({ offset: true }),
    }),
    z.object({
      type: z.literal("date"),
      dateType: z.literal("time"),
      value: z.iso.time(),
    }),
  ]),

  z.object({
    type: z.literal("checkbox"),
    value: z.boolean(),
  }),
  z.object({
    type: z.literal("dropdown"),
    values: z.array(z.string()).max(25),
  }),
])

export type FieldValue = z.infer<typeof fieldValueSchema>

export type FieldValueIssue = {
  path: string[]
  message: string
}

export function validateFieldValue(options: FieldOptions, value: FieldValue | null, now: { date: string, datetime: Date }): FieldValueIssue[] {
  const issues: FieldValueIssue[] = []
  if (value == null) return issues

  const incorrectType = () => {
    issues.push({ path: ["type"], message: "This value doesn't match the field's type" })
    return issues
  }

  const issue = (path: string, message: string) => {
    issues.push({ path: [path], message })
  }

  switch (options.type) {
    case "checkbox":
      if (value.type !== "checkbox") return incorrectType()
      return issues
    case "dropdown":
      if (value.type !== "dropdown") return incorrectType()
      if (!options.multiple && value.values.length > 1) issue("values", "Choose only one option")
      if (value.values.some(v => !options.choices.map(c => c.value).includes(v))) issue("values", "Choose one of the listed options")
      return issues
    case "text":
      if (value.type !== "text") return incorrectType()
      if (!options.multiLine && value.value.includes("\n")) issue("value", "Use a single line")
      if (options.maxLength != null && value.value.length > options.maxLength) issue("value", `Use at most ${options.maxLength} characters`)
      if (options.minLength != null && value.value.length < options.minLength) issue("value", `Use at least ${options.minLength} characters`)
      if (options.pattern && !RE2JS.compile(options.pattern).matches(value.value)) issue("value", "This doesn't match the required format")
      return issues
    case "number":
      if (value.type !== "number") return incorrectType()
      if (options.min != null && value.value < options.min) issue("value", `Enter a number of at least ${options.min}`)
      if (options.max != null && value.value > options.max) issue("value", `Enter a number of at most ${options.max}`)
      if (options.decimalPlaces !== undefined && Number(value.value.toFixed(options.decimalPlaces)) !== value.value) {
        issue(
          "value",
          options.decimalPlaces === 0
            ? "Enter a whole number"
            : `Use at most ${options.decimalPlaces} decimal places`,
        )
      }
      return issues
    case "date":
      if (value.type !== "date") return incorrectType()
      if (options.dateType !== value.dateType) {
        issue(
          "dateType",
          {
            date: "Enter a date",
            datetime: "Enter a date and time",
            time: "Enter a time",
          }[options.dateType],
        )
      }
      if (options.dateType === "date" && options.allowFuture === false && value.value > now.date) issue("value", "Choose a date that isn't in the future")
      if (options.dateType === "datetime" && options.allowFuture === false && new Date(value.value) > now.datetime) issue("value", "Choose a date and time that isn't in the future")
      return issues
    default:
      options satisfies never
      return issues
  }
}

export function formatFieldValue(options: FieldOptions, value: Exclude<FieldValue, { dateType: "datetime" }>): string {
  switch (value.type) {
    case "text": return value.value
    case "checkbox": return value.value ? "Yes" : "No"
    case "number": {
      const unit = options.type === "number" ? options.unit : undefined
      return unit ? `${value.value} ${unit}` : String(value.value)
    }
    case "dropdown": {
      const choices = options.type === "dropdown" ? options.choices : []
      return value.values.map(v => choices.find(c => c.value === v)?.label ?? v).join(", ")
    }
    case "date": {
      const date = DateTime.fromISO(value.value, { locale: "en-GB" })
      return date.toFormat(value.dateType === "date" ? "d LLL yyyy" : "HH:mm")
    }
  }
}
