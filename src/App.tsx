import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import AuthScreen from './AuthScreen'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import HabitTrackerWorkspace from './HabitTrackerWorkspace'

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false)
      return
    }

    let isMounted = true
    supabase.auth.getSession().then(({ data, error }) => {
      if (!isMounted) return
      if (error) console.error('Unable to restore the Supabase session:', error.message)
      setSession(data.session)
      setIsLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  if (!isSupabaseConfigured) {
    return (
      <main className="auth-page">
        <section className="auth-card" aria-labelledby="setup-title">
          <a className="auth-brand" href="#home"><span className="brand-mark">✳</span><span>little wins<span className="brand-period">.</span></span></a>
          <p className="auth-eyebrow">ONE QUICK SETUP</p>
          <h1 id="setup-title">Connect Supabase<span>.</span></h1>
          <p className="auth-intro">Add your project URL and publishable anon key to a local <strong>.env.local</strong> file using the names <strong>VITE_SUPABASE_URL</strong> and <strong>VITE_SUPABASE_ANON_KEY</strong>, then restart the dev server.</p>
          <p className="auth-message">Use the public anon/publishable key only. Never put a service-role key in browser code.</p>
        </section>
      </main>
    )
  }

  if (isLoading) {
    return <main className="auth-page"><p className="auth-intro" role="status">Loading your space…</p></main>
  }

  return session
    ? <HabitTrackerWorkspace
        userId={session.user.id}
        userEmail={session.user.email ?? ''}
        displayName={session.user.user_metadata?.full_name as string | undefined}
        userCreatedAt={session.user.created_at}
        emailVerified={Boolean(session.user.email_confirmed_at)}
        onSignOut={() => { void supabase?.auth.signOut() }}
      />
    : <AuthScreen />
}

export default App
