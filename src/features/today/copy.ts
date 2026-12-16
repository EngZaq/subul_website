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

export function stageLabel(stage: 'seed' | 'sprout' | 'sapling' | 'tree' | 'fruiting'): string {
  if (stage === 'seed') return 'بذرة'
  if (stage === 'sprout') return 'برعم'
  if (stage === 'sapling') return 'شتلة'
  if (stage === 'fruiting') return 'نبتة مثمرة'
  return 'شجرة'
}

export function milestoneCopy(run: number, gender: 'male' | 'female' = 'male'): string | null {
  const f = gender === 'female'
  if (run === 7) return f ? 'سبعة أيام استمرارية. تذكّري المكافأة اللي وعدتي حالك فيها.' : 'سبعة أيام استمرارية. تذكّر المكافأة اللي وعدت حالك فيها.'
  if (run === 21) return 'واحد وعشرين يومًا من البناء. يومك بهالعادة هو أهم شيء.'
  if (run === 40) return f ? 'أربعون يومًا من الاستمرار. تسلمي على هالخطوة اللي بنيتيها.' : 'أربعون يومًا من الاستمرار. تسلّم على هالخطوة اللي بنيتها.'
  return null
}
