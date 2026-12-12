/**
 * DRAFT, waiting for the team's approval: the six "where are you today" questions (PRODUCT.md, flow step 2).
 * One per catalog habit. The answers are that habit's own level labels from the database, plus "not yet",
 * so nothing religious is written here. A question whose habit is not approved is simply skipped.
 */
export const ONBOARDING_QUESTIONS: { habitId: string; question: string }[] = [
  { habitId: 'quran', question: 'القرآن هالأيام، شو أقرب شي لوضعك؟' },
  { habitId: 'adhkar', question: 'والأذكار، وين أنت منها؟' },
  { habitId: 'sunan', question: 'السنن مع الصلوات؟' },
  { habitId: 'qiyam', question: 'قيام الليل؟' },
  { habitId: 'fasting', question: 'صيام التطوع؟' },
  { habitId: 'dua', question: 'الدعاء؟' },
]

export const NOT_YET = 'لسا ما بلّشت'
