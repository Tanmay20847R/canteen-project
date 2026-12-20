import { useEffect, useState, type FormEvent } from 'react'
import {
  LayoutDashboard,
  Utensils,
  ClipboardList,
  Settings,
  LogOut,
  Menu as MenuIcon,
  X,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  Power,
  Save,
  XCircle,
  ImagePlus,
  Phone,
  Clock,
  User,
  CheckCircle2
} from 'lucide-react'

import { supabase } from '../lib/supabase'
import './AdminDashboard.css'

type Props = {
  onLogout: () => void
}

type Tab = 'overview' | 'menu' | 'orders' | 'settings'

type MenuItem = {
  id: string
  name: string
  description: string | null
  price: number
  category: string | null
  image_url: string | null
  is_available: boolean
}

type OrderItem = {
  id: string
  quantity: number
  unit_price: number
  menu_items: { name: string } | null
}

type Order = {
  id: string
  token: string
  student_name: string
  phone_number: string
  total_amount: number
  status: string
  created_at: string
  pickup_details: string | null
  scheduled_pickup_time: string | null
  order_items: OrderItem[]
}

const emptyForm = {
  name: '',
  description: '',
  price: '',
  category: '',
  image_url: ''
}

const statusSteps = [
  { label: 'Received', value: 'New' },
  { label: 'Cooking', value: 'Preparing' },
  { label: 'Done', value: 'Ready' },
  { label: 'Collected', value: 'Collected' }
]

function displayStatus(status: string) {
  return statusSteps.find(step => step.value === status)?.label || status
}

function nextStatus(status: string) {
  const index = statusSteps.findIndex(step => step.value === status)
  return index >= 0 && index < statusSteps.length - 1
    ? statusSteps[index + 1]
    : null
}

