import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import AdminLogin from './AdminLogin'
import AdminDashboard from './AdminDashboard'

export default function AdminPortal() {
  const [checking, setChecking] = useState(true)
  const [authorized, setAuthorized] = useState(false)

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
    await supabase.auth.signOut()
    setAuthorized(false)
  }

  if (checking) {
    return <div className="admin-loading">Checking owner access...</div>
  }

  if (!authorized) {
    return (
      <AdminLogin
        onLogin={() => setAuthorized(true)}
      />
    )
  }

  return <AdminDashboard onLogout={logout} />
}