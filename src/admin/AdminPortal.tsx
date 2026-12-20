import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import AdminLogin from './AdminLogin'
import AdminDashboard from './AdminDashboard'

export default function AdminPortal() {
  const [checking, setChecking] = useState(true)
  const [authorized, setAuthorized] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutNotice, setLogoutNotice] = useState('')

  useEffect(() => {
    async function checkOwner() {
      const { data } = await supabase.auth.getSession()
      const user = data.session?.user

      if (!user) {
        setAuthorized(false)
        setChecking(false)
        return
      }

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('role, is_active')
        .eq('id', user.id)
        .single()

      const isOwner =
        !error &&
        profile?.role === 'owner' &&
        profile?.is_active === true

      if (!isOwner) {
        await supabase.auth.signOut()
      }

      setAuthorized(isOwner)
      setChecking(false)
    }

    checkOwner()
  }, [])

  async function logout() {
    if (loggingOut) return
    setLoggingOut(true)
    setLogoutNotice('')

    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' })
      if (error) {
        // Local sign-out can clear browser storage even when server revocation fails.
        const { data, error: sessionError } = await supabase.auth.getSession()
        if (sessionError || data.session) {
          throw sessionError ?? error
        }
        setLogoutNotice('Signed out of this browser. Server sign-out could not be confirmed.')
      }
      setAuthorized(false)
    } catch {
      setLogoutNotice('Could not confirm sign-out from this browser. Please try again before leaving.')
    } finally {
      setLoggingOut(false)
    }
  }

  if (checking) {
    return <div className="admin-loading">Checking owner access...</div>
  }

  return (
    <>
      {logoutNotice && <div className="admin-login-error" role="alert">{logoutNotice}</div>}
      {loggingOut && <div role="status">Signing out...</div>}
      {authorized ? (
        <AdminDashboard onLogout={logout} />
      ) : (
        <AdminLogin onLogin={() => {
          setLogoutNotice('')
          setAuthorized(true)
        }} />
      )}
    </>
  )
}
