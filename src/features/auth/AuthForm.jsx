import { useState } from 'react'
import { supabase } from '../../lib/supabase.js'

// mode "login" signs in; mode "password" sets a password for invited users.
export default function AuthForm({ mode, onDone }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const login = mode === 'login'

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    const { error } = login
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) setError(error.message)
    else onDone?.()
  }

  return (
    <form className="card" onSubmit={submit}>
      <h1>{login ? 'Sign in to Case Tracker' : 'Set your password'}</h1>
      {login && <label>Email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>}
      <label>Password<input type="password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Please wait' : login ? 'Sign in' : 'Save password'}</button>
    </form>
  )
}
