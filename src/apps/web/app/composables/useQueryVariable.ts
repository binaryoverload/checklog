export function useQueryVariable<TValue extends string>(
  key: string,
  defaultValue: NoInfer<TValue>,
  validValues: readonly TValue[],
) {
  const route = useRoute()
  return computed({
    get: () => validValues.find(value => value === route.query[key]) ?? defaultValue,
    set: (value: TValue) => navigateTo({ query: { ...route.query, [key]: value } }, { replace: true }),
  })
}

export function useQueryVariableInteger(key: string, defaultValue: number, min = 0, max?: number) {
  const route = useRoute()
  return computed({
    get: () => {
      const value = Number(route.query[key])
      if (!Number.isInteger(value)) return defaultValue
      if (value < min) return min
      if (max !== undefined && value > max) return max
      return value
    },
    set: (value: number) => navigateTo({ query: { ...route.query, [key]: value } }, { replace: true }),
  })
}
