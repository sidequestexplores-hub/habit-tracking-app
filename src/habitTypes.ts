export type HabitCategory = 'work' | 'health' | 'social' | 'family' | 'skill' | 'other'
export type HabitRecurrence = 'daily' | 'weekly'

export type Habit = {
  id: string
  name: string
  description?: string
  recurrence?: HabitRecurrence
  category?: HabitCategory
  icon: string
  color: string
}
export type Checkins = Record<string, string[]>
export type HabitStreak = {
  habitId: string
  currentStreak: number
  bestStreak: number
  unit: 'days' | 'weeks'
}

export function dateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function startOfWeek(date: Date) {
  const start = new Date(date)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  return start
}
