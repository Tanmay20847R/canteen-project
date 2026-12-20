import { useEffect, useState } from 'react'
import {
  LayoutDashboard,
  Utensils,
  ClipboardList,
  Settings,
  LogOut,
  Menu as MenuIcon,
  X,
  RefreshCw
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import './AdminDashboard.css'

type Props = {
  onLogout: () => void
}

type Tab = 'overview' | 'menu' | 'orders' | 'settings'

export default function AdminDashboard({ onLogout }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('overview')
  const [orders, setOrders] = useState(0)
  const [menuItems, setMenuItems] = useState(0)
  const [sales, setSales] = useState(0)
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [error, setError] = useState('')

  async function loadDashboard() {
    setLoading(true)
    setError('')

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const [orderResult, menuResult, salesResult] = await Promise.all([
      supabase
        .from('orders')
        .select('*', { count: 'exact', head: true }),

      supabase
        .from('menu_items')
        .select('*', { count: 'exact', head: true }),

      supabase
        .from('orders')
        .select('total_amount')
        .gte('created_at', today.toISOString())
    ])

    if (orderResult.error || menuResult.error || salesResult.error) {
      setError(
        orderResult.error?.message ||
        menuResult.error?.message ||
        salesResult.error?.message ||
        'Could not load dashboard data.'
      )
    }

    setOrders(orderResult.count ?? 0)
    setMenuItems(menuResult.count ?? 0)

    setSales(
      salesResult.data?.reduce(
        (sum, order) => sum + Number(order.total_amount || 0),
        0
      ) ?? 0
    )

    setLoading(false)
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  const navigation = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'menu', label: 'Manage Menu', icon: Utensils },
    { id: 'orders', label: 'Orders', icon: ClipboardList },
    { id: 'settings', label: 'Settings', icon: Settings }
  ] as const

  function changeTab(tab: Tab) {
    setActiveTab(tab)
    setSidebarOpen(false)
  }

  return (
    <div className="admin-layout">

      {sidebarOpen && (
        <div
          className="admin-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>

        <div className="admin-brand">
          <div className="admin-logo">CE</div>
          <div>
            <h2>CampusEats</h2>
            <p>Owner Dashboard</p>
          </div>
        </div>

        <p className="admin-nav-heading">MAIN MENU</p>

        <nav className="admin-navigation">
          {navigation.map(item => {
            const Icon = item.icon

            return (
              <button
                key={item.id}
                className={activeTab === item.id ? 'active' : ''}
                onClick={() => changeTab(item.id)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <button className="admin-logout" onClick={onLogout}>
          <LogOut size={19} />
          <span>Logout</span>
        </button>

      </aside>

      <main className="admin-main">

        <header className="admin-topbar">

          <button
            className="admin-mobile-menu"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X /> : <MenuIcon />}
          </button>

          <div>
            <p>CampusEats / Owner</p>
            <h1>
              {navigation.find(item => item.id === activeTab)?.label}
            </h1>
          </div>

          <div className="admin-owner-badge">Owner</div>

        </header>

        {activeTab === 'overview' && (
          <section className="admin-content">

            <div className="admin-heading-row">
              <div>
                <h2>Welcome to CampusEats</h2>
                <p>Here's what's happening at your canteen.</p>
              </div>

              <button
                className="admin-refresh-button"
                onClick={loadDashboard}
                disabled={loading}
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            </div>

            {error && (
              <div className="admin-error">
                {error}
              </div>
            )}

            <div className="admin-cards">

              <div className="admin-card">
                <span>Total Orders</span>
                <h2>{loading ? '...' : orders}</h2>
                <p>All recorded orders</p>
              </div>

              <div className="admin-card">
                <span>Menu Items</span>
                <h2>{loading ? '...' : menuItems}</h2>
                <p>Items in your menu</p>
              </div>

              <div className="admin-card">
                <span>Today's Sales</span>
                <h2>₹{loading ? '...' : sales.toFixed(2)}</h2>
                <p>Orders placed today</p>
              </div>

            </div>

          </section>
        )}

        {activeTab === 'menu' && (
          <section className="admin-content">
            <h2>Manage Your Menu</h2>
            <p>Control what students can see and order.</p>

            <div className="admin-panel-placeholder">
              <Utensils size={35} />
              <h3>Menu Management</h3>
              <p>
                Add, edit, delete and manage availability of food items.
              </p>
              <span>Menu controls will be implemented next.</span>
            </div>
          </section>
        )}

        {activeTab === 'orders' && (
          <section className="admin-content">
            <h2>Manage Orders</h2>
            <p>Monitor student orders and their progress.</p>

            <div className="admin-panel-placeholder">
              <ClipboardList size={35} />
              <h3>Order Management</h3>
              <p>
                View orders and update their preparation status.
              </p>
              <span>Order controls will be implemented next.</span>
            </div>
          </section>
        )}

        {activeTab === 'settings' && (
          <section className="admin-content">
            <h2>Canteen Settings</h2>
            <p>Manage your canteen preferences.</p>

            <div className="admin-panel-placeholder">
              <Settings size={35} />
              <h3>Settings</h3>
              <p>
                Owner and canteen settings will be added here.
              </p>
            </div>
          </section>
        )}

      </main>
    </div>
  )
}