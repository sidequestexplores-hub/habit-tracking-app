import type { Checkins, Habit, HabitStreak } from './habitTypes'
import { dateKey } from './habitTypes'

type YearDashboardProps = {
  year: number
  today: Date
  joinedAt: string
  habits: Habit[]
  checkins: Checkins
  streaks: HabitStreak[]
  onMoveYear: (amount: number) => void
}

const monthNames = Array.from({ length: 12 }, (_, month) => new Date(2026, month, 1).toLocaleDateString('en-US', { month: 'short' }))

function YearDashboard({ year, today, joinedAt, habits, checkins, streaks, onMoveYear }: YearDashboardProps) {
  const currentYear = today.getFullYear()
  const joinedDate = new Date(joinedAt)
  const joinedKey = dateKey(joinedDate)
  const yearStartKey = `${year}-01-01`
  const yearEndKey = `${year}-12-31`
  const todayKey = dateKey(today)
  const eligibleStartKey = joinedKey > yearStartKey ? joinedKey : yearStartKey
  const eligibleEndKey = todayKey < yearEndKey ? todayKey : yearEndKey
  const elapsedDays = eligibleStartKey <= eligibleEndKey
    ? Math.round((Date.parse(`${eligibleEndKey}T00:00:00Z`) - Date.parse(`${eligibleStartKey}T00:00:00Z`)) / 86400000) + 1
    : 0
  const eligibleCheckins = Object.entries(checkins).filter(([key]) => key >= eligibleStartKey && key <= eligibleEndKey)
  const totalDone = eligibleCheckins.reduce((sum, [, ids]) => sum + ids.length, 0)
  const possible = habits.length * elapsedDays
  const overallRate = possible ? Math.round((totalDone / possible) * 100) : 0
  const activeDays = new Set(eligibleCheckins.filter(([, ids]) => ids.length > 0).map(([key]) => key)).size
  const monthlyData = monthNames.map((name, month) => {
    const monthKey = `${year}-${String(month + 1).padStart(2, '0')}-`
    const completed = eligibleCheckins.reduce((sum, [key, ids]) => key.startsWith(monthKey) ? sum + ids.length : sum, 0)
    const monthStartKey = `${year}-${String(month + 1).padStart(2, '0')}-01`
    const monthEndKey = dateKey(new Date(year, month + 1, 0))
    const startKey = joinedKey > monthStartKey ? joinedKey : monthStartKey
    const endKey = todayKey < monthEndKey ? todayKey : monthEndKey
    const elapsedInMonth = startKey <= endKey
      ? Math.round((Date.parse(`${endKey}T00:00:00Z`) - Date.parse(`${startKey}T00:00:00Z`)) / 86400000) + 1
      : 0
    const possibleInMonth = habits.length * elapsedInMonth
    return { name, completed, rate: possibleInMonth ? Math.round(completed / possibleInMonth * 100) : 0, elapsedInMonth }
  })
  const peakMonth = monthlyData.reduce((best, month) => month.completed > best.completed ? month : best, monthlyData[0])
  const activeStreakCount = streaks.filter((streak) => streak.currentStreak > 0).length
  const bestDailyStreak = Math.max(0, ...streaks.filter((streak) => streak.unit === 'days').map((streak) => streak.bestStreak))
  const bestWeeklyStreak = Math.max(0, ...streaks.filter((streak) => streak.unit === 'weeks').map((streak) => streak.bestStreak))
  const streakByHabit = new Map(streaks.map((streak) => [streak.habitId, streak]))

  return (
    <div className="year-dashboard">
      <section className="year-overview-card">
        <div className="year-overview-copy">
          <span className="dashboard-kicker">YOUR YEAR IN LITTLE WINS</span>
          <h2>{year}, one day at a time<span>.</span></h2>
          <p>Every check-in is a moment you chose to show up for yourself.</p>
        </div>
        <div className="year-picker">
          <button aria-label="Previous year" onClick={() => onMoveYear(-1)}>‹</button>
          <strong>{year}</strong>
          <button aria-label="Next year" onClick={() => onMoveYear(1)} disabled={year >= currentYear}>›</button>
        </div>
      </section>

      <section className="year-stat-grid" aria-label="Year summary">
        <article className="year-stat-card featured"><span className="stat-icon">✦</span><div><span className="stat-label">COMPLETION RATE</span><strong>{elapsedDays ? <>{overallRate}<small>%</small></> : '—'}</strong><p>{totalDone} check-ins from {possible} possible since joining</p></div></article>
        <article className="year-stat-card"><span className="stat-icon soft-blue">◷</span><div><span className="stat-label">DAYS YOU SHOWED UP</span><strong>{activeDays}</strong><p>out of {elapsedDays} eligible days</p></div></article>
        <article className="year-stat-card"><span className="stat-icon soft-peach">♧</span><div><span className="stat-label">ACTIVE HABITS</span><strong>{habits.length}</strong><p>little routines in your week</p></div></article>
        <article className="year-stat-card"><span className="stat-icon soft-lavender">↗</span><div><span className="stat-label">BRIGHTEST MONTH</span><strong className="stat-month">{peakMonth.completed ? peakMonth.name : '—'}</strong><p>{peakMonth.completed ? `${peakMonth.completed} habit check-ins` : 'Your next win is waiting'}</p></div></article>
        <article className="year-stat-card streak-stat-card"><span className="stat-icon streak-stat-icon">🔥</span><div><span className="stat-label">STREAKS IN PROGRESS</span><strong>{activeStreakCount}</strong><p>habits with an active streak</p></div></article>
        <article className="year-stat-card streak-stat-card"><span className="stat-icon streak-stat-icon">🏆</span><div><span className="stat-label">PERSONAL BESTS</span><strong className="streak-best-value">{bestDailyStreak}d <i>·</i> {bestWeeklyStreak}w</strong><p>best daily · best weekly</p></div></article>
      </section>

      <section className="dashboard-panel habit-progress-panel">
        <div className="panel-heading"><div><span className="dashboard-kicker">YOUR ROUTINES, CELEBRATED</span><h3>Progress by habit</h3></div><span className="panel-note">Based on {elapsedDays} days elapsed</span></div>
        {habits.length ? <div className="habit-dashboard-list">
          {habits.map((habit) => {
            const monthStats = monthlyData.map((month, monthIndex) => {
              const prefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}-`
              const done = eligibleCheckins.reduce((sum, [key, ids]) => key.startsWith(prefix) ? sum + Number(ids.includes(habit.id)) : sum, 0)
              return { done, rate: month.elapsedInMonth ? Math.round(done / month.elapsedInMonth * 100) : 0 }
            })
            const completed = monthStats.reduce((sum, month) => sum + month.done, 0)
            const rate = elapsedDays ? Math.round(completed / elapsedDays * 100) : null
            const streak = streakByHabit.get(habit.id)
            return <article className="habit-year-row" key={habit.id}>
              <div className="habit-year-identity"><span className={`habit-icon ${habit.color}`}>{habit.icon}</span><div><strong>{habit.name}</strong><small>{completed} this year · 🔥 {streak?.currentStreak ?? 0} {streak?.unit ?? (habit.recurrence === 'weekly' ? 'weeks' : 'days')} · best {streak?.bestStreak ?? 0}</small></div></div>
              <div className="habit-year-months" aria-label={`${habit.name} monthly progress`}>
                {monthStats.map((month, index) => <div className="habit-month-cell" key={monthNames[index]} title={`${monthNames[index]}: ${month.done} check-ins${monthlyData[index].elapsedInMonth ? `, ${month.rate}%` : ''}`}>
                  <span className={`habit-month-bar${monthlyData[index].elapsedInMonth ? '' : ' upcoming'}`} style={{ height: `${monthlyData[index].elapsedInMonth ? Math.max(month.rate, month.done ? 5 : 0) : 0}%` }} />
                  <small>{monthNames[index]}</small>
                </div>)}
              </div>
              <div className="habit-year-score"><strong>{rate === null ? '—' : `${rate}%`}</strong><span>consistency</span></div>
            </article>
          })}
        </div> : <p className="empty-habits">Add habits in your weekly view to see your progress here.</p>}
        <div className="year-panel-footer"><span><span className="legend-check">✦</span> Your consistency is based on days elapsed, not future days.</span><span>Keep going at your own pace.</span></div>
      </section>

      <section className="dashboard-panel annual-chart-panel">
        <div className="panel-heading"><div><span className="dashboard-kicker">THE BIG PICTURE</span><h3>Month by month</h3></div><span className="chart-legend"><i /> Completion rate</span></div>
        <div className="annual-chart" role="img" aria-label={`Monthly completion rates for ${year}`}>
          {monthlyData.map((month, index) => (
            <div className={`chart-month${month.elapsedInMonth ? '' : ' upcoming'}`} key={month.name}>
              <div className="chart-bar-area"><div className="chart-bar-track"><span style={{ height: `${month.elapsedInMonth ? Math.max(month.rate, month.completed ? 5 : 0) : 0}%` }} /></div><strong>{month.elapsedInMonth ? `${month.rate}%` : '—'}</strong></div>
              <span className="chart-month-label">{monthNames[index]}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export default YearDashboard
