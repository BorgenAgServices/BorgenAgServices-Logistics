import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pencil,
  Plus,
} from 'lucide-react'
import { getGoogleMapsDirectionsUrl } from '../data/routes'
import type { Dispatch } from '../types'

type ScheduleView = 'week' | 'day'

type WeeklyScheduleProps = {
  dispatches: Dispatch[]
  weekStart: Date
  selectedDate: string
  view: ScheduleView
  onPreviousWeek: () => void
  onNextWeek: () => void
  onNewDispatch: () => void
  onChangeView: (view: ScheduleView) => void
  onSelectDate: (date: string) => void
  onMove: (dispatchId: string, direction: -1 | 1) => void
  onEdit: (dispatch: Dispatch) => void
}

const dayFormatter = new Intl.DateTimeFormat('en-US', { weekday: 'short' })
const longDayFormatter = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
const dateFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
const weekFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

function dateFromString(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year ?? 2026, (month ?? 1) - 1, day ?? 1)
}

function toDateString(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatTime(value: string) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value)
  if (!match) return value
  const hour = Number(match[1])
  const minute = match[2]
  return `${hour % 12 || 12}:${minute} ${hour < 12 ? 'AM' : 'PM'}`
}

function getInitials(name: string) {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
}

export function WeeklySchedule({
  dispatches,
  weekStart,
  selectedDate,
  view,
  onPreviousWeek,
  onNextWeek,
  onNewDispatch,
  onChangeView,
  onSelectDate,
  onMove,
  onEdit,
}: WeeklyScheduleProps) {
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekEnd.getDate() + 6)
  const weekLabel = `${weekFormatter.format(weekStart)} – ${weekFormatter.format(weekEnd)}`
  const orderedDispatches = [...dispatches].sort((a, b) => (
    a.date.localeCompare(b.date) ||
    a.truck.localeCompare(b.truck) ||
    a.sequence - b.sequence
  ))
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart)
    date.setDate(date.getDate() + index)
    const value = toDateString(date)
    return { value, label: longDayFormatter.format(date) }
  })

  return (
    <section className="panel schedule-panel" id="dispatch-board">
      <div className="panel-heading schedule-heading">
        <div>
          <p className="eyebrow">INDIVIDUAL DAILY ASSIGNMENTS</p>
          <h2>Dispatch board</h2>
        </div>
        <button className="button button-primary new-dispatch-button" onClick={onNewDispatch} type="button">
          <Plus size={16} />
          New dispatch
        </button>
      </div>
      <div className="schedule-toolbar">
        <div className="week-controls">
          <button aria-label="Previous week" className="icon-button light" onClick={onPreviousWeek} type="button">
            <ChevronLeft size={17} />
          </button>
          <button aria-label="Next week" className="icon-button light" onClick={onNextWeek} type="button">
            <ChevronRight size={17} />
          </button>
          <span className="week-range"><CalendarDays size={15} />{weekLabel}</span>
        </div>
        <div aria-label="Dispatch view" className="schedule-view-switch" role="group">
          <button aria-pressed={view === 'week'} className={view === 'week' ? 'selected' : ''} onClick={() => onChangeView('week')} type="button">Week</button>
          <button aria-pressed={view === 'day'} className={view === 'day' ? 'selected' : ''} onClick={() => onChangeView('day')} type="button">Day</button>
        </div>
      </div>
      {view === 'day' && (
        <div className="day-picker-row">
          <label htmlFor="dispatch-day">Showing dispatches for</label>
          <div className="day-picker">
            <select id="dispatch-day" onChange={(event) => onSelectDate(event.target.value)} value={selectedDate}>
              {days.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}
            </select>
            <ChevronDown size={14} />
          </div>
        </div>
      )}
      <div className="table-scroll">
        <table className="schedule-table">
          <thead>
            <tr>
              <th>DATE</th>
              <th>ORDER</th>
              <th>ROUTE</th>
              <th>DRIVER</th>
              <th>TRUCK</th>
              <th>DEPARTURE</th>
              <th>STATUS</th>
              <th><span className="visually-hidden">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {orderedDispatches.length > 0 ? orderedDispatches.map((dispatch) => {
              const date = dateFromString(dispatch.date)
              const sameTruckDay = orderedDispatches
                .filter((entry) => entry.date === dispatch.date && entry.truck === dispatch.truck)
                .sort((a, b) => a.sequence - b.sequence)
              const position = sameTruckDay.findIndex((entry) => entry.id === dispatch.id)
              return (
                <tr key={dispatch.id}>
                  <td>
                    <div className="dispatch-date">
                      <strong>{dayFormatter.format(date)}</strong>
                      <span>{dateFormatter.format(date)}</span>
                    </div>
                  </td>
                  <td><span className="dispatch-order">#{dispatch.sequence}</span></td>
                  <td>
                    <div className="route-cell">
                      <div className="route-cell-heading">
                        <strong>{dispatch.route}</strong>
                        <a
                          aria-label={`Get directions for ${dispatch.route}`}
                          className="route-map-link"
                          href={getGoogleMapsDirectionsUrl(dispatch.origin, dispatch.destination, dispatch.destinationLocation)}
                          rel="noopener noreferrer"
                          target="_blank"
                          title="Open directions in Google Maps"
                        >
                          <MapPin size={13} />
                        </a>
                      </div>
                      <span><MapPin size={12} />{dispatch.origin} <span className="route-arrow">→</span> {dispatch.destination}</span>
                      {dispatch.notes.trim() && (
                        <span className="route-notes" title={dispatch.notes}>Note: {dispatch.notes}</span>
                      )}
                    </div>
                  </td>
                  <td>
                    {dispatch.driver === '—' ? (
                      <span className="unassigned-driver">Unassigned</span>
                    ) : (
                      <div className="driver-cell">
                        <span className="avatar avatar-small">{dispatch.initials || getInitials(dispatch.driver)}</span>
                        <span>{dispatch.driver}</span>
                      </div>
                    )}
                  </td>
                  <td><span className="truck-cell">{dispatch.truck.split(' · ')[0]}<small>{dispatch.truck.split(' · ')[1]}</small></span></td>
                  <td className="time-cell">{formatTime(dispatch.time)}</td>
                  <td><span className={`status-pill status-${dispatch.status.toLowerCase().replace(' ', '-')}`}>{dispatch.status}</span></td>
                  <td>
                    <div className="dispatch-actions">
                      <button
                        aria-label={`Move ${dispatch.route} up`}
                        className="row-action"
                        disabled={position <= 0}
                        onClick={() => onMove(dispatch.id, -1)}
                        title="Move up"
                        type="button"
                      ><ArrowUp size={13} /></button>
                      <button
                        aria-label={`Move ${dispatch.route} down`}
                        className="row-action"
                        disabled={position === sameTruckDay.length - 1}
                        onClick={() => onMove(dispatch.id, 1)}
                        title="Move down"
                        type="button"
                      ><ArrowDown size={13} /></button>
                      <button
                        aria-label={`Edit ${dispatch.route}`}
                        className="row-action"
                        onClick={() => onEdit(dispatch)}
                        title="Edit dispatch"
                        type="button"
                      ><Pencil size={13} /></button>
                    </div>
                  </td>
                </tr>
              )
            }) : (
              <tr><td className="empty-table" colSpan={8}>No dispatches planned {view === 'day' ? 'for this day' : 'this week'}. Add one to get started.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="schedule-footer">
        <span>Showing <strong>{orderedDispatches.length} dispatch{orderedDispatches.length === 1 ? '' : 'es'}</strong> {view === 'day' ? 'for this day' : 'this week'}</span>
        <button className="text-button" onClick={onNewDispatch} type="button">Add another dispatch <span aria-hidden="true">→</span></button>
      </div>
    </section>
  )
}
