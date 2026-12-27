const joinWithAndFormatter = new Intl.ListFormat("en-GB", { type: "conjunction" })
export function joinWithAnd(arr: string[]) {
  return joinWithAndFormatter.format(arr)
}

const ordinalRules = new Intl.PluralRules("en-GB", { type: "ordinal" })
const ordinalSuffixes: Partial<Record<Intl.LDMLPluralRule, string>> = { one: "st", two: "nd", few: "rd" }

export function ordinal(n: number) {
  return `${n}${ordinalSuffixes[ordinalRules.select(n)] ?? "th"}`
}
