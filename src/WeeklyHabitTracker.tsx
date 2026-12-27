import { useEffect, useMemo, useRef, useState } from 'react'
import MonthlyHabitView from './MonthlyHabitView'
import ProfilePage from './ProfilePage'
import YearDashboard from './YearDashboard'
import GrowthVisual from './GrowthVisual'
import type { Checkins, Habit, HabitStreak } from './habitTypes'
import { dateKey, startOfWeek } from './habitTypes'
import './App.css'
import AddHabitModal from './AddHabitModal'
import './Auth.css'
import { createHabit, fetchCheckins, fetchHabits, fetchStreaks, importCheckins, setHabitCheckin, type NewHabit } from './lib/habitApi'

type ViewMode = 'week' | 'month' | 'year' | 'profile'

const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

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

type WeeklyHabitTrackerProps = {
  userId: string
  userEmail: string
  displayName?: string
  userCreatedAt: string
  emailVerified: boolean
  onSignOut: () => void
}

function WeeklyHabitTracker({ userId, userEmail, displayName, userCreatedAt, emailVerified, onSignOut }: WeeklyHabitTrackerProps) {
  const today = useMemo(() => new Date(), [])
  const [viewMode, setViewMode] = useState<ViewMode>('week')
  const [weekStart, setWeekStart] = useState(() => startOfWeek(today))
  const [monthCursor, setMonthCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [yearCursor, setYearCursor] = useState(today.getFullYear())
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
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const accountMenuRef = useRef<HTMLDivElement>(null)
  const [showAddHabit, setShowAddHabit] = useState(false)
  const accountName = displayName?.trim() || userEmail.split('@')[0] || 'Your space'
  const accountInitials = accountName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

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

  useEffect(() => {
    if (!accountMenuOpen) return

    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !accountMenuRef.current?.contains(event.target)) {
        setAccountMenuOpen(false)
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setAccountMenuOpen(false)
    }

    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [accountMenuOpen])

  const weekDates = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart)
    date.setDate(weekStart.getDate() + index)
    return date
  }), [weekStart])

  const weekDone = weekDates.reduce((total, date) => total + (checkins[dateKey(date)]?.length ?? 0), 0)
  const possibleCheckins = habits.reduce((total, habit) => total + (habit.recurrence === 'weekly' ? 1 : 7), 0)
  const completedCheckins = habits.reduce((total, habit) => {
    const habitCheckins = weekDates.reduce(
      (count, date) => count + Number(checkins[dateKey(date)]?.includes(habit.id) ?? false),
      0,
    )
    return total + (habit.recurrence === 'weekly' ? Number(habitCheckins > 0) : habitCheckins)
  }, 0)
  const progress = possibleCheckins ? Math.round((completedCheckins / possibleCheckins) * 100) : 0
  const activeStreakCount = streaks.filter((streak) => streak.currentStreak > 0).length
  const weekRangeLabel = `${weekDates[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${weekDates[6].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
  const monthLabel = weekDates[0].getMonth() === weekDates[6].getMonth()
    ? weekDates[0].toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : `${weekDates[0].toLocaleDateString('en-US', { month: 'short' })} – ${weekDates[6].toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`

  function moveWeek(amount: number) {
    setWeekStart((current) => {
      const next = new Date(current)
      next.setDate(next.getDate() + amount * 7)
      return next
    })
  }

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
    setShowAddHabit(false)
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

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#home" aria-label="Little Wins home">
          <span className="brand-mark">✳</span>
          <span>little wins<span className="brand-period">.</span></span>
        </a>
        <div className="sidebar-label">YOUR SPACE</div>
        <button className={`nav-item${viewMode === 'week' ? ' active' : ''}`} onClick={() => setViewMode('week')}><span className="nav-icon">▦</span> Weekly view</button>
        <button className={`nav-item${viewMode === 'month' ? ' active' : ''}`} onClick={() => setViewMode('month')}><span className="nav-icon">▦</span> Monthly view</button>
        <button className={`nav-item${viewMode === 'year' ? ' active' : ''}`} onClick={() => setViewMode('year')}><span className="nav-icon">▤</span> Year dashboard</button>
        <div className="sidebar-note">
          <span className="note-sparkle">✦</span>
          <p>Small steps every day add up to big change.</p>
          <span className="note-author">A little reminder</span>
        </div>
      </aside>

      <section className="main-content" id={viewMode}>
        <header className="topbar">
          <span className="breadcrumb">My space <span>/</span> <strong>{viewMode === 'week' ? 'Weekly view' : viewMode === 'month' ? 'Monthly view' : viewMode === 'year' ? 'Year dashboard' : 'Profile'}</strong></span>
          <div className="account-actions">
            <span className="today-pill"><span className="today-dot" /> TODAY, {today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()}</span>
            <div className="account-menu" ref={accountMenuRef}>
              <button
                className="account-menu-trigger"
                type="button"
                aria-expanded={accountMenuOpen}
                aria-controls="account-menu-popover"
                onClick={() => setAccountMenuOpen((open) => !open)}
              >
                <span className="account-avatar" aria-hidden="true">{accountInitials || '✳'}</span>
                <span className="account-identity"><strong>{accountName}</strong><small>My account</small></span>
                <span className="account-chevron" aria-hidden="true">{accountMenuOpen ? '⌃' : '⌄'}</span>
              </button>
              {accountMenuOpen && <div className="account-menu-popover" id="account-menu-popover" aria-label="Account options">
                <div className="account-menu-heading">
                  <strong>{accountName}</strong>
                  <span>{userEmail}</span>
                </div>
                <button type="button" onClick={() => { setViewMode('profile'); setAccountMenuOpen(false) }}>
                  <span aria-hidden="true">◎</span> Profile
                </button>
                <button type="button" onClick={() => { setAccountMenuOpen(false); onSignOut() }}>
                  <span aria-hidden="true">↪</span> Log out
                </button>
              </div>}
            </div>
          </div>
        </header>

        <div className="view-switcher" role="tablist" aria-label="Choose tracker view">
          <button role="tab" aria-selected={viewMode === 'week'} className={viewMode === 'week' ? 'selected' : ''} onClick={() => setViewMode('week')}>Week</button>
          <button role="tab" aria-selected={viewMode === 'month'} className={viewMode === 'month' ? 'selected' : ''} onClick={() => setViewMode('month')}>Month</button>
          <button role="tab" aria-selected={viewMode === 'year'} className={viewMode === 'year' ? 'selected' : ''} onClick={() => setViewMode('year')}>Year dashboard</button>
        </div>

        <section className="growth-hero" aria-label="Your habit growth">
          <div className="growth-copy">
            <p className="eyebrow">{viewMode === 'profile' ? 'YOUR ACCOUNT' : displayName?.trim() ? `NICE TO SEE YOU, ${displayName.trim().split(/\s+/)[0].toUpperCase()} · ` : ''}{viewMode === 'year' ? 'THE LONG VIEW' : viewMode === 'month' ? 'A MONTH OF LITTLE WINS' : viewMode === 'profile' ? 'YOUR DETAILS' : 'YOUR ROUTINE, AT A GLANCE'}</p>
            <h1>{viewMode === 'year' ? 'Look how far you’ve come' : viewMode === 'month' ? 'Make room for good habits' : viewMode === 'profile' ? 'Your profile' : 'A week of little wins'}<span>.</span></h1>
            <p className="heading-subtitle">{viewMode === 'year' ? 'A whole year of showing up, in one place.' : viewMode === 'month' ? 'See the rhythm of your habits across the month.' : viewMode === 'profile' ? 'A little space for the person behind the progress.' : 'Show up for yourself, one day at a time.'}</p>
            <div className="growth-tags">
              <span className="growth-tag"><span aria-hidden="true">🔥</span>{activeStreakCount ? `${activeStreakCount} ${activeStreakCount === 1 ? 'streak' : 'streaks'} growing` : 'Ready to grow a streak'}</span>
              <span className="growth-tag"><span className="growth-check-mark" aria-hidden="true">✓</span>{weekDone} check-ins · {weekRangeLabel}</span>
            </div>
          </div>
          <GrowthVisual progress={progress} activeStreaks={activeStreakCount} />
          <div className="growth-score-card">
            <div className="growth-score-heading"><span>WEEKLY MOMENTUM</span><strong>{progress}<small>%</small></strong></div>
            <div className="growth-progress-track"><span style={{ width: `${progress}%` }} /></div>
            <p>{possibleCheckins ? `${completedCheckins} of ${possibleCheckins} weekly goals` : 'Add a habit to see your progress'} <span>· {weekRangeLabel}</span></p>
            <div className="growth-score-note"><span aria-hidden="true">✦</span> Little wins add up</div>
          </div>
        </section>

        {viewMode === 'week' && <section className="week-card" aria-label="Weekly habit tracker">
          <div className="week-toolbar">
            <div><h2>{monthLabel}</h2><p>Yourf progress, without the pressure.</p></div>
            <div className="week-actions">
              <button className="today-button" onClick={() => setWeekStart(startOfWeek(today))}>Today</button>
              <div className="week-arrows">
                <button aria-label="Previous week" onClick={() => moveWeek(-1)}>‹</button>
                <button aria-label="Next week" onClick={() => moveWeek(1)}>›</button>
              </div>
            </div>
          </div>

          {progressError && <p className="progress-error" role="alert">
            {progressError}
            <button type="button" onClick={() => setProgressReload((attempt) => attempt + 1)}>Try again</button>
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
            </div>

            {habitsLoading || progressLoading ? <div className="habit-load-state" role="status">Gathering your habits and check-ins…</div>
              : habitsError ? <div className="habit-load-state error" role="alert"><span>{habitsError}</span><button type="button" onClick={() => setHabitsReload((attempt) => attempt + 1)}>Try again</button></div>
              : !progressLoaded ? <div className="habit-load-state error" role="alert"><span>{progressError || 'Unable to load check-ins.'}</span><button type="button" onClick={() => setProgressReload((attempt) => attempt + 1)}>Try again</button></div>
              : habits.length ? habits.map((habit) => (
              <div className="tracker-grid habit-row" key={habit.id}>
                <div className="habit-info"><span className={`habit-icon ${habit.color}`}>{habit.icon}</span><span className="habit-name">{habit.name}</span></div>
                {weekDates.map((date) => {
                  const done = checkins[dateKey(date)]?.includes(habit.id) ?? false
                  const isFuture = dateKey(date) > dateKey(today)
                  return <div className="check-cell" key={dateKey(date)}>
                    <button
                      className={`check-button${done ? ' checked' : ''}${isFuture ? ' future' : ''}`}
                      onClick={() => toggleCheckin(habit.id, date)}
                      disabled={isFuture || Boolean(pendingHabits[habit.id])}
                      aria-label={`${done ? 'Unmark' : 'Mark'} ${habit.name} for ${date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}`}
                      aria-pressed={done}
                    >{done && <span>✓</span>}</button>
                  </div>
                })}
              </div>
            )) : <div className="empty-habits">Your list is ready for its first little win. Add a habit to begin.</div>}

            <button className={`add-habit-button${showAddHabit ? ' editing' : ''}`} onClick={() => setShowAddHabit(true)} disabled={habitsLoading || Boolean(habitsError)}>
              <span className="add-icon">＋</span>
              {showAddHabit ? 'New Habit' : 'Add a habit'}
            </button>
          </div>
          <div className="week-footer"><span><span className="legend-check">✓</span> Tap a circle to track your progress</span><span>Progress, not perfection <span className="footer-heart">♥</span></span></div>
        </section>}

        {viewMode === 'week' && <section className="streak-panel" aria-labelledby="streak-panel-title">
          <div className="streak-panel-heading">
            <span className="streak-flame" aria-hidden="true">🔥</span>
            <div>
              <p className="dashboard-kicker">SMALL WINS, LINKED TOGETHER</p>
              <h2 id="streak-panel-title">Your streaks</h2>
            </div>
            <span className="streak-rule">Weekly habits count once a week</span>
          </div>
          {streakError && <p className="progress-error" role="alert">
            {streakError}
            <button type="button" onClick={() => setStreakReload((attempt) => attempt + 1)}>Try again</button>
          </p>}
          {streakLoading ? <p className="streak-empty" role="status">Gathering your streaks…</p>
            : !habits.length ? <p className="streak-empty">Add a habit to start building a streak.</p>
              : !activeStreakHabits.length ? <p className="streak-empty">Check in to start building a streak.</p>
                : <div className="streak-grid">
                {activeStreakHabits.map(({ habit, streak }) => {
                  const unit = streak?.unit ?? (habit.recurrence === 'weekly' ? 'weeks' : 'days')
                  const current = streak.currentStreak
                  const best = streak?.bestStreak ?? 0
                  return <article className="streak-card active" key={habit.id}>
                    <span className={`habit-icon ${habit.color}`}>{habit.icon}</span>
                    <div className="streak-card-copy">
                      <strong title={habit.name}>{habit.name}</strong>
                      <span>{`${current} ${unit} current`}</span>
                    </div>
                    <div className="streak-count">
                      <div className="streak-current"><span aria-hidden="true">🔥</span><strong>{current}</strong></div>
                      <span>{unit === 'days' ? 'DAY' : 'WEEK'} STREAK</span>
                      <small>Best {best} {unit === 'days' ? 'days' : 'weeks'}</small>
                    </div>
                  </article>
                })}
              </div>}
        </section>}

        {viewMode === 'month' && <MonthlyHabitView
          month={monthCursor}
          today={today}
          habits={habits}
          checkins={checkins}
          streaks={streaks}
          onMoveMonth={(amount) => setMonthCursor((current) => amount === 0 ? new Date(today.getFullYear(), today.getMonth(), 1) : new Date(current.getFullYear(), current.getMonth() + amount, 1))}
          onToggleCheckin={toggleCheckin}
        />}
        {viewMode === 'year' && <YearDashboard year={yearCursor} today={today} habits={habits} checkins={checkins} streaks={streaks} onMoveYear={(amount) => setYearCursor((current) => Math.min(today.getFullYear(), current + amount))} />}
        {viewMode === 'profile' && <ProfilePage
          displayName={displayName}
          email={userEmail}
          createdAt={userCreatedAt}
          emailVerified={emailVerified}
          habitCount={habits.length}
          checkinCount={Object.values(checkins).reduce((total, dayCheckins) => total + dayCheckins.length, 0)}
        />}

        {viewMode !== 'year' && viewMode !== 'profile' && <div className="bottom-message"><span>✦</span> Every check-in is a promise you kept to yourself.</div>}

        {showAddHabit && <AddHabitModal
          open={showAddHabit}
          onClose={() => setShowAddHabit(false)}
          onAdd={addHabit}
        />}
      </section>
    </main>
  )
}

export default WeeklyHabitTracker
