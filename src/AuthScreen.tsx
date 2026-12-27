import { useState, type FormEvent } from 'react'
import { supabase } from './lib/supabase'
import './Auth.css'

function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  function switchMode(nextMode: 'login' | 'signup') {
    setMode(nextMode)
    setEmail('')
    setPassword('')
    setFullName('')
    setMessage('')
    setIsError(false)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return

    setIsSubmitting(true)
    setMessage('')
    setIsError(false)

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim() } },
        })
        if (error) throw error

        if (!data.session) {
          setMessage('Account created. Check your email to confirm your address, then log in.')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
      }
    } catch (error) {
      setIsError(true)
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <a className="auth-brand" href="#home" aria-label="Little Wins home">
          <span className="brand-mark">✳</span>
          <span>little wins<span className="brand-period">.</span></span>
        </a>
        <p className="auth-eyebrow">A GENTLER WAY TO BUILD ROUTINES</p>
        <h1 id="auth-title">{mode === 'login' ? 'Welcome back' : 'Start with a little win'}<span>.</span></h1>
        <p className="auth-intro">{mode === 'login' ? 'Pick up where you left off. Your progress is waiting.' : 'Create your account and make space for the habits that matter.'}</p>

        <div className="auth-tabs" role="tablist" aria-label="Account access">
          <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'selected' : ''} onClick={() => switchMode('login')}>Log in</button>
          <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'selected' : ''} onClick={() => switchMode('signup')}>Sign up</button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} autoComplete={mode === 'signup' ? 'off' : undefined}>
          <label htmlFor="auth-email">Email address</label>
          <input id="auth-email" type="email" autoComplete={mode === 'signup' ? 'off' : 'email'} placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <label htmlFor="auth-password">Password</label>
          <input id="auth-password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="At least 6 characters" minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} required />
          {mode === 'signup' && (
            <>
              <label htmlFor="auth-fullname">Full Name</label>
              <input id="auth-fullname" type="text" autoComplete="name" placeholder="Your full name" value={fullName} onChange={(event) => setFullName(event.target.value)} required />
            </>
          )}
          <button className="auth-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'One moment…' : mode === 'login' ? 'Log in to your space' : 'Create my account'}
            {!isSubmitting && <span>→</span>}
          </button>
        </form>

        {message && <p className={`auth-message${isError ? ' error' : ''}`} role="status">{message}</p>}
        <p className="auth-switch">
          {mode === 'login' ? 'New here?' : 'Already have an account?'}{' '}
          <button type="button" onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}>
            {mode === 'login' ? 'Create an account' : 'Log in'}
          </button>
        </p>
        <p className="auth-footnote"><span>✦</span> Progress, not perfection.</p>
      </section>
    </main>
  )
}

export default AuthScreen
