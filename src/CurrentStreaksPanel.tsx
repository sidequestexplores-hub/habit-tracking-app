import type { Habit, HabitStreak } from './habitTypes'

type CurrentStreaksPanelProps = {
  titleId: string
  hasHabits: boolean
  activeStreakHabits: Array<{ habit: Habit; streak: HabitStreak }>
  loading: boolean
  error: string
  onRetry: () => void
}

function CurrentStreaksPanel({
  titleId,
  hasHabits,
  activeStreakHabits,
  loading,
  error,
  onRetry,
}: CurrentStreaksPanelProps) {
  return (
    <section className="streak-panel" aria-labelledby={titleId}>
      <div className="streak-panel-heading">
        <span className="streak-flame" aria-hidden="true">🔥</span>
        <div>
          <p className="dashboard-kicker">SMALL WINS, LINKED TOGETHER</p>
          <h2 id={titleId}>Your streaks</h2>
        </div>
        <span className="streak-rule">Weekly habits count once a week</span>
      </div>
      {error && <p className="progress-error" role="alert">
        {error}
        <button type="button" onClick={onRetry}>Try again</button>
      </p>}
      {loading ? <p className="streak-empty" role="status">Gathering your streaks…</p>
        : !hasHabits ? <p className="streak-empty">Add a habit to start building a streak.</p>
          : !activeStreakHabits.length ? <p className="streak-empty">Check in to start building a streak.</p>
            : <div className="streak-grid">
              {activeStreakHabits.map(({ habit, streak }) => {
                const unit = streak.unit
                const current = streak.currentStreak
                const best = streak.bestStreak
                return <article className="streak-card active" key={habit.id}>
                  <div className="streak-card-identity">
                    <span className={`habit-icon ${habit.color}`}>{habit.icon}</span>
                    <div className="streak-card-copy">
                      <strong title={habit.name}>{habit.name}</strong>
                      <span>{unit === 'days' ? 'Daily habit' : 'Weekly habit'}</span>
                    </div>
                  </div>
                  <div className="streak-metric streak-metric-current">
                    <span className="streak-metric-label"><i aria-hidden="true">🔥</i> CURRENT</span>
                    <div><strong>{current}</strong><small>{unit === 'days' ? current === 1 ? 'day' : 'days' : current === 1 ? 'week' : 'weeks'}</small></div>
                  </div>
                  <div className="streak-metric streak-metric-best">
                    <span className="streak-metric-label"><i aria-hidden="true">✦</i> BEST</span>
                    <div><strong>{best}</strong><small>{unit === 'days' ? best === 1 ? 'day' : 'days' : best === 1 ? 'week' : 'weeks'}</small></div>
                  </div>
                </article>
              })}
            </div>}
    </section>
  )
}

export default CurrentStreaksPanel
