import type { Checkins, Habit, HabitStreak } from './habitTypes'
import { dateKey, startOfWeek } from './habitTypes'

type StreaksDashboardProps = {
  today: Date
  habits: Habit[]
  checkins: Checkins
  streaks: HabitStreak[]
  loading: boolean
  progressLoaded: boolean
  habitsError: string
  progressError: string
  streakError: string
  onRetryHabits: () => void
  onRetryCheckins: () => void
  onRetryStreaks: () => void
}

function StreaksDashboard({
  today,
  habits,
  checkins,
  streaks,
  loading,
  progressLoaded,
  habitsError,
  progressError,
  streakError,
  onRetryHabits,
  onRetryCheckins,
  onRetryStreaks,
}: StreaksDashboardProps) {
  const todayKey = dateKey(today)
  const habitIds = new Set(habits.map((habit) => habit.id))
  const checkinDatesByHabit = new Map(habits.map((habit) => [habit.id, new Set<string>()]))
  let totalCheckins = 0

  Object.entries(checkins).forEach(([date, ids]) => {
    if (date > todayKey) return
    const activeIds = new Set(ids.filter((id) => habitIds.has(id)))
    if (!activeIds.size) return
    activeIds.forEach((id) => {
      checkinDatesByHabit.get(id)?.add(date)
      totalCheckins += 1
    })
  })

  const streakByHabit = new Map(streaks.map((streak) => [streak.habitId, streak]))
  const activeStreakCount = streaks.filter((streak) => habitIds.has(streak.habitId) && streak.currentStreak > 0).length
  const bestDailyStreak = Math.max(0, ...streaks.filter((streak) => habitIds.has(streak.habitId) && streak.unit === 'days').map((streak) => streak.bestStreak))
  const bestWeeklyStreak = Math.max(0, ...streaks.filter((streak) => habitIds.has(streak.habitId) && streak.unit === 'weeks').map((streak) => streak.bestStreak))
  const thisWeek = startOfWeek(today)
  const historyWeeks = Array.from({ length: 26 }, (_, index) => {
    const start = new Date(thisWeek)
    start.setDate(start.getDate() - (25 - index) * 7)
    return start
  })
  const errors = [
    { title: 'Habits', message: habitsError, onRetry: onRetryHabits },
    { title: 'Check-ins', message: progressError && !progressLoaded ? progressError : '', onRetry: onRetryCheckins },
    { title: 'Streaks', message: streakError, onRetry: onRetryStreaks },
  ].filter((error) => error.message)
  const hasUnavailableData = errors.length > 0

  return (
    <div className="streaks-dashboard">
      <header className="streaks-section-heading">
        <div>
          <span className="dashboard-kicker">YOUR HABITS, OVER TIME</span>
          <h2>Every streak has a story<span>.</span></h2>
        </div>
        <p>Celebrate today's rhythm and the personal bests you've built along the way.</p>
      </header>

      {progressError && progressLoaded && <p className="streaks-notice" role="status">{progressError}</p>}

      {errors.map((error) => (
        <p className="streaks-error" role="alert" key={error.title}>
          <span>{error.message}</span>
          <button type="button" onClick={error.onRetry}>Try again</button>
        </p>
      ))}

      {loading ? <p className="streaks-status" role="status">Gathering your streak history...</p>
        : hasUnavailableData ? null
          : !habits.length ? <p className="streaks-empty">Add a habit and your streak story will start here.</p>
            : <>
              <section className="streaks-summary" aria-label="Streak highlights">
                <article className="streaks-summary-card streaks-summary-current">
                  <span className="streaks-summary-icon" aria-hidden="true">🔥</span>
                  <div><span>STREAKS IN PROGRESS</span><strong>{activeStreakCount}</strong><small>habits building momentum</small></div>
                </article>
                <article className="streaks-summary-card">
                  <span className="streaks-summary-icon" aria-hidden="true">✦</span>
                  <div><span>BEST DAILY RUN</span><strong>{bestDailyStreak || '—'}{bestDailyStreak > 0 && <small> days</small>}</strong><small>your longest daily streak</small></div>
                </article>
                <article className="streaks-summary-card">
                  <span className="streaks-summary-icon" aria-hidden="true">↗</span>
                  <div><span>BEST WEEKLY RUN</span><strong>{bestWeeklyStreak || '—'}{bestWeeklyStreak > 0 && <small> weeks</small>}</strong><small>your longest weekly streak</small></div>
                </article>
                <article className="streaks-summary-card">
                  <span className="streaks-summary-icon" aria-hidden="true">✓</span>
                  <div><span>CHECK-INS MADE</span><strong>{totalCheckins}</strong><small>across your current habits</small></div>
                </article>
              </section>

              <section className="streak-habit-section" aria-labelledby="streak-habits-heading">
                <div className="streak-habits-heading">
                  <div><span className="dashboard-kicker">ONE HABIT AT A TIME</span><h3 id="streak-habits-heading">Your streaks by habit</h3></div>
                  <span>{habits.length} {habits.length === 1 ? 'habit' : 'habits'}</span>
                </div>
                <div className="streak-habit-grid">
                  {habits.map((habit) => {
                    const streak = streakByHabit.get(habit.id)
                    const unit = streak?.unit ?? (habit.recurrence === 'weekly' ? 'weeks' : 'days')
                    const completedDates = checkinDatesByHabit.get(habit.id) ?? new Set<string>()
                    const weeklyHabit = unit === 'weeks'
                    const unitLabel = unit === 'days' ? 'day' : 'week'
                    const recentCheckins = [...completedDates].filter((date) => date >= dateKey(historyWeeks[0])).length
                    const monthLabels = historyWeeks.map((week, index) => (
                      index === 0 || week.getMonth() !== historyWeeks[index - 1].getMonth()
                        ? week.toLocaleDateString('en-US', { month: 'short' })
                        : ''
                    ))

                    return (
                      <article className="streak-habit-card" key={habit.id}>
                        <header className="streak-habit-header">
                          <div className="streak-habit-identity">
                            <span className={`habit-icon ${habit.color}`}>{habit.icon}</span>
                            <div><h4 title={habit.name}>{habit.name}</h4><span>{weeklyHabit ? 'Weekly habit' : 'Daily habit'}</span></div>
                          </div>
                          <span className={`streak-habit-type${weeklyHabit ? ' weekly' : ''}`}>{weeklyHabit ? 'WEEKLY' : 'DAILY'}</span>
                        </header>

                        <div className="streak-habit-metrics">
                          <div className="streak-habit-metric current">
                            <span>🔥 CURRENT</span>
                            <strong>{streak?.currentStreak ?? 0}<small> {(streak?.currentStreak ?? 0) === 1 ? unitLabel : unit}</small></strong>
                          </div>
                          <div className="streak-habit-metric best">
                            <span>✦ BEST EVER</span>
                            <strong>{streak?.bestStreak ?? 0}<small> {(streak?.bestStreak ?? 0) === 1 ? unitLabel : unit}</small></strong>
                          </div>
                        </div>

                        <div className="streak-history-heading">
                          <span>LAST 26 WEEKS</span>
                          <span>{recentCheckins} check-ins</span>
                        </div>
                        <div
                          className={`streak-history-scroll ${weeklyHabit ? 'weekly' : 'daily'}`}
                          role="img"
                          aria-label={`${habit.name}: ${recentCheckins} check-ins in the last 26 weeks`}
                        >
                          <div className="streak-history-weeks">
                            {historyWeeks.map((week, weekIndex) => {
                              const weekKey = dateKey(week)
                              const weekEnd = new Date(week)
                              weekEnd.setDate(weekEnd.getDate() + 7)
                              const weekHasCheckin = [...completedDates].some((date) => date >= weekKey && date < dateKey(weekEnd))

                              return (
                                <div className="streak-history-week" key={weekKey}>
                                  {weeklyHabit
                                    ? <span className={`streak-history-cell${weekHasCheckin ? ' complete' : ''}`} aria-hidden="true" />
                                    : Array.from({ length: 7 }, (_, dayIndex) => {
                                      const day = new Date(week)
                                      day.setDate(day.getDate() + dayIndex)
                                      const dayKey = dateKey(day)
                                      const completed = dayKey <= todayKey && completedDates.has(dayKey)
                                      return <span className={`streak-history-cell${completed ? ' complete' : ''}${dayKey > todayKey ? ' future' : ''}`} key={dayKey} aria-hidden="true" />
                                    })}
                                  <small>{monthLabels[weekIndex]}</small>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </section>
              <p className="streaks-footnote"><span aria-hidden="true">✦</span> Your personal best is calculated from your full check-in history. The activity timeline shows the last 26 weeks.</p>
            </>}
    </div>
  )
}

export default StreaksDashboard
