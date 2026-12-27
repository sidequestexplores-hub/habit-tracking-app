import { useEffect, useMemo, useRef, useState } from 'react'
import type { Checkins, Habit, HabitStreak } from './habitTypes'
import { dateKey } from './habitTypes'
import { createHabit, fetchCheckins, fetchHabits, fetchStreaks, importCheckins, setHabitCheckin, type NewHabit } from './lib/habitApi'

function legacyCheckinsToImport(
  serialized: string,
  habitIds: Set<string>,
  existingCheckins: Checkins,
  today: string,
) {
  const legacy = JSON.parse(serialized) as unknown
  if (!legacy || typeof legacy !== 'object' || Array.isArray(legacy)) {
    throw new Error('Previous browser check-ins have an invalid format.')
  }

  const imported = new Set<string>()
  const entries: Array<{ habitId: string; date: string }> = []
  for (const [date, ids] of Object.entries(legacy)) {
    const parsedDate = new Date(`${date}T00:00:00`)
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(parsedDate.getTime()) ||
      dateKey(parsedDate) !== date ||
      date > today ||
      !Array.isArray(ids)
    ) continue
    for (const id of ids) {
      if (typeof id !== 'string' || !habitIds.has(id) || existingCheckins[date]?.includes(id)) continue
      const key = `${id}:${date}`
      if (imported.has(key)) continue
      imported.add(key)
      entries.push({ habitId: id, date })
    }
  }
  return entries
}

function updateCheckins(checkins: Checkins, date: string, habitId: string, completed: boolean): Checkins {
  const selected = checkins[date] ?? []
  const updated = completed
    ? selected.includes(habitId) ? selected : [...selected, habitId]
    : selected.filter((id) => id !== habitId)
  return { ...checkins, [date]: updated }
}

export default function useHabitTrackerData(userId: string, today: Date) {
  const [habits, setHabits] = useState<Habit[]>([])
  const [habitsLoading, setHabitsLoading] = useState(true)
  const [habitsError, setHabitsError] = useState('')
  const [habitsReload, setHabitsReload] = useState(0)
  const [checkins, setCheckins] = useState<Checkins>({})
  const [streaks, setStreaks] = useState<HabitStreak[]>([])
  const [streakLoading, setStreakLoading] = useState(true)
  const [streakError, setStreakError] = useState('')
  const [streakReload, setStreakReload] = useState(0)
  const [progressLoading, setProgressLoading] = useState(true)
  const [progressLoaded, setProgressLoaded] = useState(false)
  const [progressError, setProgressError] = useState('')
  const [progressReload, setProgressReload] = useState(0)
  const [pendingHabits, setPendingHabits] = useState<Record<string, boolean>>({})
  const pendingHabitIds = useRef(new Set<string>())

  useEffect(() => {
    const controller = new AbortController()
    setHabitsLoading(true)
    setHabitsError('')

    fetchHabits(controller.signal)
      .then(setHabits)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setHabits([])
        setHabitsError(error instanceof Error ? error.message : 'Unable to load your habits.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setHabitsLoading(false)
      })

    return () => controller.abort()
  }, [habitsReload, userId])

  useEffect(() => {
    if (habitsLoading) return
    const controller = new AbortController()
    setProgressLoading(true)
    setProgressError('')

    async function loadProgress() {
      let checkinsToShow = await fetchCheckins(controller.signal)
      let migrationError = ''

      if (!habitsError) {
        try {
          const migrationKey = `little-wins-checkins-imported:${userId}`
          if (localStorage.getItem(migrationKey) !== 'true') {
            const legacy = localStorage.getItem(`little-wins-checkins:${userId}`)
            const toImport = legacy
              ? legacyCheckinsToImport(
                  legacy,
                  new Set(habits.map((habit) => habit.id)),
                  checkinsToShow,
                  dateKey(today),
                )
              : []
            if (toImport.length) {
              for (let index = 0; index < toImport.length; index += 500) {
                await importCheckins(toImport.slice(index, index + 500))
              }
              setStreakReload((attempt) => attempt + 1)
              checkinsToShow = await fetchCheckins(controller.signal)
            }
            localStorage.setItem(migrationKey, 'true')
          }
        } catch (error) {
          migrationError = error instanceof Error
            ? `Previous browser check-ins could not be imported: ${error.message}`
            : 'Previous browser check-ins could not be imported.'
        }
      }

      if (controller.signal.aborted) return
      setCheckins(checkinsToShow)
      setProgressLoaded(true)
      setProgressError(migrationError)
    }

    loadProgress()
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setProgressError(error instanceof Error ? error.message : 'Unable to load your check-ins.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setProgressLoading(false)
      })

    return () => controller.abort()
  }, [habits, habitsError, habitsLoading, progressReload, today, userId])

  useEffect(() => {
    if (habitsLoading) return
    const controller = new AbortController()
    setStreakLoading(true)
    setStreakError('')

    fetchStreaks(dateKey(today), controller.signal)
      .then(setStreaks)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setStreakError(error instanceof Error ? error.message : 'Unable to load your streaks.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setStreakLoading(false)
      })

    return () => controller.abort()
  }, [habitsLoading, streakReload, today, userId])

  async function toggleCheckin(habitId: string, date: Date) {
    if (dateKey(date) > dateKey(new Date())) return

    const key = dateKey(date)
    if (pendingHabitIds.current.has(habitId)) return

    const completed = checkins[key]?.includes(habitId) ?? false
    const asOf = dateKey(new Date())
    pendingHabitIds.current.add(habitId)
    setPendingHabits((current) => ({ ...current, [habitId]: true }))
    setProgressError('')
    setCheckins((current) => updateCheckins(current, key, habitId, !completed))
    try {
      const streak = await setHabitCheckin(habitId, key, !completed, asOf)
      setStreaks((current) => current.map((item) => item.habitId === habitId ? streak : item))
      setStreakError('')
    } catch (error) {
      setCheckins((current) => updateCheckins(current, key, habitId, completed))
      setProgressError(error instanceof Error ? error.message : 'Unable to save your check-in.')
    } finally {
      pendingHabitIds.current.delete(habitId)
      setPendingHabits((current) => {
        const updated = { ...current }
        delete updated[habitId]
        return updated
      })
    }
  }

  async function addHabit(habit: NewHabit) {
    const savedHabit = await createHabit(habit)
    setHabits((current) => [...current, savedHabit])
    setStreaks((current) => [...current, {
      habitId: savedHabit.id,
      currentStreak: 0,
      bestStreak: 0,
      unit: savedHabit.recurrence === 'weekly' ? 'weeks' : 'days',
    }])
  }

  const streakByHabit = useMemo(
    () => new Map(streaks.map((streak) => [streak.habitId, streak])),
    [streaks],
  )
  const activeStreakHabits = habits
    .flatMap((habit) => {
      const streak = streakByHabit.get(habit.id)
      return streak && streak.currentStreak > 0 ? [{ habit, streak }] : []
    })
    .sort((left, right) => right.streak.currentStreak - left.streak.currentStreak)

  return {
    habits,
    habitsLoading,
    habitsError,
    checkins,
    streaks,
    streakLoading,
    streakError,
    progressLoading,
    progressLoaded,
    progressError,
    pendingHabits,
    activeStreakHabits,
    addHabit,
    toggleCheckin,
    retryHabits: () => setHabitsReload((attempt) => attempt + 1),
    retryCheckins: () => setProgressReload((attempt) => attempt + 1),
    retryStreaks: () => setStreakReload((attempt) => attempt + 1),
  }
}
