import { useCallback, useEffect, useState } from 'react'
import { supabase, needsPassword } from '../lib/supabase.js'
import { fetchAll } from '../lib/data.js'
import AuthForm from '../features/auth/AuthForm.jsx'
import Dashboard from '../features/dashboard/Dashboard.jsx'
import Cases from '../features/cases/Cases.jsx'
import QA from '../features/qa/QA.jsx'
import Performance from '../features/performance/Performance.jsx'
import Settings from '../features/settings/Settings.jsx'

const tables = ['profiles', 'case_reports', 'qa_evaluations', 'eod_entries', 'activity_logs']
const pages = { Dashboard, 'Case tracker': Cases, 'QA monitoring': QA, Performance, Settings }

export default function App() {
  const [session, setSession] = useState(undefined)
  const [db, setDb] = useState(null)
  const [error, setError] = useState('')
  const [page, setPage] = useState('Dashboard')
  const [setup, setSetup] = useState(needsPassword)
  const userId = session?.user.id

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const reload = useCallback(async () => {
    try {
      const results = await Promise.all(tables.map(fetchAll))
      setDb(Object.fromEntries(tables.map((t, i) => [t, results[i]])))
      setError('')
    } catch (e) { setError(e.message) }
  }, [])

  useEffect(() => { setDb(null); if (userId) reload() }, [userId, reload])

  const signOut = <button onClick={() => supabase.auth.signOut()}>Sign out</button>
  if (session === undefined) return <p className="card">Loading</p>
  if (!session) return <AuthForm mode="login" />
  if (setup) return <AuthForm mode="password" onDone={() => setSetup(false)} />
  if (error) return <div className="card"><p className="error">{error}</p><button onClick={reload}>Try again</button>{signOut}</div>
  if (!db) return <p className="card">Loading</p>
  const me = db.profiles.find(p => p.id === userId)
  if (!me?.is_active) return <div className="card"><p>Your account has no active access. Ask your Admin.</p>{signOut}</div>

  const Page = pages[page]
  return (
    <div className="app">
      <nav>
        <strong className="brand">Case Tracker</strong>
        {Object.keys(pages).filter(p => p !== 'Settings' || me.role === 'admin')
          .map(p => <button key={p} aria-current={p === page} onClick={() => setPage(p)}>{p}</button>)}
        <button onClick={reload}>Refresh</button>{signOut}
      </nav>
      <main><Page key={page} me={me} db={db} reload={reload} /></main>
    </div>
  )
}
