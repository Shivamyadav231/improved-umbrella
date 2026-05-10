import { useEffect, useMemo, useState } from 'react'
import './App.css'

const serviceOptions = [
  'Flight Booking',
  'Hotel Stay',
  'Tour Package',
  'Car Rental',
  'Bus Travel',
]

const defaultVendor = {
  id: 'vendor1',
  role: 'vendor',
  name: 'MakeMyTrip Vendor',
  email: 'vendor@mmtrip.com',
  password: 'vendor123',
  phone: '9999999999',
}

const defaultCustomer = {
  id: 'customer1',
  role: 'customer',
  name: 'Demo Traveler',
  email: 'customer@mmtrip.com',
  password: 'customer123',
  phone: '8888888888',
}

function readStorage(key) {
  if (typeof window === 'undefined') return null
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

function writeStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function App() {
  const [mode, setMode] = useState('landing')
  const [auth, setAuth] = useState(null)
  const [message, setMessage] = useState('')
  const [signupForm, setSignupForm] = useState({
    role: 'customer',
    name: '',
    email: '',
    phone: '',
    password: '',
  })
  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [vendorLoginForm, setVendorLoginForm] = useState({ email: '', password: '' })
  const [otpCode, setOtpCode] = useState('')
  const [otpInput, setOtpInput] = useState('')
  const [pendingSignup, setPendingSignup] = useState(null)
  const [bookings, setBookings] = useState([])
  const [bookingForm, setBookingForm] = useState({
    service: serviceOptions[0],
    from: 'New York',
    to: 'London',
    date: '',
    travellers: 1,
    selectedVendorId: '',
  })

  const [bookingQueue, setBookingQueue] = useState([])

  const [accounts, setAccounts] = useState([])

  useEffect(() => {
    const storedAccounts = readStorage('accounts') ?? []
    const nextAccounts = [...storedAccounts]
    const hasVendor = nextAccounts.some((account) => account.role === 'vendor')
    const hasCustomer = nextAccounts.some((account) => account.role === 'customer')

    if (!hasCustomer) {
      nextAccounts.push(defaultCustomer)
    }
    if (!hasVendor) {
      nextAccounts.push(defaultVendor)
    }

    if (storedAccounts.length === 0 || !hasCustomer || !hasVendor) {
      writeStorage('accounts', nextAccounts)
    }
    setAccounts(nextAccounts)

    const savedBookings = readStorage('bookings')
    if (savedBookings) {
      setBookings(savedBookings)
    } else {
      writeStorage('bookings', [])
      setBookings([])
    }
  }, [])

  useEffect(() => {
    if (mode === 'customer-dashboard' || mode === 'vendor-dashboard') {
      const interval = setInterval(() => {
        const updatedBookings = readStorage('bookings')
        if (updatedBookings) {
          setBookings(updatedBookings)
        }
      }, 1000)
      return () => clearInterval(interval)
    }
  }, [mode])

  const currentCustomerBookings = useMemo(
    () => bookings.filter((booking) => auth && booking.customerId === auth.id),
    [auth, bookings],
  )

  const currentVendorBookings = useMemo(
    () => bookings.filter((booking) => auth && booking.assignedVendorId === auth.id),
    [auth, bookings],
  )

  const saveBookings = (nextBookings) => {
    setBookings(nextBookings)
    writeStorage('bookings', nextBookings)
  }

  const getVendorName = (vendorId) => {
    return accounts.find((account) => account.id === vendorId)?.name || 'Assigned vendor'
  }

  const handleSignupSubmit = (event) => {
    event.preventDefault()
    setMessage('')
    if (!signupForm.name || !signupForm.email || !signupForm.phone || !signupForm.password) {
      setMessage('Please fill in all fields to continue.')
      return
    }
    const existing = (readStorage('accounts') ?? []).find(
      (account) => account.email.toLowerCase() === signupForm.email.toLowerCase(),
    )
    if (existing) {
      setMessage('This email is already registered. Please login or use a different email.')
      return
    }
    const code = String(Math.floor(100000 + Math.random() * 900000))
    setOtpCode(code)
    setPendingSignup(signupForm)
    setOtpInput('')
    setMode('otp')
    setMessage(`OTP sent to ${signupForm.phone}. Enter ${code} to verify.`)
  }

  const handleConfirmOtp = (event) => {
    event.preventDefault()
    if (otpInput.trim() !== otpCode) {
      setMessage('Invalid OTP. Please check and try again.')
      return
    }
    const account = {
      id: `${pendingSignup.role}-${Date.now()}`,
      role: pendingSignup.role,
      name: pendingSignup.name,
      email: pendingSignup.email.toLowerCase(),
      phone: pendingSignup.phone,
      password: pendingSignup.password,
    }
    const updatedAccounts = [...accounts, account]
    writeStorage('accounts', updatedAccounts)
    setAccounts(updatedAccounts)
    setAuth(account)
    setPendingSignup(null)
    setSignupForm({ role: 'customer', name: '', email: '', phone: '', password: '' })
    const nextMode = account.role === 'vendor' ? 'vendor-dashboard' : 'customer-dashboard'
    setMode(nextMode)
    setMessage(
      `Your OTP is verified. Welcome to the ${account.role === 'vendor' ? 'vendor' : 'customer'} dashboard!`,
    )
  }

  const handleLogin = (event, role) => {
    event.preventDefault()
    setMessage('')
    const form = role === 'customer' ? loginForm : vendorLoginForm
    if (!form.email || !form.password) {
      setMessage('Enter both email and password.')
      return
    }
    const account = accounts.find(
      (item) =>
        item.email.toLowerCase() === form.email.toLowerCase() &&
        item.password === form.password &&
        item.role === role,
    )
    if (!account) {
      setMessage('Credentials not found. Check your email, password, or role selection.')
      return
    }
    setAuth(account)
    setMessage('')
    setMode(role === 'customer' ? 'customer-dashboard' : 'vendor-dashboard')
    setLoginForm({ email: '', password: '' })
    setVendorLoginForm({ email: '', password: '' })
  }

  const handleLogout = () => {
    setAuth(null)
    setMode('landing')
    setMessage('You have been logged out successfully.')
  }

  const handleAddToQueue = (event) => {
    event.preventDefault()
    setMessage('')
    if (!bookingForm.date || !bookingForm.from || !bookingForm.to || !bookingForm.travellers || !bookingForm.selectedVendorId) {
      setMessage('Please complete all booking details and select a vendor.')
      return
    }
    const selectedVendor = accounts.find(account => account.id === bookingForm.selectedVendorId)
    if (!selectedVendor) {
      setMessage('Selected vendor not found.')
      return
    }
    const queueItem = {
      tempId: `temp-${Date.now()}-${Math.random()}`,
      service: bookingForm.service,
      from: bookingForm.from,
      to: bookingForm.to,
      date: bookingForm.date,
      travellers: bookingForm.travellers,
      selectedVendorId: bookingForm.selectedVendorId,
      selectedVendorName: selectedVendor.name,
      selectedVendorEmail: selectedVendor.email,
    }
    setBookingQueue([...bookingQueue, queueItem])
    setMessage(`Trip added to queue! Add more or click "Book All Trips".`)
    setBookingForm({
      service: serviceOptions[0],
      from: 'New York',
      to: 'London',
      date: '',
      travellers: 1,
      selectedVendorId: '',
    })
  }

  const handleBookAllQueued = () => {
    if (bookingQueue.length === 0) {
      setMessage('Add trips to the queue first.')
      return
    }
    const newBookings = bookingQueue.map((item) => {
      return {
        id: `booking-${Date.now()}-${Math.random()}`,
        customerId: auth.id,
        service: item.service,
        from: item.from,
        to: item.to,
        date: item.date,
        travellers: item.travellers,
        status: 'Requested',
        assignedVendorId: item.selectedVendorId,
        assignedVendorName: item.selectedVendorName,
        assignedVendorEmail: item.selectedVendorEmail,
        createdAt: new Date().toISOString(),
      }
    })
    const nextBookings = [...bookings, ...newBookings]
    saveBookings(nextBookings)
    setMessage(`${newBookings.length} booking(s) created successfully!`)
    setBookingQueue([])
  }

  const handleRemoveFromQueue = (tempId) => {
    setBookingQueue(bookingQueue.filter((item) => item.tempId !== tempId))
  }

  const handleBookService = (event) => {
    event.preventDefault()
    setMessage('')
    if (!bookingForm.date || !bookingForm.from || !bookingForm.to || !bookingForm.travellers || !bookingForm.selectedVendorId) {
      setMessage('Please complete all booking details and select a vendor.')
      return
    }
    const selectedVendor = accounts.find(account => account.id === bookingForm.selectedVendorId)
    if (!selectedVendor) {
      setMessage('Selected vendor not found.')
      return
    }
    const newBooking = {
      id: `booking-${Date.now()}`,
      customerId: auth.id,
      service: bookingForm.service,
      from: bookingForm.from,
      to: bookingForm.to,
      date: bookingForm.date,
      travellers: bookingForm.travellers,
      status: 'Requested',
      assignedVendorId: selectedVendor.id,
      assignedVendorName: selectedVendor.name,
      assignedVendorEmail: selectedVendor.email,
      createdAt: new Date().toISOString(),
    }
    const nextBookings = [...bookings, newBooking]
    saveBookings(nextBookings)
    setMessage(`Booking request created successfully! Assigned to ${selectedVendor.name}.`) 
    setBookingForm({
      service: serviceOptions[0],
      from: 'New York',
      to: 'London',
      date: '',
      travellers: 1,
      selectedVendorId: '',
    })
  }

  const updateBookingStatus = (bookingId, status) => {
    const nextBookings = bookings.map((booking) =>
      booking.id === bookingId ? { ...booking, status } : booking,
    )
    saveBookings(nextBookings)
    setMessage(`Booking status updated to ${status}.`)
  }

  const landingSection = (
    <section className="hero-screen">
      <div className="hero-copy">
        <span className="eyebrow">Travel & Service Booking</span>
        <h1>Make every trip and service simple with quick booking flows.</h1>
        <p>
          Book flights, hotels, tours, and service support in one place. Customers sign up with OTP and vendors manage requests and
          deliver services seamlessly.
        </p>
        <div className="hero-actions">
          <button className="primary-btn" onClick={() => setMode('customer-login')}>
            Customer Login
          </button>
          <button className="secondary-btn" onClick={() => setMode('vendor-login')}>
            Vendor Login
          </button>
          <button className="ghost-btn" onClick={() => setMode('signup')}>
            Sign Up
          </button>
        </div>
      </div>
      <div className="hero-visual">
        <div className="hero-card">
          <div className="hero-card-inner">
            <div>
              <span className="badge">Travel Partner</span>
              <h2>Book now, pay later</h2>
              <p>Instant confirmations, transparent pricing, and vendor delivery tracking.</p>
            </div>
            <div className="stats-row">
              <div>
                <strong>120K+</strong>
                <small>Trips booked</small>
              </div>
              <div>
                <strong>98%</strong>
                <small>On-time delivery</small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )

  const authPanel = (role) => {
    const form = role === 'customer' ? loginForm : vendorLoginForm
    const setForm = role === 'customer' ? setLoginForm : setVendorLoginForm
    const title = role === 'customer' ? 'Customer Login' : 'Vendor Login'
    return (
      <section className="auth-screen">
        <div className="auth-card">
          <div className="auth-header">
            <h2>{title}</h2>
            <p>{role === 'customer' ? 'Access your bookings and service options.' : 'Manage requests and mark deliveries complete.'}</p>
          </div>
          <form onSubmit={(event) => handleLogin(event, role)}>
            <label>
              Email
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="your@email.com"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Enter password"
              />
            </label>
            <button className="primary-btn" type="submit">
              Continue
            </button>
          </form>
          <div className="auth-footnote">
            {role === 'customer' ? (
              <>
                New here?{' '}
                <button className="link-btn" onClick={() => setMode('signup')}>
                  Sign up with OTP
                </button>
              </>
            ) : (
              <>
                Use vendor login: <strong>vendor@mmtrip.com</strong> / <strong>vendor123</strong>
              </>
            )}
          </div>
        </div>
      </section>
    )
  }

  const signupPanel = (
    <section className="auth-screen">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Sign up</h2>
          <p>Register quickly with OTP verification and start using the platform as a customer or vendor.</p>
        </div>
        <form onSubmit={handleSignupSubmit}>
          <div className="role-selector">
            <label>
              <input
                type="radio"
                name="role"
                value="customer"
                checked={signupForm.role === 'customer'}
                onChange={(e) => setSignupForm({ ...signupForm, role: e.target.value })}
              />
              Customer
            </label>
            <label>
              <input
                type="radio"
                name="role"
                value="vendor"
                checked={signupForm.role === 'vendor'}
                onChange={(e) => setSignupForm({ ...signupForm, role: e.target.value })}
              />
              Vendor
            </label>
          </div>
          <label>
            Full name
            <input
              value={signupForm.name}
              onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })}
              placeholder="John Doe"
            />
          </label>
          <label>
            Email address
            <input
              type="email"
              value={signupForm.email}
              onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })}
              placeholder="hello@example.com"
            />
          </label>
          <label>
            Phone number
            <input
              value={signupForm.phone}
              onChange={(e) => setSignupForm({ ...signupForm, phone: e.target.value })}
              placeholder="9999999999"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={signupForm.password}
              onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
              placeholder="Create a password"
            />
          </label>
          <button className="primary-btn" type="submit">
            Send OTP
          </button>
        </form>
        <div className="auth-footnote">
          Already registered?{' '}
          <button className="link-btn" onClick={() => setMode('customer-login')}>
            Login instead
          </button>
        </div>
      </div>
    </section>
  )

  const otpPanel = (
    <section className="auth-screen">
      <div className="auth-card">
        <div className="auth-header">
          <h2>OTP Verification</h2>
          <p>Enter the code sent to your phone to complete signup.</p>
        </div>
        <form onSubmit={handleConfirmOtp}>
          <label>
            OTP code
            <input
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value)}
              placeholder="Enter OTP"
            />
          </label>
          <button className="primary-btn" type="submit">
            Verify & Continue
          </button>
        </form>
        <div className="auth-footnote">
          OTP: <strong>{otpCode || '------'}</strong>
        </div>
      </div>
    </section>
  )

  const customerDashboard = (
    <section className="dashboard-screen">
      <div className="dashboard-panel customer-panel">
        <div className="dashboard-header">
          <div>
            <p className="eyebrow">Welcome back, {auth?.name}</p>
            <h2>Book a service or track your trip</h2>
          </div>
          <button className="secondary-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>

        <div className="dashboard-grid">
          <div className="booking-card">
            <h3>Book a new service</h3>
            <form onSubmit={handleBookService}>
              <label>
                Service
                <select
                  value={bookingForm.service}
                  onChange={(e) => setBookingForm({ ...bookingForm, service: e.target.value })}
                >
                  {serviceOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Choose Vendor
                <select
                  value={bookingForm.selectedVendorId}
                  onChange={(e) => setBookingForm({ ...bookingForm, selectedVendorId: e.target.value })}
                >
                  <option value="">Select a vendor</option>
                  {accounts.filter(account => account.role === 'vendor').map((vendor) => (
                    <option key={vendor.id} value={vendor.id}>
                      {vendor.name} ({vendor.email})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                From
                <input
                  value={bookingForm.from}
                  onChange={(e) => setBookingForm({ ...bookingForm, from: e.target.value })}
                />
              </label>
              <label>
                To
                <input
                  value={bookingForm.to}
                  onChange={(e) => setBookingForm({ ...bookingForm, to: e.target.value })}
                />
              </label>
              <label>
                Travel date
                <input
                  type="date"
                  value={bookingForm.date}
                  onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
                />
              </label>
              <label>
                Travellers
                <input
                  type="number"
                  min="1"
                  value={bookingForm.travellers}
                  onChange={(e) => setBookingForm({ ...bookingForm, travellers: Number(e.target.value) })}
                />
              </label>
              <div className="button-group">
                <button className="primary-btn" type="button" onClick={handleAddToQueue}>
                  Add to Queue
                </button>
                {bookingQueue.length > 0 && (
                  <button className="success-btn" type="button" onClick={handleBookAllQueued}>
                    Book All ({bookingQueue.length})
                  </button>
                )}
              </div>
            </form>
            {bookingQueue.length > 0 && (
              <div className="queue-section">
                <h4>Trips in Queue ({bookingQueue.length})</h4>
                <div className="queue-list">
                  {bookingQueue.map((item) => (
                    <div key={item.tempId} className="queue-item">
                      <div>
                        <strong>{item.service}</strong>
                        <p>{item.from} → {item.to}</p>
                        <small>{item.date} • {item.travellers} traveller(s)</small>
                        <small>Vendor: {item.selectedVendorName}</small>
                      </div>
                      <button
                        className="danger-btn small"
                        type="button"
                        onClick={() => handleRemoveFromQueue(item.tempId)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="status-card">
            <h3>Live booking status</h3>
            <div className="live-requests">
              {currentCustomerBookings.length === 0 ? (
                <p className="empty-text">No active requests</p>
              ) : (
                <div className="request-list">
                  {currentCustomerBookings.map((booking) => (
                    <div key={booking.id} className="request-item">
                      <div className="request-info">
                        <strong>{booking.service}</strong>
                        <small>{booking.from} → {booking.to}</small>
                      </div>
                      <span className={`status-badge status-${booking.status.toLowerCase()}`}>
                        {booking.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="booking-list">
          <div className="section-title">
            <h3>My bookings</h3>
            <p>Track requests and delivery updates from the vendor dashboard.</p>
          </div>
          <div className="booking-grid">
            {currentCustomerBookings.length === 0 ? (
              <div className="empty-state">
                <p>No bookings yet. Submit a service request to start tracking progress.</p>
              </div>
            ) : (
              currentCustomerBookings.map((booking) => (
                <div key={booking.id} className="booking-item">
                  <div>
                    <h4>{booking.service}</h4>
                    <p>{booking.from} → {booking.to}</p>
                    <small>Vendor: {booking.assignedVendorName || getVendorName(booking.assignedVendorId)}</small>
                  </div>
                  <div>
                    <span className={`status-pill status-${booking.status.toLowerCase()}`}>
                      {booking.status}
                    </span>
                    <p>{formatDate(booking.date)}</p>
                    <small>{booking.travellers} traveller(s)</small>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  )

  const vendorDashboard = (
    <section className="dashboard-screen">
      <div className="dashboard-panel vendor-panel">
        <div className="dashboard-header">
          <div>
            <p className="eyebrow">Vendor dashboard</p>
            <h2>Review incoming requests and deliver services.</h2>
          </div>
          <button className="secondary-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
        <div className="vendor-summary">
          <div className="summary-card">
            <h4>Pending requests</h4>
            <strong>{currentVendorBookings.filter((b) => b.status === 'Requested').length}</strong>
          </div>
          <div className="summary-card">
            <h4>Accepted</h4>
            <strong>{currentVendorBookings.filter((b) => b.status === 'Accepted').length}</strong>
          </div>
          <div className="summary-card">
            <h4>Delivered</h4>
            <strong>{currentVendorBookings.filter((b) => b.status === 'Delivered').length}</strong>
          </div>
        </div>
        <div className="booking-list">
          <div className="section-title">
            <h3>Assigned service requests</h3>
          </div>
          <div className="booking-grid">
            {currentVendorBookings.length === 0 ? (
              <div className="empty-state">
                <p>No requests assigned yet. Customer bookings appear here automatically.</p>
              </div>
            ) : (
              currentVendorBookings.map((booking) => (
                <div key={booking.id} className="booking-item">
                  <div>
                    <h4>{booking.service}</h4>
                    <p>{booking.from} → {booking.to}</p>
                    <small>Customer ID: {booking.customerId}</small>
                  </div>
                  <div>
                    <span className={`status-pill status-${booking.status.toLowerCase()}`}>
                      {booking.status}
                    </span>
                    <p>{formatDate(booking.date)}</p>
                    <div className="vendor-actions">
                      {booking.status === 'Requested' && (
                        <button className="primary-btn small" onClick={() => updateBookingStatus(booking.id, 'Accepted')}>
                          Accept
                        </button>
                      )}
                      {booking.status === 'Accepted' && (
                        <button className="secondary-btn small" onClick={() => updateBookingStatus(booking.id, 'Delivered')}>
                          Mark Delivered
                        </button>
                      )}
                      {booking.status === 'Delivered' && <small>Completed</small>}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  )

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="brand">
          <span className="logo">MMT+</span>
          <strong>Travel Services</strong>
        </div>
        <nav className="nav-links">
          <button onClick={() => setMode('landing')}>Home</button>
          <button onClick={() => setMode('customer-login')}>Customer Login</button>
          <button onClick={() => setMode('vendor-login')}>Vendor Login</button>
          <button className="signup-nav" onClick={() => setMode('signup')}>
            Sign Up
          </button>
        </nav>
      </header>

      {message && <div className="flash-message">{message}</div>}

      <main className="page-body">
        {mode === 'landing' && landingSection}
        {mode === 'customer-login' && authPanel('customer')}
        {mode === 'vendor-login' && authPanel('vendor')}
        {mode === 'signup' && signupPanel}
        {mode === 'otp' && otpPanel}
        {mode === 'customer-dashboard' && auth?.role === 'customer' && customerDashboard}
        {mode === 'vendor-dashboard' && auth?.role === 'vendor' && vendorDashboard}
        {mode !== 'landing' && mode !== 'customer-dashboard' && mode !== 'vendor-dashboard' && (
          <div className="auth-direction">
            <button className="link-btn" onClick={() => setMode('landing')}>
              Back to home
            </button>
          </div>
        )}
      </main>

      
    </div>
  )
}

export default App