export default function AdminDashboard({ onLogout }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('overview')
  const [orders, setOrders] = useState(0)
  const [menuItems, setMenuItems] = useState(0)
  const [sales, setSales] = useState(0)
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [error, setError] = useState('')

  const [items, setItems] = useState<MenuItem[]>([])
  const [menuLoading, setMenuLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [menuMessage, setMenuMessage] = useState('')

  const [imageFile, setImageFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')

  const [orderList, setOrderList] = useState<Order[]>([])
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [orderMessage, setOrderMessage] = useState('')
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null)

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl('')
      return
    }

    const url = URL.createObjectURL(imageFile)
    setPreviewUrl(url)

    return () => URL.revokeObjectURL(url)
  }, [imageFile])

  async function loadDashboard() {
    setLoading(true)
    setError('')

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const [orderResult, menuResult, salesResult] = await Promise.all([
      supabase.from('orders').select('*', { count: 'exact', head: true }),
      supabase.from('menu_items').select('*', { count: 'exact', head: true }),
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
        'Could not load dashboard.'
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

  async function loadMenu() {
    setMenuLoading(true)
    setMenuMessage('')

    const { data, error } = await supabase
      .from('menu_items')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setMenuMessage('Could not load menu: ' + error.message)
    } else {
      setItems((data ?? []) as MenuItem[])
    }

    setMenuLoading(false)
  }

  async function loadOrders(showLoader = true) {
    if (showLoader) setOrdersLoading(true)

    const { data, error } = await supabase
      .from('orders')
      .select(`
        id,
        token,
        student_name,
        phone_number,
        total_amount,
        status,
        created_at,
        pickup_details,
        scheduled_pickup_time,
        order_items (
          id,
          quantity,
          unit_price,
          menu_items (
            name
          )
        )
      `)
      .order('created_at', { ascending: false })

    if (error) {
      setOrderMessage('Could not load orders: ' + error.message)
    } else {
      setOrderList((data ?? []) as unknown as Order[])
    }

    if (showLoader) setOrdersLoading(false)
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  useEffect(() => {
    if (activeTab === 'menu') {
      loadMenu()
    }

    if (activeTab === 'orders') {
      loadOrders()

      const interval = window.setInterval(() => {
        loadOrders(false)
      }, 15000)

      return () => window.clearInterval(interval)
    }
  }, [activeTab])

  function openAddForm() {
    setEditingId(null)
    setForm(emptyForm)
    setImageFile(null)
    setMenuMessage('')
    setShowForm(true)
  }

  function openEditForm(item: MenuItem) {
    setEditingId(item.id)

    setForm({
      name: item.name,
      description: item.description ?? '',
      price: String(item.price),
      category: item.category ?? '',
      image_url: item.image_url ?? ''
    })

    setImageFile(null)
    setMenuMessage('')
    setShowForm(true)
  }

  function chooseImage(file: File | undefined) {
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setMenuMessage('Please select an image file.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setMenuMessage('Image must be smaller than 5 MB.')
      return
    }

    setImageFile(file)
    setMenuMessage('')
  }

  async function saveMenuItem(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const price = Number(form.price)

    if (
      !form.name.trim() ||
      !form.category.trim() ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      setMenuMessage('Enter a valid name, category and price.')
      return
    }

    setSaving(true)
    setMenuMessage('')

    let finalImageUrl = form.image_url.trim() || null

    if (imageFile) {
      const safeName = imageFile.name.replace(/[^a-zA-Z0-9.-]/g, '-')
      const filePath = `menu/${Date.now()}-${safeName}`

      const { error: uploadError } = await supabase.storage
        .from('food-images')
        .upload(filePath, imageFile, {
          cacheControl: '3600',
          upsert: false
        })

      if (uploadError) {
        setMenuMessage('Image upload failed: ' + uploadError.message)
        setSaving(false)
        return
      }

      const { data: publicData } = supabase.storage
        .from('food-images')
        .getPublicUrl(filePath)

      finalImageUrl = publicData.publicUrl
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price,
      category: form.category.trim(),
      image_url: finalImageUrl
    }

    const result = editingId
      ? await supabase
          .from('menu_items')
          .update(payload)
          .eq('id', editingId)
      : await supabase.from('menu_items').insert(payload)

    if (result.error) {
      setMenuMessage('Save failed: ' + result.error.message)
    } else {
      setMenuMessage(
        editingId
          ? 'Item updated successfully!'
          : 'Item added successfully!'
      )

      setShowForm(false)
      setForm(emptyForm)
      setImageFile(null)
      setEditingId(null)

      await loadMenu()
      await loadDashboard()
    }

    setSaving(false)
  }

  async function toggleAvailability(item: MenuItem) {
    setMenuMessage('')

    const { error } = await supabase
      .from('menu_items')
      .update({ is_available: !item.is_available })
      .eq('id', item.id)

    if (error) {
      setMenuMessage('Update failed: ' + error.message)
    } else {
      await loadMenu()
    }
  }

  async function deleteMenuItem(item: MenuItem) {
    const confirmed = window.confirm(`Delete ${item.name} from the menu?`)

    if (!confirmed) return

    setMenuMessage('')

    const { error } = await supabase
      .from('menu_items')
      .delete()
      .eq('id', item.id)

    if (error) {
      setMenuMessage('Delete failed: ' + error.message)
    } else {
      setMenuMessage('Item deleted successfully.')
      await loadMenu()
      await loadDashboard()
    }
  }

  async function updateOrderStatus(order: Order, next: string) {
    setUpdatingOrder(order.id)
    setOrderMessage('')

    const { data, error } = await supabase
      .from('orders')
      .update({ status: next })
      .eq('id', order.id)
      .select('id, status')
      .maybeSingle()

    if (error) {
      setOrderMessage('Status update failed: ' + error.message)
    } else if (!data) {
      setOrderMessage(
        'No order was updated. Supabase may be blocking this update through owner permissions.'
      )
    } else {
      setOrderList(previous =>
        previous.map(item =>
          item.id === order.id
            ? { ...item, status: data.status }
            : item
        )
      )

      setOrderMessage(
        `Order ${order.token} updated to ${displayStatus(data.status)}.`
      )

      await loadOrders(false)
      await loadDashboard()
    }

    setUpdatingOrder(null)
  }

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
                <RefreshCw size={16} /> Refresh
              </button>
            </div>

            {error && <div className="admin-error">{error}</div>}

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
            <div className="admin-heading-row">
              <div>
                <h2>Manage Your Menu</h2>
                <p>Add food, upload photos and control prices.</p>
              </div>

              <button
                className="admin-refresh-button"
                onClick={openAddForm}
              >
                <Plus size={17} /> Add Item
              </button>
            </div>

            {menuMessage && (
              <div className="admin-error">{menuMessage}</div>
            )}

            {showForm && (
              <form
                className="admin-panel-placeholder admin-food-form"
                onSubmit={saveMenuItem}
              >
                <h3>
                  {editingId ? 'Edit Menu Item' : 'Add New Menu Item'}
                </h3>

                <label>Food Name</label>
                <input
                  value={form.name}
                  onChange={e =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Example: Veg Sandwich"
                  required
                />

                <label>Description</label>
                <textarea
                  value={form.description}
                  onChange={e =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Describe the food item"
                />

                <label>Price (₹)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price}
                  onChange={e =>
                    setForm({ ...form, price: e.target.value })
                  }
                  placeholder="Example: 50"
                  required
                />

                <label>Category</label>
                <input
                  value={form.category}
                  onChange={e =>
                    setForm({ ...form, category: e.target.value })
                  }
                  placeholder="Example: Snacks"
                  required
                />

                <label>Food Image</label>

                <label className="admin-image-upload">
                  <ImagePlus size={21} />
                  <span>
                    {imageFile ? imageFile.name : 'Choose food image'}
                  </span>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={e =>
                      chooseImage(e.target.files?.[0])
                    }
                  />
                </label>

                {(previewUrl || form.image_url) && (
                  <div className="admin-image-preview">
                    <img
                      src={previewUrl || form.image_url || ''}
                      alt="Food preview"
                    />
                    <p>Image preview</p>
                  </div>
                )}

                <div className="admin-menu-actions">
                  <button type="submit" disabled={saving}>
                    <Save size={16} />
                    {saving ? 'Saving...' : 'Save Item'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false)
                      setImageFile(null)
                    }}
                  >
                    <XCircle size={16} /> Cancel
                  </button>
                </div>
              </form>
            )}

            {menuLoading ? (
              <p>Loading menu...</p>
            ) : items.length === 0 ? (
              <div className="admin-panel-placeholder">
                <Utensils size={35} />
                <h3>No menu items found</h3>
                <p>Add your first food item using Add Item.</p>
              </div>
            ) : (
              <div className="admin-menu-list">
                {items.map(item => (
                  <div className="admin-menu-item" key={item.id}>
                    <div className="admin-menu-image">
                      {item.image_url ? (
                        <img src={item.image_url} alt={item.name} />
                      ) : (
                        <div className="admin-no-image">
                          <Utensils size={30} />
                          <span>No image</span>
                        </div>
                      )}
                    </div>

                    <div className="admin-menu-info">
                      <span className="admin-menu-category">
                        {item.category || 'Uncategorized'}
                      </span>

                      <h3>{item.name}</h3>

                      {item.description && <p>{item.description}</p>}

                      <strong>
                        ₹{Number(item.price).toFixed(2)}
                      </strong>

                      <span
                        className={
                          item.is_available ? 'available' : 'unavailable'
                        }
                      >
                        {item.is_available ? 'Available' : 'Unavailable'}
                      </span>
                    </div>

                    <div className="admin-menu-actions">
                      <button onClick={() => openEditForm(item)}>
                        <Pencil size={16} /> Edit
                      </button>

                      <button onClick={() => toggleAvailability(item)}>
                        <Power size={16} />
                        {item.is_available ? 'Disable' : 'Enable'}
                      </button>

                      <button onClick={() => deleteMenuItem(item)}>
                        <Trash2 size={16} /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'orders' && (
          <section className="admin-content">
            <div className="admin-heading-row">
              <div>
                <h2>Manage Orders</h2>
                <p>Student orders and pickup progress.</p>
              </div>

              <button
                className="admin-refresh-button"
                onClick={() => loadOrders()}
                disabled={ordersLoading}
              >
                <RefreshCw size={16} /> Refresh
              </button>
            </div>

            {orderMessage && (
              <div className="admin-error">{orderMessage}</div>
            )}

            {ordersLoading ? (
              <div className="admin-panel-placeholder">
                <p>Loading orders...</p>
              </div>
            ) : orderList.length === 0 ? (
              <div className="admin-panel-placeholder">
                <ClipboardList size={35} />
                <h3>No orders found</h3>
                <p>New student orders will appear here.</p>
              </div>
            ) : (
              <div className="admin-orders-grid">
                {orderList.map(order => {
                  const next = nextStatus(order.status)
                  const isUpdating = updatingOrder === order.id

                  return (
                    <div className="admin-order-card" key={order.id}>
                      <div className="admin-order-header">
                        <span className="admin-order-token">
                          {order.token}
                        </span>

                        <span className="admin-order-status">
                          {displayStatus(order.status)}
                        </span>
                      </div>

                      <div className="admin-order-info">
                        <span>
                          <User size={16} /> {order.student_name || 'Student'}
                        </span>

                        <span>
                          <Phone size={16} /> {order.phone_number}
                        </span>

                        <span>
                          <Clock size={16} />
                          {new Date(order.created_at).toLocaleString()}
                        </span>

                        <span>
                          Pickup: {order.pickup_details || 'ASAP'}
                        </span>

                        {order.scheduled_pickup_time && (
                          <span>
                            Scheduled: {order.scheduled_pickup_time}
                          </span>
                        )}
                      </div>

                      <div className="admin-order-items">
                        <h4>Ordered Items</h4>

                        {(order.order_items ?? []).map(item => (
                          <div className="admin-order-item" key={item.id}>
                            <span>
                              {item.menu_items?.name || 'Food item'} × {item.quantity}
                            </span>

                            <span>
                              ₹{(
                                Number(item.unit_price) * item.quantity
                              ).toFixed(2)}
                            </span>
                          </div>
                        ))}

                        <div className="admin-order-total">
                          <span>Total</span>
                          <span>
                            ₹{Number(order.total_amount).toFixed(2)}
                          </span>
                        </div>
                      </div>

                      <div className="admin-order-actions">
                        {next ? (
                          <button
                            className="admin-status-button"
                            disabled={isUpdating}
                            onClick={() =>
                              updateOrderStatus(order, next.value)
                            }
                          >
                            <CheckCircle2 size={17} />
                            {isUpdating
                              ? 'Updating...'
                              : `Mark as ${next.label}`}
                          </button>
                        ) : (
                          <span className="admin-order-complete">
                            <CheckCircle2 size={17} />
                            Order Collected
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {activeTab === 'settings' && (
          <section className="admin-content">
            <div className="admin-heading-row">
              <div>
                <h2>Settings</h2>
                <p>Manage your owner dashboard.</p>
              </div>
            </div>

            <div className="admin-panel-placeholder">
              <Settings size={35} />
              <h3>CampusEats Settings</h3>
              <p>More settings will be added here later.</p>

              <button
                className="admin-refresh-button"
                onClick={onLogout}
              >
                <LogOut size={16} /> Logout
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}