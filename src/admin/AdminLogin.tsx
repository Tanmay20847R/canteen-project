import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import './AdminLogin.css'

type AdminLoginProps = {
  onLogin: () => void
}

export default function AdminLogin({ onLogin }: AdminLoginProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { data, error: loginError } =
      await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      })

    if (loginError || !data.user) {
      setError('Invalid email or password.')
      setLoading(false)
      return
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role, is_active')
      .eq('id', data.user.id)
      .single()

    if (
      profileError ||
      profile?.role !== 'owner' ||
      profile?.is_active !== true
    ) {
      await supabase.auth.signOut()
      setError('Access denied. Owner account required.')
      setLoading(false)
      return
    }

    setLoading(false)
    onLogin()
  }

  return (
    <div className="admin-login-page">
      <form className="admin-login-card" onSubmit={handleLogin}>
        <div className="admin-login-logo">CE</div>

        <h1>CampusEats</h1>
        <p>Owner Dashboard Login</p>

        <label htmlFor="admin-email">Email Address</label>
        <input
          id="admin-email"
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="Enter owner email"
          required
        />

        <label htmlFor="admin-password">Password</label>
        <input
          id="admin-password"
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="Enter password"
          required
        />

        {error && (
          <div className="admin-login-error">{error}</div>
        )}

        <button type="submit" disabled={loading}>
          {loading ? 'Signing in...' : 'Login to Dashboard'}
        </button>

        <small>Authorized owner access only</small>
      </form>
    </div>
  )
}