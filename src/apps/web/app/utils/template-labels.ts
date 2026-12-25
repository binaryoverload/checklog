import { Duration } from "luxon"

import type { FieldOptions } from "@checklog/shared/domain"

export function formatDueOffset(dueOffset: string): string {
  // TODO: make this locale friendly
  return Duration.fromISO(dueOffset, { locale: "en" }).toHuman()
}

export function describeFieldOptions(options: FieldOptions): string[] {
  if (options.type === "checkbox") {
    return []
  } else if (options.type === "date") {
    const dateTypeLabel = options.dateType === "date"
      ? "Date-only"
      : options.dateType === "time"
        ? "Time-only"
        : "Date and time"

    const futureLabels = options.allowFuture || options.dateType === "time" ? [] : ["No future dates"]

    return [dateTypeLabel, ...futureLabels]
  } else if (options.type === "dropdown") {
    const optionsLabel = options.choices.length + " " + (options.choices.length === 1 ? "option" : "options")
    const choicesLabel = options.multiple ? "Choose multiple" : "Choose one"
    return [optionsLabel, choicesLabel]
  } else if (options.type === "number") {
    const unit = options.unit
    function numberWithUnit(n: number) {
      return unit ? `${n} ${unit}` : String(n)
    }

    const rangeLabel = options.min != null && options.max != null
      ? [`Between ${numberWithUnit(options.min)} and ${numberWithUnit(options.max)}`]
      : options.min != null
        ? [`At least ${numberWithUnit(options.min)}`]
        : options.max != null
          ? [`At most ${numberWithUnit(options.max)}`]
          : []

    const decimalPlacesLabel = options.decimalPlaces != null
      ? options.decimalPlaces === 0
        ? ["Whole numbers"]
        : [`Up to ${options.decimalPlaces} decimal ${options.decimalPlaces === 1 ? "place" : "places"}`]
      : []

    const unitLabel = unit && options.min == null && options.max == null ? ["Unit: " + unit] : []

    return [...rangeLabel, ...decimalPlacesLabel, ...unitLabel]
  } else if (options.type === "text") {
    const multiLineLabel = options.multiLine ? ["Multi-line"] : []
    const lengthLabel = options.maxLength != null && options.minLength != null
      ? [`${options.minLength} to ${options.maxLength} characters`]
      : options.minLength != null
        ? [`At least ${options.minLength} ${options.minLength === 1 ? "character" : "characters"}`]
        : options.maxLength != null
          ? [`At most ${options.maxLength} ${options.maxLength === 1 ? "character" : "characters"}`]
          : []
    const regexLabel = options.pattern ? ["Matches " + options.pattern] : []

    return [
      ...multiLineLabel,
      ...lengthLabel,
      ...regexLabel,
    ]
  }

  options satisfies never
  return []
}
