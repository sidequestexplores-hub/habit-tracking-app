import { useEffect, useMemo, useState } from 'react'
import type { Checkins, Habit, HabitStreak } from './habitTypes'
import { dateKey } from './habitTypes'

type MonthlyHabitViewProps = {
  month: Date
  today: Date
  joinedAt: string
  habits: Habit[]
  checkins: Checkins
  streaks: HabitStreak[]
  onMoveMonth: (amount: number) => void
  onToggleCheckin: (habitId: string, date: Date) => void
}

const weekLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function MonthlyHabitView({ month, today, joinedAt, habits, checkins, streaks, onMoveMonth, onToggleCheckin }: MonthlyHabitViewProps) {
  const [selectedDate, setSelectedDate] = useState(() => new Date(today.getFullYear(), today.getMonth(), today.getDate()))
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  useEffect(() => {
    setSelectedDate(year === today.getFullYear() && monthIndex === today.getMonth()
      ? new Date(today.getFullYear(), today.getMonth(), today.getDate())
      : new Date(year, monthIndex, 1))
  }, [monthIndex, today, year])
  const firstDayOffset = (new Date(year, monthIndex, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const joinedDate = new Date(joinedAt)
  const joinedKey = dateKey(joinedDate)
  const monthStartKey = dateKey(new Date(year, monthIndex, 1))
  const monthEndKey = dateKey(new Date(year, monthIndex, daysInMonth))
  const todayKey = dateKey(today)
  const eligibleStartKey = joinedKey > monthStartKey ? joinedKey : monthStartKey
  const eligibleEndKey = todayKey < monthEndKey ? todayKey : monthEndKey
  const eligibleDays = eligibleStartKey <= eligibleEndKey
    ? Math.round((Date.parse(`${eligibleEndKey}T00:00:00Z`) - Date.parse(`${eligibleStartKey}T00:00:00Z`)) / 86400000) + 1
    : 0
  const calendarDays = useMemo(() => Array.from({ length: Math.ceil((firstDayOffset + daysInMonth) / 7) * 7 }, (_, index) => {
    const day = index - firstDayOffset + 1
    return day > 0 && day <= daysInMonth ? new Date(year, monthIndex, day) : null
  }), [daysInMonth, firstDayOffset, monthIndex, year])
  const monthlyHabitProgress = habits.map((habit) => ({
    habit,
    completedDays: calendarDays.filter((date) => (
      date !== null &&
      dateKey(date) >= eligibleStartKey &&
      dateKey(date) <= eligibleEndKey &&
      (checkins[dateKey(date)]?.includes(habit.id) ?? false)
    )).length,
  }))
  const selectedKey = dateKey(selectedDate)
  const selectedHabits = checkins[selectedKey] ?? []
  const isSelectedFuture = selectedKey > dateKey(today)
  const monthCompletions = Object.entries(checkins).reduce((total, [key, ids]) => (
    key >= eligibleStartKey && key <= eligibleEndKey
      ? total + ids.length
      : total
  ), 0)
  const activeStreaks = streaks.filter((streak) => streak.currentStreak > 0).length
  const longestCurrentStreak = streaks.reduce<HabitStreak | undefined>(
    (longest, streak) => streak.currentStreak > (longest?.currentStreak ?? 0) ? streak : longest,
    undefined,
  )

  function selectDay(date: Date) {
    setSelectedDate(new Date(date.getFullYear(), date.getMonth(), date.getDate()))
  }

  return (
    <section className="month-card" aria-label="Monthly habit tracker">
      <div className="month-toolbar">
        <div><h2>{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h2><p>One day at a time, all month long.</p></div>
        <div className="week-actions">
          <button className="today-button" onClick={() => { onMoveMonth(0); selectDay(today) }}>Today</button>
          <div className="week-arrows">
            <button aria-label="Previous month" onClick={() => onMoveMonth(-1)}>‹</button>
            <button aria-label="Next month" onClick={() => onMoveMonth(1)}>›</button>
          </div>
        </div>
      </div>
      <div className="month-summary" aria-label="Monthly habit and streak stats">
        <div className="month-stat"><strong>{monthCompletions}</strong><span>check-ins this month</span></div>
        <div className="month-stat"><strong>{habits.length}</strong><span>active {habits.length === 1 ? 'habit' : 'habits'}</span></div>
        <div className="month-stat streak-month-stat"><strong>🔥 {activeStreaks}</strong><span>streaks in progress</span></div>
        <div className="month-stat streak-month-stat"><strong>{longestCurrentStreak ? `${longestCurrentStreak.currentStreak} ${longestCurrentStreak.unit === 'days' ? 'd' : 'w'}` : '—'}</strong><span>longest active streak</span></div>
      </div>
      <div className="month-trend-panel">
        <div className="month-trend-heading">
          <div><span className="dashboard-kicker">YOUR MONTHLY RHYTHM</span><h3>Habit check-ins</h3></div>
          <span className="month-trend-total">{eligibleDays ? `Full bar = ${eligibleDays} eligible days` : 'No eligible days'}</span>
        </div>
        {eligibleDays && monthlyHabitProgress.length ? <div className="month-habit-progress-list" aria-label={`${month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} check-ins by habit`}>
          {monthlyHabitProgress.map(({ habit, completedDays }) => (
            <div className="month-habit-progress-row" key={habit.id}>
              <div className="month-habit-progress-name">
                <span className={`habit-icon ${habit.color}`}>{habit.icon}</span>
                <strong title={habit.name}>{habit.name}</strong>
              </div>
              <div
                className="month-habit-progress-track"
                role="meter"
                aria-label={`${habit.name}: ${completedDays} of ${eligibleDays} eligible days`}
                aria-valuemin={0}
                aria-valuemax={eligibleDays}
                aria-valuenow={completedDays}
              >
                <span style={{ width: `${(completedDays / eligibleDays) * 100}%` }} />
              </div>
              <span className="month-habit-progress-count">{completedDays}<small> / {eligibleDays} days</small></span>
            </div>
          ))}
        </div> : <p className="month-habit-progress-empty">{habits.length ? 'No eligible days in this month since you joined.' : 'Add a habit to see your monthly progress.'}</p>}
      </div>
      <div className="month-layout">
        <div className="calendar-grid" role="grid" aria-label={month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}>
          {weekLabels.map((label) => <div className="calendar-weekday" key={label}>{label}</div>)}
          {calendarDays.map((date, index) => {
            if (!date) return <div className="calendar-blank" key={`blank-${index}`} />
            const key = dateKey(date)
            const doneCount = checkins[key]?.length ?? 0
            const isToday = key === dateKey(today)
            const isFuture = key > dateKey(today)
            return <button
              key={key}
              className={`calendar-day${isToday ? ' today' : ''}${key === selectedKey ? ' selected' : ''}${isFuture ? ' future' : ''}${doneCount ? ' has-checkins' : ''}`}
              onClick={() => selectDay(date)}
              aria-label={`${date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}, ${doneCount} completed ${doneCount === 1 ? 'habit' : 'habits'}`}
              aria-pressed={key === selectedKey}
            >
              <span className="calendar-day-number">{date.getDate()}</span>
              <span className="calendar-markers">{habits.slice(0, 4).map((habit) => (
                <i className={checkins[key]?.includes(habit.id) ? 'complete' : ''} key={habit.id} />
              ))}</span>
            </button>
          })}
        </div>

        <aside className="selected-day-panel">
          <div className="selected-date-label">YOUR DAY</div>
          <h3>{selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</h3>
          <p className="selected-day-caption">{isSelectedFuture ? 'A fresh chance is coming.' : selectedKey === dateKey(today) ? 'Make today count, gently.' : 'Look at what you showed up for.'}</p>
          {habits.length ? <div className="day-habit-list">
            {habits.map((habit) => {
              const done = selectedHabits.includes(habit.id)
              return <button
                className={`day-habit${done ? ' done' : ''}`}
                key={habit.id}
                onClick={() => onToggleCheckin(habit.id, selectedDate)}
                disabled={isSelectedFuture}
                aria-pressed={done}
              >
                <span className={`habit-icon ${habit.color}`}>{habit.icon}</span>
                <span className="day-habit-name">{habit.name}</span>
                <span className="day-habit-check">{done ? '✓' : ''}</span>
              </button>
            })}
          </div> : <p className="empty-habits">Add a habit in the weekly view to start tracking.</p>}
          {isSelectedFuture && <p className="future-note">Future check-ins unlock on the day.</p>}
        </aside>
      </div>
      <div className="week-footer"><span><span className="legend-check">●</span> Dots show completed habits</span><span>Progress, not perfection <span className="footer-heart">♥</span></span></div>
    </section>
  )
}

export default MonthlyHabitView
