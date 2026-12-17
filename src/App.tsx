import { useMemo, useState } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Boxes,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  LayoutDashboard,
  Map,
  Menu,
  PackageCheck,
  Search,
  Settings,
  Truck,
  UsersRound,
  Wrench,
} from 'lucide-react'
import { DispatchDialog } from './components/DispatchDialog'
import { DefaultDriverAssignments } from './components/DefaultDriverAssignments'
import { RouteManagement } from './components/RouteManagement'
import { WeeklySchedule } from './components/WeeklySchedule'
import {
  createInitialDispatches,
  getDateOffset,
  getMonday,
  locationInventory,
  maintenanceItems,
} from './data/dashboard'
import {
  createDefaultDriverAssignments,
  fleetVehicles,
  rotationDriverPool,
} from './data/fleet'
import { initialRoutes, type ManagedRoute } from './data/routes'
import type { Dispatch } from './types'
import './App.css'

const navigation = [
  { label: 'Overview', href: '#overview', icon: LayoutDashboard },
  { label: 'Dispatch board', href: '#dispatch-board', icon: CalendarDays },
  { label: 'Fleet', href: '#fleet', icon: Truck },
  { label: 'Drivers', href: '#drivers', icon: UsersRound },
  { label: 'Routes', href: '#routes', icon: Map },
  { label: 'Maintenance', href: '#maintenance', icon: Wrench, badge: '2' },
]

const supportNavigation = [
  { label: 'Inventory', href: '#inventory', icon: Boxes },
  { label: 'Settings', href: '#settings', icon: Settings },
]

const numberFormatter = new Intl.NumberFormat('en-US')
const shortDateFormatter = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

function getGreeting(date: Date) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function dateFromString(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year ?? 2026, (month ?? 1) - 1, day ?? 1)
}

