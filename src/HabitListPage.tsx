import type { Habit, HabitCategory, HabitStreak } from './habitTypes'

type HabitListPageProps = {
  habits: Habit[]
  streaks: HabitStreak[]
  habitsLoading: boolean
  habitsError: string
  streakLoading: boolean
  streakError: string
  onRetryHabits: () => void
  onRetryStreaks: () => void
}

const categoryOrder: HabitCategory[] = ['work', 'health', 'social', 'family', 'skill', 'other']

function categoryLabel(category: HabitCategory) {
  return `${category[0].toUpperCase()}${category.slice(1)}`
}

function HabitListPage({
  habits,
  streaks,
  habitsLoading,
  habitsError,
  streakLoading,
  streakError,
  onRetryHabits,
  onRetryStreaks,
}: HabitListPageProps) {
  const streakByHabit = new Map(streaks.map((streak) => [streak.habitId, streak]))
  const habitsByCategory = new Map<HabitCategory, Habit[]>()
  habits.forEach((habit) => {
    const category = habit.category ?? 'other'
    const categoryHabits = habitsByCategory.get(category) ?? []
    categoryHabits.push(habit)
    habitsByCategory.set(category, categoryHabits)
  })

  return (
    <section className="habit-list-page" aria-labelledby="habit-list-title">
      <header className="habit-list-heading">
        <div>
          <span className="dashboard-kicker">YOUR ROUTINES, ALL IN ONE PLACE</span>
          <h2 id="habit-list-title">Your habits<span>.</span></h2>
          <p>A simple look at the routines you’re building.</p>
        </div>
        {!habitsLoading && !habitsError && <span className="habit-list-count">{habits.length} {habits.length === 1 ? 'habit' : 'habits'}</span>}
      </header>

      {habitsError && <p className="habit-list-error" role="alert">
        {habitsError}
        <button type="button" onClick={onRetryHabits}>Try again</button>
      </p>}
      {streakError && <p className="habit-list-error" role="alert">
        Streak details couldn’t be loaded: {streakError}
        <button type="button" onClick={onRetryStreaks}>Try again</button>
      </p>}

      {habitsLoading ? <p className="habit-list-state" role="status">Loading your habits…</p>
        : habitsError ? null
          : !habits.length ? <p className="habit-list-state">No habits yet. Add one to get started.</p>
            : <div className="habit-category-list">
              {categoryOrder.map((category) => {
                const categoryHabits = habitsByCategory.get(category)
                if (!categoryHabits?.length) return null

                return (
                  <section className="habit-category-group" key={category} aria-labelledby={`habit-category-${category}`}>
                    <header className="habit-category-heading">
                      <h3 id={`habit-category-${category}`}>{categoryLabel(category)}</h3>
                      <span>{categoryHabits.length} {categoryHabits.length === 1 ? 'habit' : 'habits'}</span>
                    </header>
                    <div className="habit-list">
                      {categoryHabits.map((habit) => {
                        const streak = streakByHabit.get(habit.id)
                        const unit = streak?.unit ?? (habit.recurrence === 'weekly' ? 'weeks' : 'days')

                        return (
                          <article className="habit-list-card" key={habit.id}>
                            <div className="habit-list-identity">
                              <span className={`habit-icon ${habit.color}`}>{habit.icon}</span>
                              <div>
                                <h4 title={habit.name}>{habit.name}</h4>
                                <p>{habit.description?.trim() || 'No description added.'}</p>
                              </div>
                            </div>
                            <div className="habit-list-details">
                              <span className={`habit-list-frequency${unit === 'weeks' ? ' weekly' : ''}`}>
                                {unit === 'weeks' ? 'Weekly' : 'Daily'}
                              </span>
                            </div>
                            <div className="habit-list-stats">
                              {streakLoading
                                ? <span className="habit-list-streak-loading">Loading streak…</span>
                                : streakError
                                  ? <span className="habit-list-streak-loading">Streak details unavailable</span>
                                  : <>
                                    <span><small>Current</small><strong>{streak ? `${streak.currentStreak} ${streak.currentStreak === 1 ? unit.slice(0, -1) : unit}` : '—'}</strong></span>
                                    <span><small>Best</small><strong>{streak ? `${streak.bestStreak} ${streak.bestStreak === 1 ? unit.slice(0, -1) : unit}` : '—'}</strong></span>
                                  </>}
                            </div>
                          </article>
                        )
                      })}
                    </div>
                  </section>
                )
              })}
            </div>}
    </section>
  )
}

export default HabitListPage
