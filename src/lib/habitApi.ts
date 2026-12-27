import type { Checkins, Habit, HabitCategory, HabitRecurrence, HabitStreak } from '../habitTypes'
import { apiRequest } from './api'

type HabitRecord = Record<string, unknown>

export type NewHabit = Omit<Habit, 'id' | 'icon' | 'color'>

const categories: HabitCategory[] = ['work', 'health', 'social', 'family', 'skill', 'other']
const categoryAppearance: Record<HabitCategory, { icon: string; color: string }> = {
  work: { icon: '⌂', color: 'blue' },
  health: { icon: '♡', color: 'green' },
  social: { icon: '☺', color: 'lavender' },
  family: { icon: '◌', color: 'peach' },
  skill: { icon: '✦', color: 'peach' },
  other: { icon: '＋', color: 'lavender' },
}

const apiPath = '/api/v1/habit-tracker'

function stringValue(record: HabitRecord, ...keys: string[]) {
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return undefined
}

function normalizeHabit(value: unknown): Habit {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('The habits response contains an invalid habit.')
  }

  const record = value as HabitRecord
  const id = stringValue(record, 'id', 'habit_id') ?? (typeof record.id === 'number' ? String(record.id) : undefined)
  const name = stringValue(record, 'name', 'title')
  if (!id || !name) throw new Error('Each habit must include an id and a name or title.')

  const categoryValue = stringValue(record, 'category')?.toLowerCase()
  const category = categories.includes(categoryValue as HabitCategory) ? categoryValue as HabitCategory : 'other'
  const recurrenceValue = stringValue(record, 'recurrence', 'frequency', 'recurrence_frequency')?.toLowerCase()
  const recurrence: HabitRecurrence | undefined = recurrenceValue === 'daily' || recurrenceValue === 'weekly'
    ? recurrenceValue
    : undefined
  const appearance = categoryAppearance[category]

  return {
    id,
    name,
    description: stringValue(record, 'description'),
    recurrence,
    category,
    icon: stringValue(record, 'icon') ?? appearance.icon,
    color: stringValue(record, 'color') ?? appearance.color,
  }
}

export async function fetchHabits(signal?: AbortSignal): Promise<Habit[]> {
  const payload = await apiRequest<unknown>(`${apiPath}/habit/list`, { signal })
  const records = Array.isArray(payload)
    ? payload
    : payload && typeof payload === 'object' && 'habits' in payload && Array.isArray(payload.habits)
      ? payload.habits
      : null

  if (!records) {
    throw new Error('The habits endpoint must return a habit array or an object containing a habits array.')
  }

  return records.map(normalizeHabit)
}

export async function createHabit(habit: NewHabit): Promise<Habit> {
  const record = await apiRequest<unknown>(`${apiPath}/habit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: habit.name,
      description: habit.description,
      recurrenceFrequency: habit.recurrence,
      category: habit.category,
    }),
  })

  return normalizeHabit(record)
}

export async function fetchCheckins(signal?: AbortSignal): Promise<Checkins> {
  const payload = await apiRequest<unknown>(`${apiPath}/checkins`, { signal })
  if (!Array.isArray(payload)) {
    throw new Error('The check-ins endpoint must return an array.')
  }

  return payload.reduce<Checkins>((checkins, value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('The check-ins response contains an invalid record.')
    }
    const record = value as HabitRecord
    const habitId = stringValue(record, 'habitId', 'habit_id')
    const date = stringValue(record, 'date', 'completedOn', 'completed_on')
    if (!habitId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new Error('Each check-in must include a habit ID and an ISO date.')
    }
    checkins[date] = [...(checkins[date] ?? []), habitId]
    return checkins
  }, {})
}

export async function importCheckins(checkins: Array<{ habitId: string; date: string }>): Promise<void> {
  await apiRequest<void>(`${apiPath}/checkins/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(checkins),
  })
}

function normalizeStreak(value: unknown): HabitStreak {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('The streaks response contains an invalid record.')
  }
  const record = value as HabitRecord
  const habitId = stringValue(record, 'habitId', 'habit_id')
  const unit = stringValue(record, 'unit')
  if (
    !habitId ||
    typeof record.currentStreak !== 'number' ||
    !Number.isInteger(record.currentStreak) ||
    typeof record.bestStreak !== 'number' ||
    !Number.isInteger(record.bestStreak) ||
    (unit !== 'days' && unit !== 'weeks')
  ) {
    throw new Error('Each streak must include a habit ID, current streak, best streak, and unit.')
  }
  return {
    habitId,
    currentStreak: record.currentStreak,
    bestStreak: record.bestStreak,
    unit,
  }
}

export async function fetchStreaks(asOf: string, signal?: AbortSignal): Promise<HabitStreak[]> {
  const payload = await apiRequest<unknown>(`${apiPath}/streaks?asOf=${encodeURIComponent(asOf)}`, { signal })
  if (!Array.isArray(payload)) {
    throw new Error('The streaks endpoint must return an array.')
  }
  return payload.map(normalizeStreak)
}

export async function setHabitCheckin(
  habitId: string,
  date: string,
  completed: boolean,
  asOf: string,
): Promise<HabitStreak> {
  const path = `${apiPath}/habit/${encodeURIComponent(habitId)}/checkins`
  const query = `?asOf=${encodeURIComponent(asOf)}`
  if (completed) {
    const result = await apiRequest<unknown>(`${path}${query}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date }),
    })
    return normalizeStreak(result)
  } else {
    const result = await apiRequest<unknown>(`${path}/${encodeURIComponent(date)}${query}`, { method: 'DELETE' })
    return normalizeStreak(result)
  }
}