function App() {
  const [today] = useState(() => new Date())
  const [weekStart, setWeekStart] = useState(() => getMonday(today))
  const [dispatches, setDispatches] = useState(() => createInitialDispatches(getMonday(today)))
  const [routes, setRoutes] = useState(initialRoutes)
  const [defaultDrivers, setDefaultDrivers] = useState(createDefaultDriverAssignments)
  const [rotatingDrivers, setRotatingDrivers] = useState<string[]>(() => [...rotationDriverPool])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingDispatch, setEditingDispatch] = useState<Dispatch>()
  const [dialogDate, setDialogDate] = useState(() => getDateOffset(getMonday(today), 0))
  const [selectedDate, setSelectedDate] = useState(() => getDateOffset(getMonday(today), 0))
  const [scheduleView, setScheduleView] = useState<'week' | 'day'>('week')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')

  const weekEnd = useMemo(() => {
    const end = new Date(weekStart)
    end.setDate(end.getDate() + 7)
    return end
  }, [weekStart])
  const weeklyDispatches = dispatches.filter((dispatch) => {
    const date = dateFromString(dispatch.date)
    return date >= weekStart && date < weekEnd
  })
  const selectedDispatches = scheduleView === 'day'
    ? weeklyDispatches.filter((dispatch) => dispatch.date === selectedDate)
    : weeklyDispatches
  const visibleDispatches = selectedDispatches.filter((dispatch) => (
    `${dispatch.route} ${dispatch.driver} ${dispatch.truck}`.toLowerCase().includes(query.toLowerCase())
  ))
  const assignedCount = weeklyDispatches.filter((dispatch) => dispatch.driver !== '—').length

  function changeWeek(offset: number) {
    const next = new Date(weekStart)
    next.setDate(next.getDate() + offset * 7)
    setWeekStart(next)
    setSelectedDate(getDateOffset(next, 0))
  }

  function openNewDispatch() {
    setEditingDispatch(undefined)
    setDialogDate(scheduleView === 'day' ? selectedDate : getDateOffset(weekStart, 0))
    setDialogOpen(true)
  }

  function saveDispatch(dispatch: Dispatch) {
    const currentDispatch = dispatches.find((entry) => entry.id === dispatch.id)
    const assignmentChanged = currentDispatch &&
      (currentDispatch.date !== dispatch.date || currentDispatch.truck !== dispatch.truck)
    const sequence = currentDispatch && !assignmentChanged
      ? currentDispatch.sequence
      : Math.max(
        0,
        ...dispatches
          .filter((entry) => entry.id !== dispatch.id && entry.date === dispatch.date && entry.truck === dispatch.truck)
          .map((entry) => entry.sequence),
      ) + 1
    const savedDispatch = { ...dispatch, sequence }

    setDispatches((current) => currentDispatch
      ? current.map((entry) => entry.id === dispatch.id ? savedDispatch : entry)
      : [...current, savedDispatch])
    const dispatchWeek = getMonday(dateFromString(dispatch.date))
    setWeekStart(dispatchWeek)
    setSelectedDate(dispatch.date)
    setEditingDispatch(undefined)
    setDialogOpen(false)
  }

  function deleteDispatch(id: string) {
    setDispatches((current) => current.filter((entry) => entry.id !== id))
    setEditingDispatch(undefined)
    setDialogOpen(false)
  }

  function moveDispatch(dispatchId: string, direction: -1 | 1) {
    setDispatches((current) => {
      const selected = current.find((entry) => entry.id === dispatchId)
      if (!selected) return current
      const group = current
        .filter((entry) => entry.date === selected.date && entry.truck === selected.truck)
        .sort((a, b) => a.sequence - b.sequence)
      const currentIndex = group.findIndex((entry) => entry.id === dispatchId)
      const target = group[currentIndex + direction]
      if (!target) return current
      return current.map((entry) => {
        if (entry.id === selected.id) return { ...entry, sequence: target.sequence }
        if (entry.id === target.id) return { ...entry, sequence: selected.sequence }
        return entry
      })
    })
  }

  function changeDefaultDriver(truckId: string, driver: string | null) {
    setDefaultDrivers((current) => ({ ...current, [truckId]: driver }))
  }

  function changeRotationDriver(driver: string, included: boolean) {
    setRotatingDrivers((current) => {
      if (!included) return current.filter((entry) => entry !== driver)
      return rotationDriverPool.filter((entry) => entry === driver || current.includes(entry))
    })
  }

  function clearRotationPool() {
    setRotatingDrivers([])
  }

  function saveRoute(route: ManagedRoute) {
    setRoutes((current) => (
      current.some((entry) => entry.id === route.id)
        ? current.map((entry) => entry.id === route.id ? route : entry)
        : [...current, route]
    ))
  }

  function deleteRoute(routeId: string) {
    setRoutes((current) => current.filter((route) => route.id !== routeId))
  }

  function renderNavigation(items: typeof navigation) {
    return items.map(({ label, href, icon: Icon, badge }) => (
      <a
        className={`nav-link${label === 'Overview' ? ' nav-link-active' : ''}`}
        href={href}
        key={label}
        onClick={() => setMobileMenuOpen(false)}
      >
        <Icon size={18} strokeWidth={1.8} />
        <span>{label}</span>
        {badge && <span className="nav-badge">{badge}</span>}
      </a>
    ))
  }

  return (
    <div className="app-shell" id="overview">
      <aside className={`sidebar${mobileMenuOpen ? ' sidebar-open' : ''}`}>
        <a aria-label="BAS Fleet Logistics home" className="brand" href="#overview">
          <span className="brand-mark"><Truck size={23} strokeWidth={1.8} /></span>
          <span className="brand-copy"><strong>BAS <span>FLEET</span></strong><small>AG SERVICES</small></span>
        </a>

        <div className="workspace-switcher">
          <span className="workspace-avatar">B</span>
          <span className="workspace-label"><strong>Borgen Ag Services</strong><small>Operations workspace</small></span>
          <ChevronDown size={15} />
        </div>

        <nav aria-label="Main navigation" className="main-navigation">
          <span className="nav-section-label">WORKSPACE</span>
          {renderNavigation(navigation)}
          <span className="nav-section-label nav-section-spaced">MANAGE</span>
          {renderNavigation(supportNavigation)}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon"><CircleHelp size={17} /></span>
            <div><strong>Need a hand?</strong><span>Visit the help center</span></div>
            <ArrowUpRight size={14} />
          </div>
          <button className="profile-button" type="button">
            <span className="avatar profile-avatar">MB</span>
            <span className="profile-copy"><strong>Mark Borgen</strong><small>Fleet manager</small></span>
            <Settings size={16} />
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button
            aria-label="Toggle navigation"
            className="icon-button mobile-menu-button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            type="button"
          >
            <Menu size={20} />
          </button>
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>Overview</strong></div>
          <div className="topbar-actions">
            {searchOpen && (
              <input
                autoFocus
                aria-label="Search dispatches"
                className="search-input"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search dispatches..."
                value={query}
              />
            )}
            <button
              aria-label={searchOpen ? 'Close search' : 'Search'}
              className="icon-button topbar-icon"
              onClick={() => {
                setSearchOpen((open) => !open)
                setQuery('')
              }}
              type="button"
            >
              <Search size={18} />
            </button>
            <button aria-label="Notifications" className="icon-button topbar-icon notification-button" type="button">
              <Bell size={18} /><span />
            </button>
            <span className="topbar-divider" />
            <span className="avatar topbar-avatar">MB</span>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <p className="eyebrow welcome-date">{shortDateFormatter.format(today)}</p>
              <h1>{getGreeting(today)}, Mark <span className="wave" aria-hidden="true">✦</span></h1>
              <p className="welcome-subtitle">Here’s what’s happening across your fleet today.</p>
            </div>
            <button
              className="date-chip"
              onClick={() => {
                const monday = getMonday(today)
                setWeekStart(monday)
                setSelectedDate(getDateOffset(monday, 0))
              }}
              type="button"
            >
              <CalendarDays size={16} />
              <span>{shortDateFormatter.format(today)}</span>
              <ChevronDown size={14} />
            </button>
          </section>

          <section aria-label="Fleet overview metrics" className="metrics-grid">
            <article className="metric-card">
              <div className="metric-topline"><span className="metric-icon metric-blue"><Truck size={18} /></span><span className="metric-trend"><ArrowUpRight size={14} /> 8.2%</span></div>
              <p className="metric-label">Active vehicles</p>
              <div className="metric-value">18 <span>of 24</span></div>
              <div className="metric-footnote"><span className="metric-dot dot-blue" />6 vehicles available</div>
            </article>
            <article className="metric-card">
              <div className="metric-topline"><span className="metric-icon metric-violet"><CalendarDays size={18} /></span><span className="metric-trend"><ArrowUpRight size={14} /> 12.5%</span></div>
              <p className="metric-label">Planned dispatches</p>
              <div className="metric-value">{numberFormatter.format(weeklyDispatches.length)} <span>this week</span></div>
              <div className="metric-footnote"><span className="metric-dot dot-violet" />{assignedCount} drivers assigned</div>
            </article>
            <article className="metric-card">
              <div className="metric-topline"><span className="metric-icon metric-green"><UsersRound size={18} /></span><span className="metric-trend"><ArrowUpRight size={14} /> 4.1%</span></div>
              <p className="metric-label">Drivers on duty</p>
              <div className="metric-value">12 <span>of 16</span></div>
              <div className="metric-footnote"><span className="metric-dot dot-green" />All shifts covered today</div>
            </article>
            <article className="metric-card">
              <div className="metric-topline"><span className="metric-icon metric-amber"><Wrench size={18} /></span><span className="metric-trend metric-trend-muted"><ArrowDownRight size={14} /> 2 fewer</span></div>
              <p className="metric-label">Maintenance due</p>
              <div className="metric-value">02 <span>vehicles</span></div>
              <div className="metric-footnote"><span className="metric-dot dot-amber" />Next service in 2 days</div>
            </article>
          </section>

          <WeeklySchedule
            dispatches={visibleDispatches}
            onChangeView={setScheduleView}
            onEdit={(dispatch) => {
              setEditingDispatch(dispatch)
              setDialogDate(dispatch.date)
              setDialogOpen(true)
            }}
            onMove={moveDispatch}
            onNewDispatch={openNewDispatch}
            onNextWeek={() => changeWeek(1)}
            onPreviousWeek={() => changeWeek(-1)}
            onSelectDate={setSelectedDate}
            selectedDate={selectedDate}
            view={scheduleView}
            weekStart={weekStart}
          />

          <section className="detail-grid">
            <section className="panel fleet-panel" id="fleet">
              <div className="panel-heading">
                <div><p className="eyebrow">VEHICLE STATUS</p><h2>Fleet overview</h2></div>
                <a className="text-button" href="#dispatch-board">View fleet <span aria-hidden="true">→</span></a>
              </div>
              <div className="fleet-summary">
                <span><i className="legend-dot dot-blue" />Fleet trucks <strong>{fleetVehicles.length}</strong></span>
                <span><i className="legend-dot dot-violet" />Rotation truck <strong>Truck 18</strong></span>
              </div>
              <div className="vehicle-list">
                {fleetVehicles.map((vehicle) => (
                  <div className="vehicle-row" key={vehicle.name}>
                    <span className={`vehicle-icon vehicle-${vehicle.color}`}><Truck size={17} /></span>
                    <span className="vehicle-name">
                      <strong>{vehicle.name}</strong>
                      <small>
                        {vehicle.isRotationTruck
                          ? rotatingDrivers.length > 0
                            ? `Rotation pool · ${rotatingDrivers.length} drivers`
                            : 'Unassigned'
                          : `Default driver · ${defaultDrivers[vehicle.id] ?? 'Unassigned'}`}
                      </small>
                    </span>
                    <span className={`vehicle-status vehicle-status-${vehicle.color}`}><i />{vehicle.state}</span>
                    <span className="fuel-level">
                      <span className="fuel-track">
                        {vehicle.fuel !== null && <span style={{ width: `${vehicle.fuel}%` }} />}
                      </span>
                      <small>{vehicle.fuel === null ? '—' : `${vehicle.fuel}%`}</small>
                    </span>
                  </div>
                ))}
              </div>
              <DefaultDriverAssignments
                assignments={defaultDrivers}
                onChangeDefaultDriver={changeDefaultDriver}
                onChangeRotatingDriver={changeRotationDriver}
                onClearRotationPool={clearRotationPool}
                rotatingDrivers={rotatingDrivers}
              />
              <div className="panel-footer-note"><span className="metric-dot dot-blue" />Default drivers shown <span className="live-time">Dispatch drivers remain flexible</span></div>
            </section>

            <section className="panel maintenance-panel" id="maintenance">
              <div className="panel-heading">
                <div><p className="eyebrow">STAY ROAD-READY</p><h2>Upcoming maintenance</h2></div>
                <button aria-label="Maintenance options" className="icon-button light" type="button"><Wrench size={16} /></button>
              </div>
              <div className="maintenance-alert">
                <span className="alert-icon"><Wrench size={17} /></span>
                <div><strong>2 vehicles need attention</strong><span>Plan service to keep your fleet moving.</span></div>
              </div>
              <div className="maintenance-list">
                {maintenanceItems.map((item) => (
                  <div className="maintenance-row" key={item.vehicle}>
                    <span className={`maintenance-indicator${item.urgent ? ' urgent' : ''}`} />
                    <div className="maintenance-task"><strong>{item.vehicle}</strong><span>{item.task}</span></div>
                    <span className={`maintenance-due${item.urgent ? ' due-soon' : ''}`}>{item.due}</span>
                  </div>
                ))}
              </div>
              <a className="maintenance-link" href="#maintenance">Open maintenance schedule <span aria-hidden="true">→</span></a>
            </section>

            <section className="panel route-panel" id="popular-routes">
              <div className="panel-heading">
                <div><p className="eyebrow">ROUTE PLANNING</p><h2>Popular routes</h2></div>
                <Map size={19} className="heading-soft-icon" />
              </div>
              <div className="route-list">
                <div className="popular-route"><span className="route-number">01</span><div><strong>North Valley Grain Run</strong><span>BAS Main Yard <b>→</b> North Valley Co-op</span></div><span className="route-trip-count">8 trips</span></div>
                <div className="popular-route"><span className="route-number">02</span><div><strong>Westfield Supply</strong><span>Westfield Depot <b>→</b> Red Barn Farms</span></div><span className="route-trip-count">5 trips</span></div>
                <div className="popular-route"><span className="route-number">03</span><div><strong>South Ridge Delivery</strong><span>BAS Main Yard <b>→</b> South Ridge Co-op</span></div><span className="route-trip-count">3 trips</span></div>
              </div>
            </section>

            <section className="panel inventory-panel" id="inventory">
              <div className="panel-heading">
                <div><p className="eyebrow">LOCATION SNAPSHOT</p><h2>Inventory overview</h2></div>
                <PackageCheck size={19} className="heading-soft-icon" />
              </div>
              <div className="inventory-list">
                {locationInventory.map((location) => (
                  <div className="inventory-row" key={location.location}>
                    <span className="inventory-icon"><Boxes size={16} /></span>
                    <span className="inventory-name"><strong>{location.location}</strong><small>{location.detail}</small></span>
                    <span className="inventory-count"><strong>{location.stock}</strong><span className="inventory-track"><span style={{ width: `${location.fill}%` }} /></span></span>
                  </div>
                ))}
              </div>
              <p className="inventory-footnote">Inventory quantities are a planning snapshot.</p>
            </section>
          </section>

          <RouteManagement onDelete={deleteRoute} onSave={saveRoute} routes={routes} />

          <footer className="page-footer"><span>BAS Fleet Logistics <span className="footer-dot">·</span> Operations dashboard</span><span>Built for Borgen Ag Services</span></footer>
        </div>
      </main>
      {dialogOpen && (
        <DispatchDialog
          date={dialogDate}
          routes={routes}
          defaultDrivers={defaultDrivers}
          dispatches={dispatches}
          dispatch={editingDispatch}
          rotatingDrivers={rotatingDrivers}
          onClose={() => {
            setDialogOpen(false)
            setEditingDispatch(undefined)
          }}
          onDelete={deleteDispatch}
          onSave={saveDispatch}
        />
      )}
    </div>
  )
}

export default App
