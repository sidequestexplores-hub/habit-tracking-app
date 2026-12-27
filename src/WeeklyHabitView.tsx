import type { Checkins, Habit } from './habitTypes'
import { dateKey } from './habitTypes'

type WeeklyHabitViewProps = {
  today: Date
  weekDates: Date[]
  monthLabel: string
  habits: Habit[]
  habitsLoading: boolean
  habitsError: string
  checkins: Checkins
  progressLoading: boolean
  progressLoaded: boolean
  progressError: string
  pendingHabits: Record<string, boolean>
  onToday: () => void
  onMoveWeek: (amount: number) => void
  onRetryHabits: () => void
  onRetryCheckins: () => void
  onToggleCheckin: (habitId: string, date: Date) => void | Promise<void>
}

const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function WeeklyHabitView({
  today,
  weekDates,
  monthLabel,
  habits,
  habitsLoading,
  habitsError,
  checkins,
  progressLoading,
  progressLoaded,
  progressError,
  pendingHabits,
  onToday,
  onMoveWeek,
  onRetryHabits,
  onRetryCheckins,
  onToggleCheckin,
}: WeeklyHabitViewProps) {
  const dailyHabitCompletions = weekDates.map((date) => habits.reduce(
    (total, habit) => total + Number(checkins[dateKey(date)]?.includes(habit.id) ?? false),
    0,
  ))
  const weeklyHabitCompletions = dailyHabitCompletions.reduce((total, count) => total + count, 0)

  return (
    <section className="week-card" aria-label="Weekly habit tracker">
      <div className="week-toolbar">
        <div>
          <h2>{monthLabel}</h2>
          <p>Your progress, without the pressure.</p>
        </div>
        <div className="week-actions">
          <button className="today-button" onClick={onToday}>Today</button>
          <div className="week-arrows">
            <button aria-label="Previous week" onClick={() => onMoveWeek(-1)}>‹</button>
            <button aria-label="Next week" onClick={() => onMoveWeek(1)}>›</button>
          </div>
        </div>
      </div>

      {progressError && <p className="progress-error" role="alert">
        {progressError}
        <button type="button" onClick={onRetryCheckins}>Try again</button>
      </p>}

      <div className="tracker-wrap">
        <div className="tracker-grid tracker-header">
          <div className="habit-column-label">HABITS</div>
          {weekDates.map((date, index) => {
            const isToday = dateKey(date) === dateKey(today)
            return <div className={`day-heading${isToday ? ' is-today' : ''}`} key={dateKey(date)}>
              <span>{dayLabels[index]}</span><strong>{date.getDate()}</strong>
            </div>
          })}
          <div className="week-count-heading"><span>WEEK</span><small>CHECK-INS</small></div>
        </div>

        {habitsLoading || progressLoading ? <div className="habit-load-state" role="status">Gathering your habits and check-ins…</div>
          : habitsError ? <div className="habit-load-state error" role="alert"><span>{habitsError}</span><button type="button" onClick={onRetryHabits}>Try again</button></div>
            : !progressLoaded ? <div className="habit-load-state error" role="alert"><span>{progressError || 'Unable to load check-ins.'}</span><button type="button" onClick={onRetryCheckins}>Try again</button></div>
              : habits.length ? <>
                {habits.map((habit) => {
                  const checkinsThisWeek = weekDates.reduce(
                    (total, date) => total + Number(checkins[dateKey(date)]?.includes(habit.id) ?? false),
                    0,
                  )
                  return (
                    <div className="tracker-grid habit-row" key={habit.id}>
                      <div className="habit-info"><span className={`habit-icon ${habit.color}`}>{habit.icon}</span><span className="habit-name">{habit.name}</span></div>
                      {weekDates.map((date) => {
                        const done = checkins[dateKey(date)]?.includes(habit.id) ?? false
                        const isFuture = dateKey(date) > dateKey(today)
                        const isToday = dateKey(date) === dateKey(today)
                        return <div className={`check-cell${isToday ? ' is-today' : ''}`} key={dateKey(date)}>
                          <button
                            className={`check-button${done ? ' checked' : ''}${isFuture ? ' future' : ''}`}
                            onClick={() => onToggleCheckin(habit.id, date)}
                            disabled={isFuture || Boolean(pendingHabits[habit.id])}
                            aria-label={`${done ? 'Unmark' : 'Mark'} ${habit.name} for ${date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}`}
                            aria-pressed={done}
                          >{done && <span>✓</span>}</button>
                        </div>
                      })}
                      <div className="habit-week-count" aria-label={`${checkinsThisWeek} check-ins out of 7 days`}>
                        <strong>{checkinsThisWeek}</strong><small>/7</small>
                      </div>
                    </div>
                  )
                })}
                <div className="tracker-grid completion-summary-row">
                  <div className="completion-summary-label">DAILY TOTAL</div>
                  {dailyHabitCompletions.map((completed, index) => (
                    <div className={`daily-completion-count${dateKey(weekDates[index]) === dateKey(today) ? ' is-today' : ''}`} key={dateKey(weekDates[index])} aria-label={`${completed} of ${habits.length} habits completed on ${dayLabels[index]}`}>
                      <strong>{completed}</strong><small>/{habits.length}</small>
                    </div>
                  ))}
                  <div className="habit-week-count summary-week-count" aria-label={`${weeklyHabitCompletions} check-ins out of ${habits.length * 7} possible this week`}>
                    <strong>{weeklyHabitCompletions}</strong><small>/{habits.length * 7}</small>
                  </div>
                </div>
              </> : <div className="empty-habits">Your list is ready for its first little win. Add a habit to begin.</div>}

      </div>
      <div className="week-footer"><span><span className="legend-check">✓</span> Tap a circle to track your progress</span><span>Progress, not perfection <span className="footer-heart">♥</span></span></div>
    </section>
  )
}

export default WeeklyHabitView
