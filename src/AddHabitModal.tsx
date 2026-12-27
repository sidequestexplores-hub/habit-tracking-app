import { useEffect, useState, type FormEvent } from 'react'
import type { HabitCategory, HabitRecurrence } from './habitTypes'
import type { NewHabit } from './lib/habitApi'

type AddHabitModalProps = {
  open: boolean
  onClose: () => void
  onAdd: (habit: NewHabit) => Promise<void>
}

const categoryDetails: Array<{ value: HabitCategory; label: string; icon: string }> = [
  { value: 'health', label: 'Health', icon: '♡' },
  { value: 'work', label: 'Work', icon: '⌂' },
  { value: 'family', label: 'Family', icon: '◌' },
  { value: 'social', label: 'Social', icon: '☺' },
  { value: 'skill', label: 'Skill', icon: '✦' },
  { value: 'other', label: 'Other', icon: '＋' },
]

function AddHabitModal({ open, onClose, onAdd }: AddHabitModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [recurrence, setRecurrence] = useState<HabitRecurrence>('daily')
  const [category, setCategory] = useState<HabitCategory>('health')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = title.trim()
    if (!name) return

    setIsSubmitting(true)
    setError('')
    try {
      await onAdd({
        name,
        description: description.trim(),
        recurrence,
        category,
      })
      setTitle('')
      setDescription('')
      setRecurrence('daily')
      setCategory('health')
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to save your habit.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="habit-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="habit-modal" role="dialog" aria-modal="true" aria-labelledby="habit-modal-title">
        <button className="habit-modal-close" type="button" onClick={onClose} aria-label="Close add habit dialog">×</button>
        <div className="habit-modal-heading">
          <span className="habit-modal-sparkle">✦</span>
          <div>
            <p>A SMALL NEW COMMITMENT</p>
            <h2 id="habit-modal-title">Create a little habit<span>.</span></h2>
          </div>
        </div>

        <form className="habit-modal-form" onSubmit={handleSubmit}>
          <label htmlFor="habit-title">Habit title</label>
          <input id="habit-title" autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Take a morning walk" maxLength={80} required />

          <label htmlFor="habit-description">A gentle reminder <span>Optional</span></label>
          <textarea id="habit-description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Why does this matter to you?" rows={3} maxLength={240} />

          <fieldset>
            <legend>How often?</legend>
            <div className="frequency-options">
              <button type="button" className={recurrence === 'daily' ? 'selected' : ''} onClick={() => setRecurrence('daily')} aria-pressed={recurrence === 'daily'}>
                <strong>Daily</strong><span>Every day</span>
              </button>
              <button type="button" className={recurrence === 'weekly' ? 'selected' : ''} onClick={() => setRecurrence('weekly')} aria-pressed={recurrence === 'weekly'}>
                <strong>Weekly</strong><span>A few times</span>
              </button>
            </div>
          </fieldset>

          <fieldset>
            <legend>Category</legend>
            <div className="category-options">
              {categoryDetails.map((item) => <button type="button" key={item.value} className={category === item.value ? 'selected' : ''} onClick={() => setCategory(item.value)} aria-pressed={category === item.value}>
                <span>{item.icon}</span>{item.label}
              </button>)}
            </div>
          </fieldset>

          {error && <p className="auth-message error" role="alert">{error}</p>}
          <div className="habit-modal-actions">
            <button type="button" className="habit-modal-cancel" onClick={onClose} disabled={isSubmitting}>Maybe later</button>
            <button type="submit" className="habit-modal-submit" disabled={!title.trim() || isSubmitting}>{isSubmitting ? 'Saving…' : 'Add my habit'} {!isSubmitting && <span>→</span>}</button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default AddHabitModal
