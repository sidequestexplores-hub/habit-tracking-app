import { useEffect, useMemo, useRef, useState } from 'react'
import MonthlyHabitView from './MonthlyHabitView'
import ProfilePage from './ProfilePage'
import YearDashboard from './YearDashboard'
import StreaksDashboard from './StreaksDashboard'
import GrowthVisual from './GrowthVisual'
import CurrentStreaksPanel from './CurrentStreaksPanel'
import WeeklyHabitView from './WeeklyHabitView'
import HabitListPage from './HabitListPage'
import { dateKey, startOfWeek } from './habitTypes'
import './App.css'
import AddHabitModal from './AddHabitModal'
import './Auth.css'
import type { NewHabit } from './lib/habitApi'
import useHabitTrackerData from './useHabitTrackerData'

type ViewMode = 'week' | 'month' | 'year' | 'streaks' | 'habits' | 'profile'

type HabitTrackerWorkspaceProps = {
  userId: string
  userEmail: string
  displayName?: string
  userCreatedAt: string
  emailVerified: boolean
  onSignOut: () => void
}

function HabitTrackerWorkspace({ userId, userEmail, displayName, userCreatedAt, emailVerified, onSignOut }: HabitTrackerWorkspaceProps) {
  const today = useMemo(() => new Date(), [])
  const [viewMode, setViewMode] = useState<ViewMode>('week')
  const [weekStart, setWeekStart] = useState(() => startOfWeek(today))
  const [monthCursor, setMonthCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [yearCursor, setYearCursor] = useState(today.getFullYear())
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const accountMenuRef = useRef<HTMLDivElement>(null)
  const [showAddHabit, setShowAddHabit] = useState(false)
  const {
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
    addHabit: saveHabit,
    toggleCheckin,
    retryHabits,
    retryCheckins,
    retryStreaks,
  } = useHabitTrackerData(userId, today)
  const accountName = displayName?.trim() || userEmail.split('@')[0] || 'Your space'
  const accountInitials = accountName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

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

  async function addHabit(habit: NewHabit) {
    await saveHabit(habit)
    setShowAddHabit(false)
  }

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
        <button className={`nav-item${viewMode === 'streaks' ? ' active' : ''}`} onClick={() => setViewMode('streaks')}><span className="nav-icon">↗</span> Streaks</button>
        <button className={`nav-item${viewMode === 'habits' ? ' active' : ''}`} onClick={() => setViewMode('habits')}><span className="nav-icon">☷</span> Habits</button>
        <div className="sidebar-note">
          <span className="note-sparkle">✦</span>
          <p>Small steps every day add up to big change.</p>
          <span className="note-author">A little reminder</span>
        </div>
        <div className="sidebar-account-menu">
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
      </aside>

      <section className="main-content" id={viewMode}>
        <header className="topbar">
          <div>HI, {displayName?.trim() || 'there'}</div>
          <div className="account-actions">
            <button
              className="topbar-add-habit"
              onClick={() => setShowAddHabit(true)}
              disabled={habitsLoading || Boolean(habitsError)}
            >
              <span aria-hidden="true">＋</span> Add a habit
            </button>
            <span className="today-pill"><span className="today-dot" /> TODAY, {today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()}</span>
          </div>
        </header>

        

        {viewMode !== 'month' && viewMode !== 'year' && viewMode !== 'habits' && <section className="growth-hero" aria-label="Your habit growth">
          <div className="growth-copy">
            <p className="eyebrow">{viewMode === 'profile' ? 'YOUR ACCOUNT' : displayName?.trim() ? `NICE TO SEE YOU, ${displayName.trim().split(/\s+/)[0].toUpperCase()} · ` : ''}{viewMode === 'profile' ? 'YOUR DETAILS' : viewMode === 'streaks' ? 'YOUR STREAK STORY' : 'YOUR ROUTINE, AT A GLANCE'}</p>
            <h1>{viewMode === 'profile' ? 'Your profile' : viewMode === 'streaks' ? 'Every streak tells a story' : 'A week of little wins'}<span>.</span></h1>
            <p className="heading-subtitle">{viewMode === 'profile' ? 'A little space for the person behind the progress.' : viewMode === 'streaks' ? 'See your current rhythm, personal bests, and the check-ins behind them.' : 'Show up for yourself, one day at a time.'}</p>
            <div className="growth-tags">
              <span className="growth-tag"><span aria-hidden="true">🔥</span>{activeStreakCount ? `${activeStreakCount} ${activeStreakCount === 1 ? 'streak' : 'streaks'} growing` : 'Ready to grow a streak'}</span>
              <span className="growth-tag"><span className="growth-check-mark" aria-hidden="true">✓</span>{viewMode === 'streaks' ? `${streaks.length} habits in your streak history` : `${weekDone} check-ins · ${weekRangeLabel}`}</span>
            </div>
          </div>
          <GrowthVisual progress={progress} activeStreaks={activeStreakCount} />
          <div className="growth-score-card">
            <div className="growth-score-heading"><span>WEEKLY MOMENTUM</span><strong>{progress}<small>%</small></strong></div>
            <div className="growth-progress-track"><span style={{ width: `${progress}%` }} /></div>
            <p>{possibleCheckins ? `${completedCheckins} of ${possibleCheckins} weekly goals` : 'Add a habit to see your progress'} <br /> <span>· {weekRangeLabel}</span></p>
            <div className="growth-score-note"><span aria-hidden="true">✦</span> Little wins add up</div>
          </div>
        </section>}

        {(viewMode === 'week' || viewMode === 'month') && <div className="tracker-streak-layout">
        {viewMode === 'week' ? <WeeklyHabitView
          today={today}
          weekDates={weekDates}
          monthLabel={monthLabel}
          habits={habits}
          habitsLoading={habitsLoading}
          habitsError={habitsError}
          checkins={checkins}
          progressLoading={progressLoading}
          progressLoaded={progressLoaded}
          progressError={progressError}
          pendingHabits={pendingHabits}
          onToday={() => setWeekStart(startOfWeek(today))}
          onMoveWeek={moveWeek}
          onRetryHabits={retryHabits}
          onRetryCheckins={retryCheckins}
          onToggleCheckin={toggleCheckin}
        /> : <MonthlyHabitView
          month={monthCursor}
          today={today}
          joinedAt={userCreatedAt}
          habits={habits}
          checkins={checkins}
          streaks={streaks}
          onMoveMonth={(amount) => setMonthCursor((current) => amount === 0 ? new Date(today.getFullYear(), today.getMonth(), 1) : new Date(current.getFullYear(), current.getMonth() + amount, 1))}
          onToggleCheckin={toggleCheckin}
        />}

        <aside className="tracker-streak-aside">
        <CurrentStreaksPanel
          titleId={viewMode === 'week' ? 'streak-panel-title' : 'month-streak-panel-title'}
          hasHabits={habits.length > 0}
          activeStreakHabits={activeStreakHabits}
          loading={streakLoading}
          error={streakError}
          onRetry={retryStreaks}
        />
        <section className="growth-reminder" aria-label="A gentle reminder">
          <div className="growth-reminder-copy">
            <span className="growth-reminder-kicker">A GENTLE REMINDER</span>
            <h2>Progress, not perfection</h2>
            <p>Keeping a steady rhythm</p>
          </div>
          <svg className="reminder-plant" viewBox="0 0 110 120" aria-hidden="true">
            <ellipse className="reminder-plant-shadow" cx="55" cy="108" rx="35" ry="5" />
            <g className="reminder-plant-sway">
              <path className="reminder-plant-stem" d="M55 92 C48 76 61 65 54 49 C50 39 55 29 56 19" />
              <path className="reminder-plant-leaf" d="M53 62 C35 61 31 49 34 41 C47 41 55 48 53 62Z" />
              <path className="reminder-plant-leaf leaf-light" d="M57 47 C72 44 77 33 73 25 C62 27 55 35 57 47Z" />
              <path className="reminder-plant-leaf" d="M54 78 C40 78 35 69 37 62 C48 61 55 68 54 78Z" />
              <path className="reminder-plant-leaf leaf-light" d="M57 33 C67 31 70 23 67 17 C59 19 55 24 57 33Z" />
            </g>
            <path className="reminder-plant-pot-rim" d="M34 88 Q55 93 76 88 L73 95 Q55 100 37 95Z" />
            <path className="reminder-plant-pot" d="M38 95 Q55 100 72 95 L67 109 Q55 113 43 109Z" />
            <path className="reminder-spark" d="M83 31 L85 36 L90 38 L85 40 L83 45 L81 40 L76 38 L81 36Z" />
          </svg>
        </section>
        </aside>
        </div>}
        {viewMode === 'streaks' && <StreaksDashboard
          today={today}
          habits={habits}
          checkins={checkins}
          streaks={streaks}
          loading={habitsLoading || progressLoading || streakLoading}
          progressLoaded={progressLoaded}
          habitsError={habitsError}
          progressError={progressError}
          streakError={streakError}
          onRetryHabits={retryHabits}
          onRetryCheckins={retryCheckins}
          onRetryStreaks={retryStreaks}
        />}
        {viewMode === 'habits' && <HabitListPage
          habits={habits}
          streaks={streaks}
          habitsLoading={habitsLoading}
          habitsError={habitsError}
          streakLoading={streakLoading}
          streakError={streakError}
          onRetryHabits={retryHabits}
          onRetryStreaks={retryStreaks}
        />}
        {viewMode === 'year' && <YearDashboard year={yearCursor} today={today} joinedAt={userCreatedAt} habits={habits} checkins={checkins} streaks={streaks} onMoveYear={(amount) => setYearCursor((current) => Math.min(today.getFullYear(), current + amount))} />}
        {viewMode === 'profile' && <ProfilePage
          displayName={displayName}
          email={userEmail}
          createdAt={userCreatedAt}
          emailVerified={emailVerified}
          habitCount={habits.length}
          checkinCount={Object.values(checkins).reduce((total, dayCheckins) => total + dayCheckins.length, 0)}
        />}

        {viewMode !== 'year' && viewMode !== 'habits' && viewMode !== 'profile' && <div className="bottom-message"><span>✦</span> Every check-in is a promise you kept to yourself.</div>}

        {showAddHabit && <AddHabitModal
          open={showAddHabit}
          onClose={() => setShowAddHabit(false)}
          onAdd={addHabit}
        />}
      </section>
    </main>
  )
}

export default HabitTrackerWorkspace
