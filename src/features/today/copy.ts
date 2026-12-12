/** "What is left" for the garden card, with Arabic number agreement (Western digits, DESIGN.md). */
export function habitsLeft(n: number): string {
  if (n <= 0) return ''
  if (n === 1) return 'باقيلك عادة وحدة ويكتمل يومك'
  if (n === 2) return 'باقيلك عادتين ويكتمل يومك'
  if (n <= 10) return `باقيلك ${n} عادات ويكتمل يومك`
  return `باقيلك ${n} عادة ويكتمل يومك`
}

export function greeting(hour: number): string {
  if (hour < 4) return 'ليلة طيبة'
  if (hour < 12) return 'صباح الخير'
  return 'مساء الخير'
}
