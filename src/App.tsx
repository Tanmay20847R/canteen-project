import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  ArrowLeft,
  Clock,
  MapPin,
  Utensils,
  PackageCheck,
  CheckCircle,
  RefreshCw
} from 'lucide-react'
import { supabase } from './lib/supabase'
import './App.css'

type MenuItem = {
  id: string
  name: string
  description: string | null
  price: number
  category: string | null
  image_url: string | null
  is_available: boolean
}

type CartItem = MenuItem & {
  quantity: number
}

type TrackedOrder = {
  token: string
  status: string
  total_amount: number
  created_at: string
  pickup_details: string
  scheduled_pickup_time: string | null
}

type Page = 'menu' | 'cart' | 'checkout' | 'success' | 'tracking'

export default function App() {
  const [page, setPage] = useState<Page>('menu')
  const [menu, setMenu] = useState<MenuItem[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [studentName, setStudentName] = useState('')
  const [phone, setPhone] = useState('')
  const [pickupType, setPickupType] = useState<'ASAP' | 'CUSTOM'>('ASAP')
  const [customTime, setCustomTime] = useState('')

  const [orderToken, setOrderToken] = useState('')
  const [orderTotal, setOrderTotal] = useState(0)
  const [placingOrder, setPlacingOrder] = useState(false)

  const [trackingToken, setTrackingToken] = useState('')
  const [trackingPhone, setTrackingPhone] = useState('')
  const [trackedOrder, setTrackedOrder] = useState<TrackedOrder | null>(null)
  const [trackingError, setTrackingError] = useState('')
  const [trackingLoading, setTrackingLoading] = useState(false)

  useEffect(() => {
    loadMenu()
  }, [])

  async function loadMenu() {
    setLoading(true)
    setError('')

    const { data, error: menuError } = await supabase
      .from('menu_items')
      .select('*')
      .eq('is_available', true)
      .order('name')

    if (menuError) {
      setError(menuError.message)
    } else {
      setMenu((data || []) as MenuItem[])
    }

    setLoading(false)
  }

  const filteredMenu = useMemo(() => {
    return menu.filter(item =>
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      (item.category || '').toLowerCase().includes(search.toLowerCase())
    )
  }, [menu, search])

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  const cartTotal = cart.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  )

  function addToCart(item: MenuItem) {
    setCart(previous => {
      const existing = previous.find(product => product.id === item.id)

      if (existing) {
        return previous.map(product =>
          product.id === item.id
            ? { ...product, quantity: product.quantity + 1 }
            : product
        )
      }

      return [...previous, { ...item, quantity: 1 }]
    })
  }

  function updateQuantity(id: string, change: number) {
    setCart(previous =>
      previous
        .map(item =>
          item.id === id
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter(item => item.quantity > 0)
    )
  }

  async function placeOrder() {
    setError('')

    if (!studentName.trim()) {
      setError('Please enter your name.')
      return
    }

    if (!/^[6-9][0-9]{9}$/.test(phone)) {
      setError('Please enter a valid 10-digit phone number.')
      return
    }

    if (cart.length === 0) {
      setError('Your cart is empty.')
      return
    }

    if (pickupType === 'CUSTOM' && !customTime) {
      setError('Please select your pickup time.')
      return
    }

    setPlacingOrder(true)

    const { data, error: orderError } = await supabase.rpc(
      'place_guest_order',
      {
        p_student_name: studentName.trim(),
        p_phone_number: phone,
        p_pickup_details: pickupType,
        p_scheduled_pickup_time:
          pickupType === 'CUSTOM' ? customTime : null,
        p_pickup_slot_id: null,
        p_items: cart.map(item => ({
          menu_item_id: item.id,
          quantity: item.quantity
        }))
      }
    )

    if (orderError || !data) {
      setError(orderError?.message || 'Could not place order.')
      setPlacingOrder(false)
      return
    }

    setOrderToken(data.token)
    setOrderTotal(Number(data.total_amount))
    setCart([])
    setPage('success')
    setPlacingOrder(false)
  }

  async function trackOrder() {
    setTrackingError('')
    setTrackedOrder(null)

    if (!trackingToken.trim() || !/^[6-9][0-9]{9}$/.test(trackingPhone)) {
      setTrackingError('Enter a valid token and 10-digit phone number.')
      return
    }

    setTrackingLoading(true)

    const { data, error: trackError } = await supabase.rpc(
      'track_guest_order',
      {
        p_token: trackingToken.trim(),
        p_phone_number: trackingPhone
      }
    )

    if (trackError || !data) {
      setTrackingError('No order found. Check your token and phone number.')
      setTrackingLoading(false)
      return
    }

    setTrackedOrder(data as TrackedOrder)
    setTrackingLoading(false)
  }

  function getStatusIndex(status: string) {
    const normalized = status.toLowerCase()

    const statusMap: Record<string, number> = {
      new: 0,
      received: 0,
      preparing: 1,
      cooking: 1,
      ready: 2,
      done: 2,
      collected: 3
    }

    return statusMap[normalized] ?? 0
  }

  const steps = ['Received', 'Cooking', 'Done', 'Collected']

  return (
    <div className="app">

      <header className="topbar">
        <div className="brand" onClick={() => setPage('menu')}>
          <div className="brand-logo">CE</div>
          <span>CampusEats</span>
        </div>

        <div className="header-actions">
          <button onClick={() => setPage('tracking')}>
            <PackageCheck size={17} />
            Track Order
          </button>

          <button className="cart-header" onClick={() => setPage('cart')}>
            <ShoppingBag size={18} />
            Cart ({cartCount})
          </button>
        </div>
      </header>

      {page === 'menu' && (
        <main className="main-container">

          <section className="hero">
            <span className="hero-tag">YOUR CAMPUS, YOUR FOOD</span>
            <h1>Good food. Less waiting.</h1>
            <p>Order your favourite canteen food and pick it up when ready.</p>

            <div className="search-box">
              <Search size={19} />
              <input
                placeholder="Search food or category..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </section>

          <section className="menu-section">
            <div className="section-heading">
              <div>
                <h2>Explore Menu</h2>
                <p>Freshly prepared at your campus canteen.</p>
              </div>

              <button onClick={loadMenu} className="refresh-button">
                <RefreshCw size={16} />
              </button>
            </div>

            {loading && <p>Loading menu...</p>}
            {error && <p className="error-message">{error}</p>}

            {!loading && filteredMenu.length === 0 && (
              <p>No food items found.</p>
            )}

            <div className="menu-grid">
              {filteredMenu.map(item => {
                const quantity =
                  cart.find(product => product.id === item.id)?.quantity || 0

                return (
                  <article className="food-card" key={item.id}>
                    <div className="food-image">
                      {item.image_url ? (
                        <img src={item.image_url} alt={item.name} />
                      ) : (
                        <Utensils size={40} />
                      )}
                    </div>

                    <div className="food-details">
                      <span className="food-category">
                        {item.category || 'Canteen Special'}
                      </span>

                      <h3>{item.name}</h3>

                      <p>{item.description}</p>

                      <div className="food-bottom">
                        <strong>₹{Number(item.price).toFixed(2)}</strong>

                        {quantity === 0 ? (
                          <button onClick={() => addToCart(item)}>
                            <Plus size={16} /> Add
                          </button>
                        ) : (
                          <div className="quantity-control">
                            <button onClick={() => updateQuantity(item.id, -1)}>
                              <Minus size={15} />
                            </button>

                            <span>{quantity}</span>

                            <button onClick={() => addToCart(item)}>
                              <Plus size={15} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>

        </main>
      )}

      {page === 'cart' && (
        <main className="main-container">
          <button className="back-button" onClick={() => setPage('menu')}>
            <ArrowLeft size={17} /> Back to menu
          </button>

          <h1>Your Cart</h1>

          {cart.length === 0 ? (
            <div className="empty-state">
              <ShoppingBag size={40} />
              <h2>Your cart is empty</h2>
              <button onClick={() => setPage('menu')}>Explore Menu</button>
            </div>
          ) : (
            <div className="cart-layout">
              <div className="cart-items">
                {cart.map(item => (
                  <div className="cart-item" key={item.id}>
                    <div>
                      <h3>{item.name}</h3>
                      <p>₹{Number(item.price).toFixed(2)} each</p>
                    </div>

                    <div className="quantity-control">
                      <button onClick={() => updateQuantity(item.id, -1)}>
                        <Minus size={15} />
                      </button>
                      <span>{item.quantity}</span>
                      <button onClick={() => addToCart(item)}>
                        <Plus size={15} />
                      </button>
                    </div>

                    <strong>
                      ₹{(Number(item.price) * item.quantity).toFixed(2)}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="cart-summary">
                <h2>Bill Details</h2>
                <p>Items: {cartCount}</p>
                <h3>Total: ₹{cartTotal.toFixed(2)}</h3>
                <button onClick={() => setPage('checkout')}>
                  Proceed to Checkout
                </button>
              </div>
            </div>
          )}
        </main>
      )}

      {page === 'checkout' && (
        <main className="main-container">
          <button className="back-button" onClick={() => setPage('cart')}>
            <ArrowLeft size={17} /> Back to cart
          </button>

          <div className="checkout-card">
            <h1>Checkout</h1>
            <p>Enter your details to place the order.</p>

            <label>Your Name</label>
            <input
              value={studentName}
              onChange={e => setStudentName(e.target.value)}
              placeholder="Enter your full name"
            />

            <label>Phone Number</label>
            <input
              value={phone}
              onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="10-digit mobile number"
              inputMode="numeric"
            />

            <h3>Pickup Preference</h3>

            <div className="pickup-options">
              <button
                className={pickupType === 'ASAP' ? 'selected' : ''}
                onClick={() => setPickupType('ASAP')}
              >
                <Clock size={18} />
                <strong>ASAP</strong>
                <span>As soon as possible</span>
              </button>

              <button
                className={pickupType === 'CUSTOM' ? 'selected' : ''}
                onClick={() => setPickupType('CUSTOM')}
              >
                <MapPin size={18} />
                <strong>Custom Time</strong>
                <span>Choose your pickup time</span>
              </button>
            </div>

            {pickupType === 'CUSTOM' && (
              <>
                <label>Pickup Time</label>
                <input
                  type="time"
                  value={customTime}
                  onChange={e => setCustomTime(e.target.value)}
                />
              </>
            )}

            {error && <p className="error-message">{error}</p>}

            <div className="checkout-total">
              Total: ₹{cartTotal.toFixed(2)}
            </div>

            <button
              className="place-order-button"
              onClick={placeOrder}
              disabled={placingOrder}
            >
              {placingOrder ? 'Placing Order...' : 'Place Order'}
            </button>
          </div>
        </main>
      )}

      {page === 'success' && (
        <main className="main-container">
          <div className="success-card">
            <CheckCircle size={60} />
            <h1>Order Placed Successfully!</h1>
            <p>Your order token is:</p>

            <div className="order-token">{orderToken}</div>

            <h2>₹{orderTotal.toFixed(2)}</h2>

            <p>Keep your token and phone number to track your order.</p>

            <button
              onClick={() => {
                setTrackingToken(orderToken)
                setTrackingPhone(phone)
                setPage('tracking')
              }}
            >
              Track My Order
            </button>

            <button
              className="secondary-button"
              onClick={() => setPage('menu')}
            >
              Back to Menu
            </button>
          </div>
        </main>
      )}

      {page === 'tracking' && (
        <main className="main-container">
          <button className="back-button" onClick={() => setPage('menu')}>
            <ArrowLeft size={17} /> Back to menu
          </button>

          <div className="tracking-card">
            <h1>Track Your Order</h1>
            <p>Enter your order token and phone number.</p>

            <label>Order Token</label>
            <input
              value={trackingToken}
              onChange={e => setTrackingToken(e.target.value)}
              placeholder="Example: A-100"
            />

            <label>Phone Number</label>
            <input
              value={trackingPhone}
              onChange={e => setTrackingPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="10-digit mobile number"
              inputMode="numeric"
            />

            {trackingError && (
              <p className="error-message">{trackingError}</p>
            )}

            <button onClick={trackOrder} disabled={trackingLoading}>
              {trackingLoading ? 'Searching...' : 'Find My Order'}
            </button>

            {trackedOrder && (
              <div className="tracking-result">
                <h2>Order {trackedOrder.token}</h2>

                <h3>₹{Number(trackedOrder.total_amount).toFixed(2)}</h3>

                <p>
                  Pickup: {trackedOrder.pickup_details}
                  {trackedOrder.scheduled_pickup_time &&
                    ` at ${trackedOrder.scheduled_pickup_time}`}
                </p>

                <div className="status-timeline">
                  {steps.map((step, index) => {
                    const current = getStatusIndex(trackedOrder.status)

                    return (
                      <div
                        key={step}
                        className={`status-step ${index <= current ? 'completed' : ''}`}
                      >
                        <div className="status-dot">
                          {index <= current ? <CheckCircle size={19} /> : index + 1}
                        </div>
                        <span>{step}</span>
                      </div>
                    )
                  })}
                </div>

                <p className="current-status">
                  Current Status: {steps[getStatusIndex(trackedOrder.status)]}
                </p>
              </div>
            )}
          </div>
        </main>
      )}

      <footer className="app-footer">
        <p>CampusEats · Made for your campus</p>
      </footer>

    </div>
  )
}